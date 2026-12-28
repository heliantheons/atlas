import { lazy, memo, Suspense, useCallback, useEffect, useMemo, useState } from 'react'
import { useRequest } from 'ahooks'
import { LoaderCircle, Pencil, Plus, Trash2, X } from 'lucide-react'
import {
  Alert,
  Button,
  Dialog,
  Empty,
  Input,
  Select,
  Spinner,
  Table,
  Tag,
  Tooltip,
  toast,
} from '@heliannuuthus/ui'
import { CopyableId } from '@atlas/ui/copyable-id'
import { FormField } from '@/components/forms/FormField'
import { useDomainId } from '@/contexts/DomainContext'
import { serviceApi } from '@/services'
import type { ApplicationServiceRelation } from '@/types'
import { collectCursorPages } from '@/utils/pagination'
import styles from '../index.module.scss'

const PRESET_RELATIONS = [
  { value: '*', label: '*（全部权限）' },
  { value: 'owner', label: 'owner' },
  { value: 'admin', label: 'admin' },
  { value: 'member', label: 'member' },
  { value: 'editor', label: 'editor' },
  { value: 'viewer', label: 'viewer' },
  { value: 'writer', label: 'writer' },
  { value: 'reader', label: 'reader' },
] as const

const PRESET_SET = new Set<string>(PRESET_RELATIONS.map(item => item.value))

export interface ServicePermissionsViewProps {
  appId: string
  appName?: string
  appLogoUrl?: string
  data: ApplicationServiceRelation[]
  loading?: boolean
  error?: Error
  view: 'table' | 'graph'
  addOpen: boolean
  onAddOpenChange: (open: boolean) => void
  onRetry?: () => void
  onNavigateToService?: (serviceId: string) => void
  onRelationsChange?: () => void
}

const LazyPermissionsGraph = lazy(() =>
  import('./PermissionsGraph').then(module => ({ default: module.PermissionsGraph }))
)

