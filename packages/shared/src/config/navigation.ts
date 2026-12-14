import { authConfig } from './auth'

export type AtlasApplication = 'portal' | 'hermes' | 'chaos' | 'zwei'

const applicationOrigins: Record<AtlasApplication, { production: string; port: number }> = {
  portal: { production: 'https://atlas.heliannuuthus.com', port: 15000 },
  hermes: { production: 'https://hermes.heliannuuthus.com', port: 16000 },
  chaos: { production: 'https://chaos.heliannuuthus.com', port: 19000 },
  zwei: { production: 'https://zwei.heliannuuthus.com', port: 17000 },
}

/** 应用切换保留本地预览；生产环境进入对应独立应用。 */
export function getAtlasApplicationUrl(application: AtlasApplication, path = '/'): string {
  const { production, port } = applicationOrigins[application]
  const origin = import.meta.env.DEV ? `http://localhost:${port}` : production
  return `${origin}${path}`
}

/** 个人中心地址，默认指向认证服务（Pallas / Aegis）的 `/u` 页面。 */
export function getProfileUrl(): string {
  const configured = import.meta.env.VITE_PROFILE_URL?.trim()
  if (configured) return configured
  return `${authConfig.endpoint.replace(/\/+$/, '')}/u`
}
