import { createContext, useContext, useRef, useState, useCallback, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import type { CallbackResult, IDTokenClaims } from '@heliantheons/aegis-ts'
import {
  getAuth,
  getAuthorizeOptions,
  getConfiguredAudienceKeys,
  getLogoutUrl,
} from '../config/auth'

export interface AtlasAuthContextValue {
  isAuthenticated: boolean
  isLoading: boolean
  error: string | null
  user: IDTokenClaims | null
  initialize: () => Promise<void>
  login: (returnTo?: string) => Promise<void>
  handleCallback: (code: string, state?: string) => Promise<CallbackResult>
  cancelAuthorization: (state?: string) => Promise<void>
  logout: (returnTo?: string) => Promise<void>
  getAccessToken: (audience?: string) => Promise<string | null>
}

const AuthContext = createContext<AtlasAuthContextValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const location = useLocation()
  const authRef = useRef(getAuth())
  const auth = authRef.current

  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [user, setUser] = useState<IDTokenClaims | null>(null)

  const isAuthenticatedRef = useRef(false)
  const loggingOutRef = useRef(false)
  isAuthenticatedRef.current = isAuthenticated

  const initialize = useCallback(async () => {
    if (loggingOutRef.current) return
    if (isAuthenticatedRef.current) {
      setIsLoading(false)
      return
    }
    try {
      setIsLoading(true)
      setError(null)
      const audienceKeys = getConfiguredAudienceKeys()
      let ok = false
      if (audienceKeys.length > 0) {
        for (const aud of audienceKeys) {
          if (await auth.isAuthenticated(aud)) {
            ok = true
            break
          }
        }
      } else {
        ok = await auth.isAuthenticated()
      }
      if (ok) {
        let u = await auth.getUser()
        let refreshFailedMsg: string | null = null
        let refreshExpired = false
        if (!u) {
          const keys = audienceKeys.length > 0 ? audienceKeys : [undefined]
          for (const aud of keys) {
            try {
              await auth.refreshToken(undefined, aud)
              u = await auth.getUser()
              if (u) break
            } catch (e) {
              const code =
                typeof e === 'object' && e !== null && 'code' in e
                  ? String((e as { code?: unknown }).code)
                  : ''
              if (code === 'invalid_grant' || code === 'not_authenticated') {
                refreshExpired = true
              } else {
                refreshFailedMsg = e instanceof Error ? e.message : '刷新登录态失败'
              }
            }
          }
        }
        if (u) {
          setIsAuthenticated(true)
          setUser(u)
        } else if (refreshFailedMsg && !refreshExpired) {
          setError(refreshFailedMsg)
          setIsAuthenticated(false)
          setUser(null)
        } else {
          // refresh_token 已失效（400 invalid_grant）或本地无可用刷新态，清理后由 AuthGuard 跳转登录
          await auth.logout()
          setIsAuthenticated(false)
          setUser(null)
        }
      } else {
        setIsAuthenticated(false)
        setUser(null)
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unknown error')
      setIsAuthenticated(false)
      setUser(null)
    } finally {
      if (!loggingOutRef.current) {
        setIsLoading(false)
      }
    }
  }, [auth])

  const login = useCallback(
    async (returnTo?: string) => {
      try {
        setError(null)
        if (returnTo) await auth.saveReturnTo(returnTo)
        const opts = getAuthorizeOptions()
        const { url } = await auth.authorize({
          scopes: opts.scopes,
          audiences: opts.audiences ?? undefined,
        })
        window.location.href = url
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Login failed')
        throw e
      }
    },
    [auth]
  )

  const handleCallback = useCallback(
    async (code: string, state?: string) => {
      try {
        setIsLoading(true)
        setError(null)
        const result = await auth.handleCallback(code, state)
        const u = await auth.getUser()
        setIsAuthenticated(true)
        setUser(u)
        setIsLoading(false)
        return result
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Callback failed')
        setIsAuthenticated(false)
        setUser(null)
        setIsLoading(false)
        throw e
      }
    },
    [auth]
  )

  const cancelAuthorization = useCallback(
    async (state?: string) => {
      await auth.cancelAuthorization(state)
    },
    [auth]
  )

  const logout = useCallback(
    async (returnTo?: string) => {
      loggingOutRef.current = true
      setIsLoading(true)
      try {
        await auth.logout()
      } finally {
        setIsAuthenticated(false)
        setUser(null)
        setError(null)
        window.location.assign(getLogoutUrl(returnTo))
      }
    },
    [auth]
  )

  const getAccessToken = useCallback(
    async (audience?: string) => {
      try {
        const token = await auth.getAccessToken(audience)
        if (!token && !audience && isAuthenticatedRef.current) setIsAuthenticated(false)
        return token ?? null
      } catch {
        return null
      }
    },
    [auth]
  )

  const isCallbackRoute = location.pathname === '/auth/callback'

  useEffect(() => {
    if (!isCallbackRoute) {
      initialize()
    }
  }, [initialize, isCallbackRoute])

  useEffect(() => {
    const onLogin = () =>
      auth.getUser().then(u => {
        if (u) setIsAuthenticated(true)
        setUser(u)
      })
    const offLogin = auth.on('login', onLogin)
    const offLogout = auth.on('logout', () => {
      setIsAuthenticated(false)
      setUser(null)
    })
    return () => {
      offLogin()
      offLogout()
    }
  }, [auth])

  const value: AtlasAuthContextValue = {
    isAuthenticated,
    isLoading,
    error,
    user,
    initialize,
    login,
    handleCallback,
    cancelAuthorization,
    logout,
    getAccessToken,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAtlasAuthContext(): AtlasAuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAtlasAuth must be used within AuthProvider')
  }
  return ctx
}
