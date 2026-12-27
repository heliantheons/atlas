import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@heliannuuthus/ui'
import { AlertTriangle, Home, RefreshCw } from 'lucide-react'
import { useAuthCallback } from '@atlas/shared'
import { BrandLoader, type BrandLoaderBrand } from '../BrandLoader'
import styles from './index.module.scss'

export interface AuthCallbackPageProps {
  /** 当前应用品牌（决定过渡态展示对应系统的品牌 loading 动效，默认 'aegis'） */
  brand?: BrandLoaderBrand
  /** 登录成功后当无 returnTo 时的默认跳转路径 */
  defaultPath?: string
  /** 可选覆盖当前品牌的默认颜色 */
  loaderColor?: string
}

interface ParsedCallbackError {
  title: string
  summary: string
  detail?: string
}

const SLOW_HINT_DELAY_MS = 1200

function describeCallbackError(raw: string): ParsedCallbackError {
  const normalized = raw.trim()
  const lower = normalized.toLowerCase()

  if (
    lower.includes('failed to fetch') ||
    lower.includes('networkerror') ||
    lower.includes('load failed')
  ) {
    return {
      title: '无法连接认证服务',
      summary: '换取登录凭证时请求未完成，请检查网络连接或确认应用客户端配置后重试。',
      detail: normalized,
    }
  }

  if (lower.includes('access_denied') || normalized.includes('取消')) {
    return {
      title: '授权已取消',
      summary: '本次登录未完成授权，你可以随时重新发起登录。',
    }
  }

  if (lower.includes('invalid_client') || lower.includes('client authentication')) {
    return {
      title: '应用客户端认证失败',
      summary: '当前前端应用在 Aegis 中的客户端配置与浏览器登录模式不匹配，请检查应用密钥设置。',
      detail: normalized,
    }
  }

  if (lower.includes('invalid_grant') || lower.includes('state')) {
    return {
      title: '授权凭证已失效',
      summary: '本次回调凭证已过期或已被使用，点击下方按钮重新登录即可。',
      detail: normalized,
    }
  }

  return {
    title: '登录未能完成',
    summary: normalized || '验证授权结果时遇到异常，请重新发起登录。',
  }
}

/**
 * Atlas 统一的 OAuth 2.1 回调过渡页：
 * - 加载态展示当前应用专属的品牌 loading 动效，超过 1.2s 才淡入轻提示，避免快跳转闪烁文案；
 * - 不可自愈的异常态提供清晰中文原因、技术摘要与一键重登。
 */
export function AuthCallbackPage({
  brand = 'aegis',
  defaultPath = '/',
  loaderColor,
}: AuthCallbackPageProps) {
  const navigate = useNavigate()
  const { processing, error, retry } = useAuthCallback({ defaultPath })
  const [showSlowHint, setShowSlowHint] = useState(false)

  useEffect(() => {
    if (!processing) {
      setShowSlowHint(false)
      return
    }
    const timer = window.setTimeout(() => setShowSlowHint(true), SLOW_HINT_DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [processing])

  if (processing) {
    return (
      <main className={styles.stage}>
        <BrandLoader
          brand={brand}
          size="md"
          color={loaderColor}
          label={showSlowHint ? '正在同步登录状态…' : undefined}
          ariaLabel="正在验证身份"
        />
      </main>
    )
  }

  if (!error) return null

  const parsed = describeCallbackError(error)

  return (
    <main className={styles.stage}>
      <section className={styles.card} role="alert">
        <span className={styles.badge} aria-hidden="true">
          <AlertTriangle />
        </span>
        <h1 className={styles.title}>{parsed.title}</h1>
        <p className={styles.summary}>{parsed.summary}</p>
        {parsed.detail ? <code className={styles.detail}>{parsed.detail}</code> : null}
        <div className={styles.actions}>
          <Button onClick={() => retry()}>
            <RefreshCw aria-hidden="true" /> 重新登录
          </Button>
          <Button variant="outline" onClick={() => navigate('/', { replace: true })}>
            <Home aria-hidden="true" /> 返回首页
          </Button>
        </div>
      </section>
    </main>
  )
}