export const ServicePermissionsView = memo(function ServicePermissionsView({
  appId,
  appName,
  appLogoUrl,
  data,
  loading,
  error,
  view,
  addOpen,
  onAddOpenChange,
  onRetry,
  onNavigateToService,
  onRelationsChange,
}: ServicePermissionsViewProps) {
  const domainId = useDomainId()
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null)
  const [selectedServiceId, setSelectedServiceId] = useState('')
  const [selectedRelations, setSelectedRelations] = useState<string[]>([])
  const [customDraft, setCustomDraft] = useState('')
  const [saving, setSaving] = useState(false)
  const [pendingRemove, setPendingRemove] = useState<ApplicationServiceRelation | null>(null)

  const dialogOpen = addOpen || editingServiceId !== null

  useEffect(() => {
    if (addOpen) {
      setEditingServiceId(null)
      setSelectedServiceId('')
      setSelectedRelations(['*'])
      setCustomDraft('')
    }
  }, [addOpen])

  const { data: services = [], loading: servicesLoading } = useRequest(
    () =>
      collectCursorPages(token => serviceApi.getList(domainId!, undefined, { token, size: 100 })),
    { ready: Boolean(domainId) }
  )

  const serviceMap = useMemo(
    () => new Map(services.map(service => [service.service_id, service])),
    [services]
  )
  const existingMap = useMemo(
    () => new Map(data.map(item => [item.service_id, item.relations])),
    [data]
  )

  const openCreateDialog = useCallback(() => {
    onAddOpenChange(true)
  }, [onAddOpenChange])

  const openEditDialog = useCallback(
    (relation: ApplicationServiceRelation) => {
      onAddOpenChange(false)
      setEditingServiceId(relation.service_id)
      setSelectedServiceId(relation.service_id)
      setSelectedRelations([...relation.relations])
      setCustomDraft('')
    },
    [onAddOpenChange]
  )

  const closeDialog = () => {
    if (saving) return
    onAddOpenChange(false)
    setEditingServiceId(null)
    setCustomDraft('')
  }

  const handleSelectService = (serviceId: string | null) => {
    const nextId = serviceId ?? ''
    setSelectedServiceId(nextId)
    const existing = nextId ? existingMap.get(nextId) : undefined
    if (existing?.length) {
      setSelectedRelations([...existing])
    } else if (!selectedRelations.length) {
      setSelectedRelations(['*'])
    }
  }

  const toggleRelation = (value: string) => {
    setSelectedRelations(current =>
      current.includes(value) ? current.filter(item => item !== value) : [...current, value]
    )
  }

  const addCustomRelation = () => {
    const next = customDraft.trim()
    if (!next) return
    if (!selectedRelations.includes(next)) {
      setSelectedRelations(current => [...current, next])
    }
    setCustomDraft('')
  }

  const saveServiceRelations = async () => {
    if (!domainId) return
    const targetServiceId = editingServiceId ?? selectedServiceId
    if (!targetServiceId) {
      toast.error('请选择目标服务')
      return
    }
    const pendingCustom = customDraft.trim()
    const nextRelations =
      pendingCustom && !selectedRelations.includes(pendingCustom)
        ? [...selectedRelations, pendingCustom]
        : selectedRelations
    if (!nextRelations.length) {
      toast.error('请至少选择或添加一项权限')
      return
    }
    setSaving(true)
    try {
      await serviceApi.setServiceAppRelations(domainId, targetServiceId, appId, nextRelations)
      toast.success(editingServiceId ? '服务权限已更新' : '服务授权已添加')
      onAddOpenChange(false)
      setEditingServiceId(null)
      setCustomDraft('')
      onRelationsChange?.()
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : '保存服务权限失败')
    } finally {
      setSaving(false)
    }
  }

  const removeServiceRelations = async () => {
    if (!domainId || !pendingRemove || saving) return
    setSaving(true)
    try {
      await serviceApi.setServiceAppRelations(domainId, pendingRemove.service_id, appId, [])
      toast.success('已移除该服务授权')
      setPendingRemove(null)
      onRelationsChange?.()
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : '移除服务授权失败')
    } finally {
      setSaving(false)
    }
  }

  const customRelations = useMemo(
    () => selectedRelations.filter(item => !PRESET_SET.has(item)),
    [selectedRelations]
  )

  const columns = useMemo<Table.Column<ApplicationServiceRelation>[]>(
    () => [
      {
        key: 'service_id',
        header: '服务',
        width: 280,
        render: (_value, relation) => {
          const service = serviceMap.get(relation.service_id)
          const label = service?.name || relation.service_id
          return (
            <div className={styles.serviceCell}>
              {onNavigateToService ? (
                <button
                  type="button"
                  className={styles.serviceLink}
                  onClick={() => onNavigateToService(relation.service_id)}
                >
                  {label}
                </button>
              ) : (
                <span className={styles.serviceName}>{label}</span>
              )}
              <CopyableId value={relation.service_id} label="服务 ID" />
            </div>
          )
        },
      },
      {
        key: 'relations',
        header: '授予的权限',
        render: (_value, relation) => (
          <div className={styles.relationTagList}>
            {relation.relations.map(value => (
              <Tag key={value} type="primary" className={styles.relationTag}>
                {value === '*' ? '*（全部权限）' : value}
              </Tag>
            ))}
          </div>
        ),
      },
      {
        key: 'actions',
        header: '操作',
        width: 112,
        align: 'end',
        render: (_value, relation) => {
          const label = serviceMap.get(relation.service_id)?.name || relation.service_id
          return (
            <div className={styles.rowActions}>
              <Tooltip content="编辑权限">
                <Button
                  type="button"
                  size="icon-sm"
                  variant="ghost"
                  aria-label={`编辑 ${label} 权限`}
                  onClick={() => openEditDialog(relation)}
                >
                  <Pencil aria-hidden="true" />
                </Button>
              </Tooltip>
              <Tooltip content="移除授权">
                <Button
                  type="button"
                  size="icon-sm"
                  variant="ghost"
                  className="text-destructive hover:text-destructive"
                  aria-label={`移除 ${label} 授权`}
                  onClick={() => setPendingRemove(relation)}
                >
                  <Trash2 aria-hidden="true" />
                </Button>
              </Tooltip>
            </div>
          )
        },
      },
    ],
    [onNavigateToService, openEditDialog, serviceMap]
  )

  const selectedServiceHasExisting = Boolean(
    !editingServiceId && selectedServiceId && existingMap.get(selectedServiceId)?.length
  )

  return (
    <div className={styles.permissionsTab}>
      {!loading && !error && data.length > 0 && view === 'table' ? (
        <p className={styles.tabHint}>
          查看并管理该应用在各服务下被授予的访问权限 · 已授权 {data.length} 个服务
        </p>
      ) : null}

      {error ? (
        <Alert
          variant="error"
          title="服务授权加载失败"
          action={onRetry ? <Button onClick={onRetry}>重试</Button> : undefined}
        />
      ) : view === 'table' ? (
        loading ? (
          <div className="flex min-h-40 items-center justify-center">
            <Spinner />
          </div>
        ) : data.length ? (
          <Table columns={columns} data={data} rowKey="service_id" pagination={false} />
        ) : (
          <Empty
            title="暂无服务授予的权限"
            description="为当前应用添加服务授权后，应用即可携带对应权限访问该服务。"
            actions={
              <Button type="button" onClick={openCreateDialog}>
                <Plus aria-hidden="true" />
                添加授权
              </Button>
            }
          />
        )
      ) : (
        <Suspense
          fallback={
            <div className={styles.permissionsGraphLoading}>
              <Spinner />
            </div>
          }
        >
          <LazyPermissionsGraph
            appId={appId}
            appName={appName}
            appLogoUrl={appLogoUrl}
            data={data}
            services={services}
            className={styles.permissionsGraph}
            onRelationsChange={onRelationsChange}
          />
        </Suspense>
      )}

      <Dialog
        open={dialogOpen}
        onOpenChange={open => {
          if (!open) closeDialog()
        }}
        closable={!saving}
        title={editingServiceId ? '编辑服务权限' : '添加服务授权'}
        description="选择目标服务并设置授予当前应用的权限标识。"
        footer={
          <>
            <Button type="button" variant="outline" disabled={saving} onClick={closeDialog}>
              取消
            </Button>
            <Button type="button" disabled={saving} onClick={() => void saveServiceRelations()}>
              {saving ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : null}
              {editingServiceId ? '保存' : '添加'}
            </Button>
          </>
        }
      >
        <div className="grid gap-5">
          <FormField
            label="目标服务"
            htmlFor="relation-service"
            required
            description={
              selectedServiceHasExisting
                ? '该服务已有授权，已自动载入当前权限以便增量修改。'
                : undefined
            }
          >
            <Select<string>
              id="relation-service"
              value={selectedServiceId || null}
              onChange={handleSelectService}
              disabled={Boolean(editingServiceId) || servicesLoading}
              placeholder={servicesLoading ? '正在加载服务列表…' : '选择服务'}
              options={services.map(service => ({
                value: service.service_id,
                label: service.name
                  ? `${service.name} (${service.service_id})`
                  : service.service_id,
              }))}
            />
          </FormField>

          <FormField
            label="授予的权限"
            htmlFor="relation-custom-input"
            required
            description="点击常用权限快捷切换，或输入自定义权限标识后按回车添加。"
          >
            <div className={styles.relationPicker}>
              <div className={styles.relationPresets} role="group" aria-label="常用权限">
                {PRESET_RELATIONS.map(item => {
                  const active = selectedRelations.includes(item.value)
                  return (
                    <button
                      key={item.value}
                      type="button"
                      className={styles.presetChip}
                      data-selected={active}
                      aria-pressed={active}
                      onClick={() => toggleRelation(item.value)}
                    >
                      {item.label}
                    </button>
                  )
                })}
              </div>

              {customRelations.length ? (
                <div className={styles.customRelationList}>
                  {customRelations.map(item => (
                    <Tag key={item} type="primary" className={styles.uriTag}>
                      <span>{item}</span>
                      <button
                        type="button"
                        aria-label={`移除 ${item}`}
                        className={styles.uriTagRemove}
                        onClick={() => toggleRelation(item)}
                      >
                        <X aria-hidden="true" />
                      </button>
                    </Tag>
                  ))}
                </div>
              ) : null}

              <div className={styles.customRelationRow}>
                <Input
                  id="relation-custom-input"
                  value={customDraft}
                  placeholder="输入自定义权限，如 billing:read"
                  onChange={event => setCustomDraft(event.target.value)}
                  onKeyDown={event => {
                    if (event.key === 'Enter' || event.key === ',') {
                      event.preventDefault()
                      addCustomRelation()
                    }
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  disabled={!customDraft.trim()}
                  onClick={addCustomRelation}
                >
                  添加
                </Button>
              </div>
            </div>
          </FormField>
        </div>
      </Dialog>

      <Dialog
        open={pendingRemove !== null}
        onOpenChange={open => !open && !saving && setPendingRemove(null)}
        closable={!saving}
        title="移除服务授权"
        description={`确定移除服务“${
          pendingRemove
            ? serviceMap.get(pendingRemove.service_id)?.name || pendingRemove.service_id
            : ''
        }”授予当前应用的全部权限？`}
        footer={
          <>
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={() => setPendingRemove(null)}
            >
              取消
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={saving}
              onClick={() => void removeServiceRelations()}
            >
              {saving ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <Trash2 />}
              移除授权
            </Button>
          </>
        }
      />
    </div>
  )
})
