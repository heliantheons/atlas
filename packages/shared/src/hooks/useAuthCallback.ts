import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { getAuth, getConfiguredAudienceKeys } from '../config/auth'
import { useAtlasAuth } from './useAtlasAuth'

const RECOVER_STORAGE_KEY = 'atlas:auth:callback-recover-ts'
const RECOVER_COOLDOWN_MS = 15_000

async function hasActiveSession(): Promise<boolean> {
  const auth = getAuth()
  const audiences = getConfiguredAudienceKeys()
  if (audiences.length === 0) {
    return auth.isAuthenticated()
  }
  for (const aud of audiences) {
    if (await auth.isAuthenticated(aud)) {
      return true
    }
  }
  return false
}

function tryConsumeAutoRecover(): boolean {
  try {
    const raw = window.sessionStorage.getItem(RECOVER_STORAGE_KEY)
    const last = raw ? Number(raw) : 0
    if (Number.isFinite(last) && Date.now() - last < RECOVER_COOLDOWN_MS) {
      return false
    }
    window.sessionStorage.setItem(RECOVER_STORAGE_KEY, String(Date.now()))
    return true
  } catch {
    return false
  }
}

function clearAutoRecover(): void {
  try {
    window.sessionStorage.removeItem(RECOVER_STORAGE_KEY)
  } catch {
    /* noop */
  }
}

function isRecoverableCallbackError(err: unknown): boolean {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code).toLowerCase()
      : ''
  if (code === 'invalid_grant' || code === 'invalid_state') {
    return true
  }
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase()
  return (
    msg.includes('invalid_grant') ||
    msg.includes('authorization code') ||
    msg.includes('state mismatch') ||
    msg.includes('invalid state')
  )
}

/**
 * 从当前 URL 读取 OAuth 回调参数并交换 token，读取后立即清除 URL 防止重复使用 code。
 * 遇到浏览器后退/刷新导致的无 code 或已消费 code 时，自动检测已有会话或静默重登（带防循环冷却）。
 */
export function useAuthCallback(options?: { defaultPath?: string }) {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { handleCallback, cancelAuthorization, login } = useAtlasAuth()
  const [processing, setProcessing] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const defaultPath = options?.defaultPath ?? '/'
  const initiated = useRef(false)

  useEffect(() => {
    if (initiated.current) return
    initiated.current = true

    const code = searchParams.get('code')
    const state = searchParams.get('state')
    const errorParam = searchParams.get('error')
    const errorDesc = searchParams.get('error_description')

    window.history.replaceState({}, '', window.location.pathname)

    const recoverOrFail = async (fallbackMessage: string) => {
      try {
        if (await hasActiveSession()) {
          clearAutoRecover()
          navigate(defaultPath, { replace: true })
          return
        }
        if (tryConsumeAutoRecover()) {
          await login(defaultPath)
          return
        }
      } catch (recoverErr: unknown) {
        setError(recoverErr instanceof Error ? recoverErr.message : fallbackMessage)
        setProcessing(false)
        return
      }
      setError(fallbackMessage)
      setProcessing(false)
    }

    if (errorParam) {
      cancelAuthorization(state ?? '')
        .then(() => {
          setError(errorDesc || errorParam)
          setProcessing(false)
        })
        .catch((e: unknown) => {
          setError(e instanceof Error ? e.message : errorDesc || errorParam)
          setProcessing(false)
        })
      return
    }

    if (!code) {
      void cancelAuthorization(undefined)
        .catch(() => undefined)
        .then(() => recoverOrFail('授权凭证已失效，请重新登录'))
      return
    }

    handleCallback(code, state ?? undefined)
      .then(result => {
        clearAutoRecover()
        navigate(result.returnTo || defaultPath, { replace: true })
      })
      .catch((e: unknown) => {
        if (isRecoverableCallbackError(e)) {
          void recoverOrFail(e instanceof Error ? e.message : '授权凭证已失效')
          return
        }
        setError(e instanceof Error ? e.message : 'Token exchange failed')
        setProcessing(false)
      })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const retry = useCallback(() => {
    clearAutoRecover()
    setError(null)
    setProcessing(true)
    login(defaultPath).catch((e: unknown) => {
      setError(e instanceof Error ? e.message : '重新发起登录失败')
      setProcessing(false)
    })
  }, [defaultPath, login])

  return { processing, error, retry }
}
