import { toast } from 'sonner'
import type {
  AxiosError,
  AxiosInstance,
  AxiosRequestConfig,
  AxiosResponse,
  InternalAxiosRequestConfig,
} from 'axios'
import axios from 'axios'
import { getServiceUrl, apiEndpoints, type ServiceName } from '../config/env'
import { getAuth } from '../config/auth'
import { ApiError } from './error'

const serviceAudienceMap: Record<string, string> = {
  hermes: 'hermes',
  zwei: 'zwei',
  chaos: 'chaos',
}

export interface ServiceRequestConfig extends AxiosRequestConfig {
  skipErrorToast?: boolean
}

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retried?: boolean
  _audience?: string
  skipErrorToast?: boolean
}

export interface ApiResponse<T = unknown> {
  code?: number
  message?: string
  error?: string
  data?: T
  [key: string]: unknown
}

const refreshPromises = new Map<string, Promise<string | null>>()

function refreshAccessTokenOnce(audience?: string): Promise<string | null> {
  const key = audience ?? '__default__'
  const existing = refreshPromises.get(key)
  if (existing) return existing

  const promise = getAuth()
    .refreshToken(undefined, audience)
    .then(res => res.access_token || null)
    .catch(() => null)
    .finally(() => {
      refreshPromises.delete(key)
    })

  refreshPromises.set(key, promise)
  return promise
}

async function injectToken(config: RetryableRequestConfig, audience?: string) {
  config._audience = audience
  const auth = getAuth()
  const token = await auth.getAccessToken(audience)
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function responseSuccessHandler(response: AxiosResponse<ApiResponse>): any {
  const { data } = response
  if (
    data &&
    typeof data === 'object' &&
    !Array.isArray(data) &&
    data.code !== undefined &&
    data.code !== 0 &&
    data.code !== 200
  ) {
    const errorMsg = data.message || '请求失败'
    toast.error(errorMsg)
    return Promise.reject(new Error(errorMsg))
  }
  if (data && typeof data === 'object' && !Array.isArray(data) && data.data !== undefined) {
    return data.data
  }
  return data
}

function resolveAudienceFromError(error: AxiosError): string | undefined {
  const config = error.config as RetryableRequestConfig | undefined
  if (config?._audience) return config._audience
  const url = config?.baseURL || config?.url || ''
  for (const [service, audience] of Object.entries(serviceAudienceMap)) {
    if (url.includes(service)) return audience
  }
  return undefined
}

function createResponseErrorHandler(instance: AxiosInstance, defaultAudience?: string) {
  return async function responseErrorHandler(error: AxiosError<ApiResponse>) {
    if (error.response) {
      const { status, data } = error.response
      const originalConfig = error.config as RetryableRequestConfig | undefined

      if (status === 401 && originalConfig && !originalConfig._retried) {
        originalConfig._retried = true
        const audience = defaultAudience ?? resolveAudienceFromError(error)
        const nextToken = await refreshAccessTokenOnce(audience)
        if (nextToken) {
          originalConfig.headers.Authorization = `Bearer ${nextToken}`
          return instance.request(originalConfig)
        }
        await getAuth().logout()
        toast.error('登录已过期，请重新登录')
        return Promise.reject(new Error('登录已过期，请重新登录'))
      }

      const serverMessage = data?.message || data?.error
      let errorMsg = '请求失败'

      switch (status) {
        case 401:
          // 已在上面刷新过一次 token 仍返回 401，说明是服务端验签或权限拒绝而非会话过期；
          // 不再调用 logout()，避免触发 AuthGuard 静默重登导致 /api/token 死循环。
          errorMsg = serverMessage || '令牌校验未通过，请稍后重试'
          break
        case 403:
          errorMsg = serverMessage || '拒绝访问'
          break
        case 404:
          errorMsg = serverMessage || '请求地址不存在'
          break
        case 500:
          errorMsg = serverMessage || '服务器内部错误'
          break
        default:
          errorMsg = serverMessage || `请求失败 (${status})`
      }

      if (!originalConfig?.skipErrorToast) {
        toast.error(errorMsg)
      }
      return Promise.reject(new ApiError(errorMsg, data?.code, status))
    }

    const originalConfig = error.config as RetryableRequestConfig | undefined
    if (error.request) {
      if (!originalConfig?.skipErrorToast) {
        toast.error('网络错误，请检查网络连接')
      }
      return Promise.reject(new Error('网络错误'))
    }

    if (!originalConfig?.skipErrorToast) {
      toast.error('请求失败，请稍后重试')
    }
    return Promise.reject(error)
  }
}

export interface ServiceRequest {
  get<T = unknown>(url: string, config?: ServiceRequestConfig): Promise<T>
  post<T = unknown>(url: string, data?: unknown, config?: ServiceRequestConfig): Promise<T>
  put<T = unknown>(url: string, data?: unknown, config?: ServiceRequestConfig): Promise<T>
  patch<T = unknown>(url: string, data?: unknown, config?: ServiceRequestConfig): Promise<T>
  delete<T = unknown>(url: string, config?: ServiceRequestConfig): Promise<T>
}

export function createServiceRequest(service: ServiceName): ServiceRequest {
  const audience = serviceAudienceMap[service]

  const instance = axios.create({
    baseURL: apiEndpoints[service],
    timeout: 30000,
    headers: { 'Content-Type': 'application/json' },
  })

  instance.interceptors.request.use(
    config => injectToken(config as RetryableRequestConfig, audience),
    error => Promise.reject(error)
  )

  instance.interceptors.response.use(
    responseSuccessHandler,
    createResponseErrorHandler(instance, audience)
  )

  return instance as unknown as ServiceRequest
}

export const hermesRequest = createServiceRequest('hermes')
export const zweiRequest = createServiceRequest('zwei')
export const chaosRequest = createServiceRequest('chaos')
export const authRequest = createServiceRequest('auth')

const request = axios.create({
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
})

request.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const retryableConfig = config as RetryableRequestConfig
    if (retryableConfig.url && !retryableConfig._retried) {
      const originalPath = retryableConfig.url.startsWith('/')
        ? retryableConfig.url.slice(1)
        : retryableConfig.url
      const service = originalPath.split('/')[0] as string
      const audience = serviceAudienceMap[service]

      const { baseUrl, servicePath } = getServiceUrl(retryableConfig.url)
      retryableConfig.baseURL = baseUrl
      retryableConfig.url = servicePath

      return injectToken(retryableConfig, audience)
    }
    return injectToken(retryableConfig, retryableConfig._audience)
  },
  error => Promise.reject(error)
)

request.interceptors.response.use(responseSuccessHandler, createResponseErrorHandler(request))

export async function get<T = unknown>(url: string, params?: Record<string, unknown>): Promise<T> {
  return request.get(url, { params })
}

export async function post<T = unknown>(url: string, data?: unknown): Promise<T> {
  return request.post(url, data)
}

export async function put<T = unknown>(url: string, data?: unknown): Promise<T> {
  return request.put(url, data)
}

export async function del<T = unknown>(url: string, data?: unknown): Promise<T> {
  return request.delete(url, { data })
}

export async function patch<T = unknown>(url: string, data?: unknown): Promise<T> {
  return request.patch(url, data)
}

export default request
