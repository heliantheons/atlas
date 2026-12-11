import { useCallback, useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { AlertTriangle, LoaderCircle, RefreshCw } from 'lucide-react'
import { useAtlasAuth } from '../../hooks/useAtlasAuth'
import styles from './index.module.scss'

interface AuthGuardProps {
  children: React.ReactNode
}

export function AuthGuard({ children }: AuthGuardProps) {
  const location = useLocation()
  const { isAuthenticated, isLoading, error, login } = useAtlasAuth()
  const isCallbackRoute = location.pathname === '/auth/callback'
  const loginInitiatedRef = useRef(false)

  const triggerLogin = useCallback(() => {
    const returnTo = location.pathname + location.search
    login(returnTo).catch(() => {
      /* AuthContext records error state for UI display */
    })
  }, [location.pathname, location.search, login])

  useEffect(() => {
    if (isAuthenticated) {
      loginInitiatedRef.current = false
      return
    }
    if (!isCallbackRoute && !isLoading && !error && !loginInitiatedRef.current) {
      loginInitiatedRef.current = true
      triggerLogin()
    }
  }, [isCallbackRoute, isLoading, isAuthenticated, error, triggerLogin])

  if (isCallbackRoute) {
    return <>{children}</>
  }

  if (isLoading) {
    return (
      <div className={styles.loading}>
        <LoaderCircle size={28} aria-label="加载中" className={styles.spinner} />
      </div>
    )
  }

  if (error) {
    return (
      <div className={styles.loading} role="alert">
        <div className={styles.errorCard}>
          <span className={styles.errorIcon} aria-hidden="true">
            <AlertTriangle size={24} />
          </span>
          <h1 className={styles.errorTitle}>认证服务不可用</h1>
          <p className={styles.errorMessage}>{error}</p>
          <button
            type="button"
            className={styles.retryButton}
            onClick={() => {
              loginInitiatedRef.current = true
              triggerLogin()
            }}
          >
            <RefreshCw size={14} aria-hidden="true" />
            <span>重试登录</span>
          </button>
        </div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return (
      <div className={styles.loading}>
        <LoaderCircle size={28} aria-label="加载中" className={styles.spinner} />
      </div>
    )
  }

  return <>{children}</>
}
