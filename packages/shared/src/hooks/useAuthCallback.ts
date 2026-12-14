import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAtlasAuth } from './useAtlasAuth'

/** 从当前 URL 读取 OAuth 回调参数并交换 token，读取后立即清除 URL 防止重复使用 code。 */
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

    if (errorParam || !code) {
      cancelAuthorization(errorParam ? (state ?? '') : undefined)
        .then(() => {
          setError(errorDesc || errorParam || '缺少授权码，请重新登录')
          setProcessing(false)
        })
        .catch((e: unknown) => {
          setError(e instanceof Error ? e.message : errorDesc || errorParam || '授权已取消')
          setProcessing(false)
        })
      return
    }

    handleCallback(code, state ?? undefined)
      .then(result => {
        navigate(result.returnTo || defaultPath, { replace: true })
      })
      .catch((e: unknown) => {
        setError(e instanceof Error ? e.message : 'Token exchange failed')
        setProcessing(false)
      })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const retry = useCallback(() => {
    setError(null)
    setProcessing(true)
    login(defaultPath).catch((e: unknown) => {
      setError(e instanceof Error ? e.message : '重新发起登录失败')
      setProcessing(false)
    })
  }, [defaultPath, login])

  return { processing, error, retry }
}
