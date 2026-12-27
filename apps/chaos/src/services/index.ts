import { apiEndpoints, chaosRequest as request, getAuth } from '@atlas/shared'

export interface EmailTemplate {
  template_id: string
  name: string
  description?: string
  subject: string
  content: string
  type: string
  variables?: string
  service_id?: string
  is_builtin: boolean
  is_enabled: boolean
  created_at: string
  updated_at: string
}

export interface FileUploadResult {
  key: string
  file_name: string
  file_size: number
  content_type: string
  public_url: string
}

export interface TemplateCreateRequest {
  template_id: string
  name: string
  description?: string
  subject: string
  content: string
  variables?: string
  service_id?: string
}

export interface TemplateUpdateRequest {
  name?: string
  description?: string
  subject?: string
  content?: string
  variables?: string
  is_enabled?: boolean
}

export interface RenderResponse {
  subject: string
  body: string
}

export const chaosTemplateApi = {
  getList: async (serviceId?: string): Promise<EmailTemplate[]> => {
    const res = await request.get<{ items?: EmailTemplate[] | null } | EmailTemplate[]>(
      '/templates',
      {
        params: serviceId ? { service_id: serviceId } : undefined,
      }
    )
    if (Array.isArray(res)) return res
    return Array.isArray(res?.items) ? res.items : []
  },
  getDetail: (templateId: string) => request.get<EmailTemplate>(`/templates/${templateId}`),
  create: (data: TemplateCreateRequest) => request.post<EmailTemplate>('/templates', data),
  update: (templateId: string, data: TemplateUpdateRequest) =>
    request.patch(`/templates/${templateId}`, data),
  delete: (templateId: string) => request.delete(`/templates/${templateId}`),
  render: (templateId: string, data: Record<string, unknown>) =>
    request.post<RenderResponse>(`/templates/${templateId}/render`, { data }),
}

export interface PresignUploadRequest {
  file_name: string
  content_type: string
  path?: string
  prefix?: string
}

export interface PresignUploadResponse {
  upload_url: string
  key: string
  public_url: string
  expires_in: number
}

export const chaosStorageApi = {
  presign: (data: PresignUploadRequest) => request.post<PresignUploadResponse>('/presign', data),
  upload: async (file: File, options?: { path?: string; prefix?: string }) => {
    const target = await chaosStorageApi.presign({
      file_name: file.name,
      content_type: file.type || 'application/octet-stream',
      path: options?.path,
      prefix: options?.prefix,
    })
    const response = await fetch(target.upload_url, {
      method: 'PUT',
      body: file,
      headers: { 'Content-Type': file.type || 'application/octet-stream' },
    })
    if (!response.ok) throw new Error(`对象存储上传失败 (${response.status})`)
    return {
      key: target.key,
      file_name: file.name,
      file_size: file.size,
      content_type: file.type || 'application/octet-stream',
      public_url: target.public_url,
    } satisfies FileUploadResult
  },
}

export interface LogEntry {
  timestamp: string
  timestamp_ns: string
  service: string
  severity: string
  body: string
  trace_id?: string
  span_id?: string
  labels: Record<string, string>
  attributes?: Record<string, unknown>
}

export interface LogQueryResult {
  entries: LogEntry[]
  start: string
  end: string
  limit: number
}

export interface LogQueryParams {
  service?: string
  severity?: string
  environment?: string
  trace_id?: string
  search?: string
  start?: string
  end?: string
  limit?: number
  direction?: 'forward' | 'backward'
}

function appendLogParams(url: URL, params: LogQueryParams) {
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== '') url.searchParams.set(key, String(value))
  })
}

