import { Auth } from '@heliantheons/aegis-ts'
import { apiEndpoints } from './env'

function resolveAuthOrigin(rawUrl: string): string {
  try {
    return new URL(rawUrl).origin
  } catch {
    return rawUrl.replace(/\/api\/?$/, '').replace(/\/+$/, '')
  }
}

export const authConfig = {
  endpoint: resolveAuthOrigin(apiEndpoints.auth),
  clientId: import.meta.env.VITE_AUTH_CLIENT_ID || 'atlas',
  redirectUri: import.meta.env.VITE_AUTH_REDIRECT_URI || `${window.location.origin}/auth/callback`,
}

export function getLogoutUrl(returnTo?: string): string {
  const target = returnTo ?? (typeof window !== 'undefined' ? `${window.location.origin}/` : '/')
  const url = new URL(`${authConfig.endpoint}/api/logout`)
  url.searchParams.set('client_id', authConfig.clientId)
  url.searchParams.set('return_to', target)
  return url.toString()
}

export const defaultScopes = ['openid', 'profile', 'email', 'offline_access']
export const defaultScopeString = defaultScopes.join(' ')

export type AudienceConfig = Record<string, { scope?: string }>

const allAudiences: AudienceConfig = {
  hermes: { scope: defaultScopeString },
  ambrosia: { scope: defaultScopeString },
  chaos: { scope: defaultScopeString },
}

let configuredAudiences: AudienceConfig = allAudiences

export function configureAudiences(audiences: AudienceConfig): void {
  configuredAudiences = audiences
}

export function getAuthorizeOptions() {
  return {
    scopes: defaultScopes,
    audiences: configuredAudiences,
  }
}

/** 返回配置的 audience 列表，用于 isAuthenticated 检查。Hermes/Zwei 等单 audience 应用只配一个。 */
export function getConfiguredAudienceKeys(): string[] {
  return Object.keys(configuredAudiences)
}

let authInstance: Auth | null = null

export function getAuth(): Auth {
  if (!authInstance) {
    authInstance = new Auth({
      endpoint: authConfig.endpoint,
      clientId: authConfig.clientId,
      redirectUri: authConfig.redirectUri,
    })
  }
  return authInstance
}

export function resetAuth(): void {
  authInstance = null
}