async function streamLogs(
  params: LogQueryParams,
  signal: AbortSignal,
  onEntry: (entry: LogEntry) => void
) {
  const url = new URL(`${apiEndpoints.chaos}/logs/stream`, window.location.origin)
  appendLogParams(url, params)
  const token = await getAuth().getAccessToken('chaos')
  const response = await fetch(url, {
    signal,
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  })
  if (!response.ok || !response.body) {
    throw new Error(`日志流连接失败 (${response.status})`)
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  while (!signal.aborted) {
    const { value, done } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n')
    let boundary = buffer.indexOf('\n\n')
    while (boundary >= 0) {
      const frame = buffer.slice(0, boundary)
      buffer = buffer.slice(boundary + 2)
      const event = frame.match(/^event:\s*(.+)$/m)?.[1]
      const data = frame.match(/^data:\s*(.+)$/m)?.[1]
      if (event === 'log' && data) onEntry(JSON.parse(data) as LogEntry)
      if (event === 'error') throw new Error('日志流已中断')
      boundary = buffer.indexOf('\n\n')
    }
  }
}

export const chaosLogApi = {
  query: (params: LogQueryParams) => request.get<LogQueryResult>('/logs', { params }),
  stream: streamLogs,
}

export type ConfigFormat = 'yaml' | 'toml' | 'json' | 'properties' | 'xml' | 'html' | 'text'

export interface ConfigCenterStatus {
  enabled: boolean
  reachable: boolean
}

export interface ConfigNamespace {
  id: string
  name: string
  type: string
  builtin: boolean
}

export interface ConfigSummary {
  namespace_id: string
  group: string
  data_id: string
  md5: string
  desc: string
  content_size: number
}

export interface ConfigListResult {
  items: ConfigSummary[]
  total: number
  page: number
  page_size: number
}

export interface ConfigDetail {
  namespace_id: string
  group: string
  data_id: string
  content: string
  md5: string
  type: ConfigFormat | string
  desc: string
}

export interface ConfigUpsertRequest {
  namespace_id: string
  group: string
  data_id: string
  content: string
  type: ConfigFormat | string
  desc: string
}

export interface ConfigKeyParams {
  namespace_id: string
  group: string
  data_id: string
}

export interface ConfigListParams {
  namespace_id?: string
  group?: string
  data_id?: string
  page?: number
  page_size?: number
}

export interface ConfigHistoryItem {
  id: number
  namespace_id: string
  group: string
  data_id: string
  content: string
  modified_time: number
  modified_at?: string
  op_user: string
}

export interface ConfigHistoryResult {
  items: ConfigHistoryItem[]
  total: number
  page: number
  page_size: number
}

export interface ConfigRollbackRequest extends ConfigKeyParams {
  history_id: number
}

export interface ConfigRollbackResult extends ConfigKeyParams {
  history_id: number
  md5: string
  type: string
  desc: string
}

export const chaosConfigCenterApi = {
  getStatus: () => request.get<ConfigCenterStatus>('/configs/status'),
  listNamespaces: async (): Promise<{ items: ConfigNamespace[] }> => {
    const res = await request.get<{ items?: ConfigNamespace[] | null }>('/configs/namespaces')
    return { items: Array.isArray(res?.items) ? res.items : [] }
  },
  createNamespace: (data: { id?: string; name: string }) =>
    request.post<ConfigNamespace>('/configs/namespaces', data),
  updateNamespace: (id: string, data: { name: string }) =>
    request.put<{ ok: boolean }>(`/configs/namespaces/${encodeURIComponent(id)}`, data),
  deleteNamespace: (id: string) =>
    request.delete<void>(`/configs/namespaces/${encodeURIComponent(id)}`),
  listConfigs: (params: ConfigListParams) => request.get<ConfigListResult>('/configs', { params }),
  getConfig: (params: ConfigKeyParams) => request.get<ConfigDetail>('/configs/detail', { params }),
  upsertConfig: (data: ConfigUpsertRequest) => request.put<ConfigDetail>('/configs', data),
  deleteConfig: (params: ConfigKeyParams) => request.delete<void>('/configs', { params }),
  listHistory: (params: ConfigKeyParams & { page?: number; page_size?: number }) =>
    request.get<ConfigHistoryResult>('/configs/history', { params }),
  rollbackConfig: (data: ConfigRollbackRequest) =>
    request.post<ConfigRollbackResult>('/configs/rollback', data),
}
