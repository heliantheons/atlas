import { useEffect, useMemo, useRef, useState } from 'react'
import { useRequest } from 'ahooks'
import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { useParams } from 'react-router-dom'
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import {
  AppWindow,
  Copy,
  Fingerprint,
  Globe,
  GripVertical,
  KeyRound,
  LoaderCircle,
  Network,
  Pencil,
  Plus,
  Save,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Table2,
  Trash2,
  UserRound,
  X,
} from 'lucide-react'
import { z } from 'zod'
import {
  Alert,
  Button,
  Dialog,
  Empty,
  Input,
  Popover,
  Segmented,
  Select,
  Spinner,
  Tag,
  toast,
} from '@heliannuuthus/ui'
import { ApiError, formatDateTime, resolveBrandLogoUrl } from '@atlas/shared'
import { BrandLoader } from '@atlas/ui/brand-loader'
import { CopyableId } from '@atlas/ui/copyable-id'
import { FormField } from '@/components/forms/FormField'
import { IDP_CATALOG, getIdpCatalogItem, getIdpIconUrl, getIdpTypeLabel } from '@/constants/idp'
import { useAppNavigate, useDomainId } from '@/contexts/DomainContext'
import { applicationApi, domainApi } from '@/services'
import type { Application, ApplicationIDPConfig, ApplicationSecret } from '@/types'
import {
  validateAllowedOriginsArray,
  validateLogoutUrisArray,
  validateRedirectUrisArray,
} from '@/utils/uri-validation'
import { ServicePermissionsView } from './components/ServicePermissionsView'
import styles from './index.module.scss'

type DetailTab = 'basic' | 'auth' | 'relations'

function IdpIcon({ idpType }: { idpType: string }) {
  const [failed, setFailed] = useState(false)
  const iconUrl = getIdpIconUrl(idpType)
  const item = getIdpCatalogItem(idpType)

  if (iconUrl && !failed) {
    return (
      <img
        src={iconUrl}
        alt=""
        aria-hidden="true"
        className={styles.idpIconImg}
        onError={() => setFailed(true)}
      />
    )
  }

  switch (item?.category) {
    case 'account':
      return <UserRound aria-hidden="true" />
    case 'miniprogram':
      return <Smartphone aria-hidden="true" />
    case 'webauthn':
      return <Fingerprint aria-hidden="true" />
    default:
      return <Globe aria-hidden="true" />
  }
}

const basicSchema = z.object({
  name: z.string().trim().min(1, '请输入应用名称').max(32, '名称不超过 32 个字符'),
  description: z.string(),
  logo_url: z.string().trim().url('请输入完整的 Logo URL').or(z.literal('')),
})

const configSchema = z
  .object({
    allowed_redirect_uris: z.array(z.string()),
    allowed_origins: z.array(z.string()),
    allowed_logout_uris: z.array(z.string()),
    id_token_expires_in: z.number().min(0).optional(),
    refresh_token_expires_in: z.number().min(0).optional(),
    refresh_token_absolute_expires_in: z.number().min(0).optional(),
  })
  .superRefine((values, context) => {
    const checks = [
      ['allowed_redirect_uris', validateRedirectUrisArray(values.allowed_redirect_uris)],
      ['allowed_origins', validateAllowedOriginsArray(values.allowed_origins)],
      ['allowed_logout_uris', validateLogoutUrisArray(values.allowed_logout_uris)],
    ] as const
    for (const [field, message] of checks) {
      if (message) context.addIssue({ code: 'custom', path: [field], message })
    }
  })

const idpSchema = z.object({
  type: z.string().min(1, '请选择身份源类型'),
  priority: z.number().int().min(0, '优先级不能小于 0'),
  strategy: z.string(),
  t_app_id: z.string(),
})

type BasicValues = z.infer<typeof basicSchema>
type ConfigValues = z.infer<typeof configSchema>
type IdpValues = z.infer<typeof idpSchema>

function parseUriArray(raw: unknown): string[] {
  if (Array.isArray(raw)) return raw.filter((item): item is string => typeof item === 'string')
  if (typeof raw !== 'string') return []
  try {
    const parsed: unknown = JSON.parse(raw)
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string')
      : []
  } catch {
    return []
  }
}

function basicFromApplication(data: Application): BasicValues {
  return {
    name: data.name,
    description: data.description ?? '',
    logo_url: data.logo_url ?? '',
  }
}

function configFromApplication(data: Application): ConfigValues {
  return {
    allowed_redirect_uris: parseUriArray(data.allowed_redirect_uris),
    allowed_origins: parseUriArray(data.allowed_origins),
    allowed_logout_uris: parseUriArray(data.allowed_logout_uris),
    id_token_expires_in: data.id_token_expires_in ?? undefined,
    refresh_token_expires_in: data.refresh_token_expires_in ?? undefined,
    refresh_token_absolute_expires_in: data.refresh_token_absolute_expires_in ?? undefined,
  }
}

function UriTagsInput({
  value,
  onChange,
  placeholder,
  id,
}: {
  value: string[]
  onChange: (value: string[]) => void
  placeholder: string
  id: string
}) {
  const [draft, setDraft] = useState('')
  const addDraft = () => {
    const next = draft.trim()
    if (next && !value.includes(next)) onChange([...value, next])
    setDraft('')
  }

  return (
    <div className={styles.uriTagsInput}>
      {value.map(item => (
        <Tag key={item} type="info" className={styles.uriTag}>
          <span>{item}</span>
          <button
            type="button"
            aria-label={`移除 ${item}`}
            className={styles.uriTagRemove}
            onClick={() => onChange(value.filter(valueItem => valueItem !== item))}
          >
            <X aria-hidden="true" />
          </button>
        </Tag>
      ))}
      <input
        id={id}
        type="text"
        value={draft}
        className={styles.uriInlineInput}
        placeholder={value.length ? '继续添加地址后按回车' : placeholder}
        onChange={event => setDraft(event.target.value)}
        onBlur={addDraft}
        onKeyDown={event => {
          if (event.key === 'Enter' || event.key === ',') {
            event.preventDefault()
            addDraft()
          } else if (event.key === 'Backspace' && !draft && value.length > 0) {
            onChange(value.slice(0, -1))
          }
        }}
      />
    </div>
  )
}

const DURATION_UNITS = [
  { value: 's', label: '秒', factor: 1 },
  { value: 'm', label: '分', factor: 60 },
  { value: 'h', label: '时', factor: 3600 },
  { value: 'd', label: '天', factor: 86_400 },
] as const

type DurationUnit = (typeof DURATION_UNITS)[number]['value']

function pickBestDurationUnit(value?: number): DurationUnit {
  if (!value) return 's'
  return [...DURATION_UNITS].reverse().find(unit => value % unit.factor === 0)?.value ?? 's'
}

function DurationInput({
  value,
  onChange,
  id,
}: {
  value?: number
  onChange: (value?: number) => void
  id: string
}) {
  const [manualUnit, setManualUnit] = useState<DurationUnit | null>(null)
  const unit = manualUnit ?? pickBestDurationUnit(value)
  const factor = DURATION_UNITS.find(item => item.value === unit)?.factor ?? 1

  return (
    <div className={styles.durationInput}>
      <Input
        id={id}
        type="number"
        min={0}
        className="tabular-nums"
        value={value == null ? '' : value / factor}
        placeholder="系统默认"
        onChange={event => {
          const next = event.target.value
          setManualUnit(unit)
          onChange(next === '' ? undefined : Math.max(0, Number(next)) * factor)
        }}
      />
      <Select<DurationUnit>
        value={unit}
        onChange={nextUnit => {
          if (!nextUnit) return
          const nextFactor = DURATION_UNITS.find(item => item.value === nextUnit)?.factor ?? 1
          const visibleValue = value == null ? undefined : value / factor
          setManualUnit(nextUnit)
          onChange(visibleValue == null ? undefined : visibleValue * nextFactor)
        }}
        classes={{ trigger: styles.durationUnit }}
        options={DURATION_UNITS.map(item => ({ value: item.value, label: item.label }))}
      />
    </div>
  )
}

function SortableIdpCard({
  idp,
  onEdit,
  onDelete,
}: {
  idp: ApplicationIDPConfig
  onEdit: (idp: ApplicationIDPConfig) => void
  onDelete: (idp: ApplicationIDPConfig) => void
}) {
  /* eslint-disable react-hooks/refs -- dnd-kit exposes reactive fields through a hook result that this rule misclassifies as refs. */
  const sortable = useSortable({ id: idp.type })
  return (
    <div
      ref={sortable.setNodeRef}
      style={{
        transform: CSS.Transform.toString(sortable.transform),
        transition: sortable.transition,
      }}
      className={styles.idpCard}
      data-dragging={sortable.isDragging}
    >
      <button
        type="button"
        className={styles.idpCardDragHandle}
        aria-label="拖拽调整优先级"
        {...sortable.attributes}
        {...sortable.listeners}
      >
        <GripVertical />
      </button>
      <div className={styles.idpCardMain}>
        <span className={styles.idpTypeCell}>
          <span className={styles.idpIconBox}>
            <IdpIcon idpType={idp.type} />
          </span>
          <span className={styles.idpTypeCopy}>
            <span className={styles.idpTypeLabel}>{getIdpTypeLabel(idp.type)}</span>
            <code className={styles.idpTypeCode}>{idp.type}</code>
          </span>
        </span>
        <div className={styles.idpStrategy}>
          {(idp.strategy?.split(',').filter(Boolean) ?? ['通用']).map(strategy => (
            <Tag key={strategy} type="info">
              {strategy}
            </Tag>
          ))}
        </div>
      </div>
      <div className="flex gap-1">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="编辑身份源"
          onClick={() => onEdit(idp)}
        >
          <Pencil />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="text-destructive hover:text-destructive"
          aria-label="删除身份源"
          onClick={() => onDelete(idp)}
        >
          <Trash2 />
        </Button>
      </div>
    </div>
  )
  /* eslint-enable react-hooks/refs */
}

export function Detail() {
  const { appId } = useParams<{ appId: string }>()
  const domainId = useDomainId()
  const navigate = useAppNavigate()
  const [activeTab, setActiveTab] = useState<DetailTab>('basic')
  const [relationsView, setRelationsView] = useState<'table' | 'graph'>('table')
  const [addRelationOpen, setAddRelationOpen] = useState(false)
  const [configResetVersion, setConfigResetVersion] = useState(0)
  const [logoPopoverOpen, setLogoPopoverOpen] = useState(false)
  const [logoDraft, setLogoDraft] = useState('')
  const [logoDraftError, setLogoDraftError] = useState('')
  const [failedLogoUrl, setFailedLogoUrl] = useState<string | null>(null)
  const [idpOpen, setIdpOpen] = useState(false)
  const [editingIdp, setEditingIdp] = useState<ApplicationIDPConfig | null>(null)
  const [pendingDelete, setPendingDelete] = useState<ApplicationIDPConfig | null>(null)
  const [savingBasic, setSavingBasic] = useState(false)
  const [savingConfig, setSavingConfig] = useState(false)
  const [savingIdp, setSavingIdp] = useState(false)
  const [sortingIdp, setSortingIdp] = useState(false)
  const [loadingClientSecret, setLoadingClientSecret] = useState(false)
  const [clientSecret, setClientSecret] = useState<ApplicationSecret | null>(null)
  const [secretUnavailableAppId, setSecretUnavailableAppId] = useState<string | null>(null)
  const syncedAppIdRef = useRef<string | null>(null)

  const basicForm = useForm<BasicValues>({
    resolver: zodResolver(basicSchema),
    defaultValues: {
      name: '',
      description: '',
      logo_url: '',
    },
  })
  const configForm = useForm<ConfigValues>({
    resolver: zodResolver(configSchema),
    defaultValues: {
      allowed_redirect_uris: [],
      allowed_origins: [],
      allowed_logout_uris: [],
    },
  })
  const idpForm = useForm<IdpValues>({
    resolver: zodResolver(idpSchema),
    defaultValues: { type: '', priority: 0, strategy: '', t_app_id: '' },
  })

  const { data, loading, error, refresh } = useRequest(
    () => applicationApi.getDetail(domainId!, appId!),
    { ready: Boolean(domainId && appId), refreshDeps: [domainId, appId] }
  )
  const {
    data: serviceRelations,
    loading: relationsLoading,
    error: relationsError,
    refresh: refreshRelations,
  } = useRequest(() => applicationApi.getServiceRelations(domainId!, appId!), {
    ready: Boolean(domainId && appId && activeTab === 'relations'),
    refreshDeps: [domainId, appId],
  })
  const {
    data: idpConfigs,
    loading: idpLoading,
    error: idpError,
    refresh: refreshIdpConfigs,
  } = useRequest(() => applicationApi.getIDPConfigs(domainId!, appId!), {
    ready: Boolean(domainId && appId && activeTab === 'auth'),
    refreshDeps: [domainId, appId],
  })
  const { data: domainIdps } = useRequest(() => domainApi.getIDPConfigs(domainId!), {
    ready: Boolean(domainId && idpOpen),
  })

  useEffect(() => {
    if (!data) return
    const appChanged = syncedAppIdRef.current !== data.app_id
    if (appChanged || !basicForm.formState.isDirty) {
      basicForm.reset(basicFromApplication(data))
    }
    if (appChanged || !configForm.formState.isDirty) {
      configForm.reset(configFromApplication(data))
    }
    syncedAppIdRef.current = data.app_id
  }, [basicForm, configForm, data])

  const availableIdpTypes = useMemo(() => {
    const configured = new Set((idpConfigs ?? []).map(config => config.type))
    const source = domainIdps?.map(idp => idp.idp_type) ?? IDP_CATALOG.map(item => item.type)
    return source.filter(type => !configured.has(type) || editingIdp?.type === type)
  }, [domainIdps, editingIdp, idpConfigs])

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  const saveBasic = basicForm.handleSubmit(async values => {
    setSavingBasic(true)
    try {
      await applicationApi.update(domainId!, appId!, {
        name: values.name,
        description: values.description.trim() || null,
        logo_url: values.logo_url.trim() || null,
      })
      basicForm.reset(values)
      await refresh()
      toast.success('基本信息已保存')
    } catch {
      toast.error('基本信息保存失败')
    } finally {
      setSavingBasic(false)
    }
  })

  const watchedLogoUrl = basicForm.watch('logo_url')

  const openLogoPopover = (nextOpen: boolean) => {
    setLogoPopoverOpen(nextOpen)
    if (nextOpen) {
      setLogoDraft(basicForm.getValues('logo_url') ?? '')
      setLogoDraftError('')
    }
  }

  const applyLogoDraft = () => {
    const trimmed = logoDraft.trim()
    if (trimmed) {
      const check = z.string().url().safeParse(trimmed)
      if (!check.success) {
        setLogoDraftError('请输入完整的图片 URL（如 https://...）')
        return
      }
    }
    setFailedLogoUrl(null)
    basicForm.setValue('logo_url', trimmed, { shouldDirty: true, shouldValidate: true })
    setLogoPopoverOpen(false)
  }

  const clearLogo = () => {
    setFailedLogoUrl(null)
    basicForm.setValue('logo_url', '', { shouldDirty: true, shouldValidate: true })
    setLogoDraft('')
    setLogoDraftError('')
    setLogoPopoverOpen(false)
  }

  const saveConfig = configForm.handleSubmit(async values => {
    setSavingConfig(true)
    try {
      const normalized: ConfigValues = {
        allowed_redirect_uris: values.allowed_redirect_uris
          .map(item => item.trim())
          .filter(Boolean),
        allowed_origins: values.allowed_origins.map(item => item.trim()).filter(Boolean),
        allowed_logout_uris: values.allowed_logout_uris.map(item => item.trim()).filter(Boolean),
        id_token_expires_in: values.id_token_expires_in,
        refresh_token_expires_in: values.refresh_token_expires_in,
        refresh_token_absolute_expires_in: values.refresh_token_absolute_expires_in,
      }
      await applicationApi.update(domainId!, appId!, normalized)
      configForm.reset(normalized)
      await refresh()
      toast.success('配置信息已保存')
    } catch {
      toast.error('配置信息保存失败')
    } finally {
      setSavingConfig(false)
    }
  })

  const openCreateIdp = () => {
    setEditingIdp(null)
    idpForm.reset({ type: '', priority: 0, strategy: '', t_app_id: '' })
    setIdpOpen(true)
  }
  const openEditIdp = (idp: ApplicationIDPConfig) => {
    setEditingIdp(idp)
    idpForm.reset({
      type: idp.type,
      priority: idp.priority,
      strategy: idp.strategy ?? '',
      t_app_id: idp.t_app_id ?? '',
    })
    setIdpOpen(true)
  }
  const saveIdp = idpForm.handleSubmit(async values => {
    setSavingIdp(true)
    try {
      if (editingIdp) {
        await applicationApi.updateIDPConfig(domainId!, appId!, editingIdp.type, {
          priority: values.priority,
          strategy: values.strategy.trim() || null,
          t_app_id: values.t_app_id.trim() || null,
        })
      } else {
        await applicationApi.createIDPConfig(domainId!, appId!, {
          type: values.type,
          priority: values.priority,
          strategy: values.strategy.trim() || undefined,
          t_app_id: values.t_app_id.trim() || undefined,
        })
      }
      await refreshIdpConfigs()
      setIdpOpen(false)
      toast.success(editingIdp ? '身份源已更新' : '身份源已添加')
    } catch {
      toast.error(editingIdp ? '更新失败' : '添加失败')
    } finally {
      setSavingIdp(false)
    }
  })

  const revealClientSecret = async () => {
    setLoadingClientSecret(true)
    try {
      setClientSecret(await applicationApi.getSecret(domainId!, appId!))
      setSecretUnavailableAppId(null)
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 409) {
        setSecretUnavailableAppId(appId ?? null)
        toast.info('当前应用未启用密钥（公开客户端无 Client Secret）')
      } else {
        toast.error(reason instanceof Error ? reason.message : '获取客户端凭据失败')
      }
    } finally {
      setLoadingClientSecret(false)
    }
  }

  const copyCredential = async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value)
      toast.success(`${label}已复制`)
    } catch {
      toast.error(`复制${label}失败`)
    }
  }

  const deleteIdp = async () => {
    if (!pendingDelete) return
    setSavingIdp(true)
    try {
      await applicationApi.deleteIDPConfig(domainId!, appId!, pendingDelete.type)
      await refreshIdpConfigs()
      setPendingDelete(null)
      toast.success('身份源已删除')
    } catch {
      toast.error('删除失败')
    } finally {
      setSavingIdp(false)
    }
  }

  const handleDragEnd = async ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id || !idpConfigs?.length) return
    const from = idpConfigs.findIndex(item => item.type === active.id)
    const to = idpConfigs.findIndex(item => item.type === over.id)
    if (from < 0 || to < 0) return
    setSortingIdp(true)
    try {
      const reordered = arrayMove(idpConfigs, from, to)
      await Promise.all(
        reordered.map((item, index) =>
          applicationApi.updateIDPConfig(domainId!, appId!, item.type, {
            priority: reordered.length - index - 1,
          })
        )
      )
      await refreshIdpConfigs()
      toast.success('身份源优先级已更新')
    } catch {
      toast.error('更新优先级失败')
    } finally {
      setSortingIdp(false)
    }
  }

  if (loading)
    return (
      <div className={styles.loading}>
        <BrandLoader brand="hermes" size="sm" ariaLabel="正在读取应用详情" />
      </div>
    )
  if (error || !data)
    return (
      <Empty
        title="无法读取应用"
        description="该应用不存在，或 Hermes 管理接口暂时不可用。"
        actions={
          <div className="flex gap-2">
            <Button type="button" onClick={refresh}>
              重试
            </Button>
            <Button type="button" variant="outline" onClick={() => navigate('/applications')}>
              返回列表
            </Button>
          </div>
        }
      />
    )

  const uriFields = [
    {
      name: 'allowed_redirect_uris',
      label: '允许的重定向地址',
      description: '登录或授权后允许跳转的完整 URI。',
    },
    {
      name: 'allowed_origins',
      label: '允许的来源',
      description: '允许浏览器跨域请求的 scheme://host[:port]。',
    },
    {
      name: 'allowed_logout_uris',
      label: '登出跳转地址',
      description: '用户登出后允许跳转的白名单地址。',
    },
  ] as const
  const durationFields = [
    {
      name: 'id_token_expires_in',
      label: 'ID Token 有效期',
      description: '用户登录后签发的身份令牌。',
    },
    {
      name: 'refresh_token_expires_in',
      label: 'Refresh Token 有效期',
      description: '用于无感刷新访问令牌。',
    },
    {
      name: 'refresh_token_absolute_expires_in',
      label: 'Refresh Token 绝对有效期',
      description: '刷新令牌最长存活时间；0 表示不设绝对上限。',
    },
  ] as const

  return (
    <div className={styles.container}>
      <header className={styles.pageHeader}>
        <div className={styles.headerLead}>
          <div className={styles.pageHero}>
            <span className={styles.appLogo}>
              {(() => {
                const resolvedLogo = resolveBrandLogoUrl(data.logo_url, data.app_id)
                return resolvedLogo ? (
                  <img src={resolvedLogo} alt="" />
                ) : (
                  <AppWindow aria-hidden="true" />
                )
              })()}
            </span>
            <div className={styles.pageTitleText}>
              <div className={styles.pageTitleRow}>
                <h1>{data.name || data.app_id}</h1>
                <CopyableId value={data.domain_id} label="域 ID" prefix="域" />
              </div>
              <p>{data.description || '管理应用配置、身份源与服务权限'}</p>
            </div>
          </div>

          <span className={styles.metaDivider} aria-hidden="true" />

          <dl className={styles.metaGroup}>
            <div className={styles.credentialRow}>
              <dt>Client ID</dt>
              <dd>
                <CopyableId value={data.app_id} label="Client ID" />
              </dd>
            </div>
            <div className={styles.credentialRow}>
              <dt>Client Secret</dt>
              <dd>
                {secretUnavailableAppId === appId ? (
                  <Tag type="info">未初始化密钥</Tag>
                ) : (
                  <Button
                    type="button"
                    size="xs"
                    variant="outline"
                    disabled={loadingClientSecret}
                    onClick={() => void revealClientSecret()}
                  >
                    {loadingClientSecret ? <LoaderCircle className="animate-spin" /> : <KeyRound />}
                    获取 Secret
                  </Button>
                )}
              </dd>
            </div>
          </dl>
        </div>

        <dl className={`${styles.metaGroup} ${styles.headerTimestamps}`}>
          <div className={styles.metaRow}>
            <dt>创建于</dt>
            <dd>
              <time dateTime={data.created_at}>{formatDateTime(data.created_at)}</time>
            </dd>
          </div>
          <div className={styles.metaRow}>
            <dt>更新于</dt>
            <dd>
              <time dateTime={data.updated_at}>{formatDateTime(data.updated_at)}</time>
            </dd>
          </div>
        </dl>
      </header>

      <div className={styles.workspaceCard}>
        <div className={styles.workspaceHeader}>
          <Segmented<DetailTab>
            aria-label="应用详情视图"
            value={activeTab}
            onChange={value => setActiveTab(value)}
            classes={{ indicator: styles.segmentIndicator }}
            options={[
              { value: 'basic', label: '基本配置', icon: <SlidersHorizontal /> },
              { value: 'auth', label: '认证方式', icon: <ShieldCheck /> },
              { value: 'relations', label: '关联关系', icon: <Network /> },
            ]}
          />
          {activeTab === 'auth' ? (
            <div className={styles.panelActions}>
              <Button type="button" size="sm" onClick={openCreateIdp}>
                <Plus aria-hidden="true" />
                添加身份源
              </Button>
            </div>
          ) : null}
          {activeTab === 'relations' ? (
            <div className={styles.panelActions}>
              <Segmented<'table' | 'graph'>
                size="sm"
                aria-label="权限展示视图"
                value={relationsView}
                onChange={value => setRelationsView(value)}
                classes={{ indicator: styles.segmentIndicator }}
                options={[
                  { value: 'table', label: '表格', icon: <Table2 /> },
                  { value: 'graph', label: '图谱', icon: <Network /> },
                ]}
              />
              {relationsView === 'table' ? (
                <Button type="button" size="sm" onClick={() => setAddRelationOpen(true)}>
                  <Plus aria-hidden="true" />
                  添加授权
                </Button>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className={styles.workspaceBody}>
          {activeTab === 'basic' ? (
            <div className={styles.sections}>
              <section className={styles.section} aria-labelledby="app-basic-section">
                <header className={styles.sectionHeader}>
                  <h2 id="app-basic-section" className={styles.sectionTitle}>
                    基本信息
                  </h2>
                  <div className={styles.panelActions}>
                    {basicForm.formState.isDirty ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={savingBasic}
                        onClick={() => {
                          setFailedLogoUrl(null)
                          basicForm.reset(basicFromApplication(data))
                        }}
                      >
                        取消
                      </Button>
                    ) : null}
                    <Button
                      type="button"
                      size="sm"
                      disabled={savingBasic || !basicForm.formState.isDirty}
                      onClick={() => void saveBasic()}
                    >
                      {savingBasic ? <LoaderCircle className="animate-spin" /> : <Save />}保存
                    </Button>
                  </div>
                </header>
                <div className={styles.basicLayout}>
                  <div className={styles.logoPickerColumn}>
                    <Popover
                      open={logoPopoverOpen}
                      onOpenChange={openLogoPopover}
                      align="start"
                      classes={{ content: styles.logoPopover }}
                      trigger={
                        <button type="button" className={styles.logoTile} aria-label="更换应用图标">
                          {(() => {
                            const previewUrl = resolveBrandLogoUrl(
                              watchedLogoUrl?.trim() || undefined,
                              data.app_id
                            )
                            return previewUrl && failedLogoUrl !== previewUrl ? (
                              <img
                                src={previewUrl}
                                alt=""
                                onError={() => setFailedLogoUrl(previewUrl)}
                              />
                            ) : (
                              <AppWindow className={styles.logoFallback} aria-hidden="true" />
                            )
                          })()}
                          <span className={styles.logoScrim} aria-hidden="true">
                            <Pencil />
                            <span>更换图标</span>
                          </span>
                        </button>
                      }
                      content={
                        <div className={styles.logoPopoverBody}>
                          <FormField
                            label="图标地址"
                            htmlFor="application-logo-draft"
                            error={logoDraftError || undefined}
                            description="输入完整图片 URL，留空则使用默认图标。"
                          >
                            <Input
                              id="application-logo-draft"
                              type="url"
                              autoFocus
                              value={logoDraft}
                              placeholder="https://example.com/logo.svg"
                              onChange={event => {
                                setLogoDraft(event.target.value)
                                if (logoDraftError) setLogoDraftError('')
                              }}
                              onKeyDown={event => {
                                if (event.key === 'Enter') {
                                  event.preventDefault()
                                  applyLogoDraft()
                                }
                              }}
                            />
                          </FormField>
                          <div className={styles.logoPopoverActions}>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              disabled={!watchedLogoUrl}
                              onClick={clearLogo}
                            >
                              恢复默认
                            </Button>
                            <Button type="button" size="sm" onClick={applyLogoDraft}>
                              确定
                            </Button>
                          </div>
                        </div>
                      }
                    />
                    <span className={styles.logoHint}>点击更换图标</span>
                    {basicForm.formState.errors.logo_url?.message ? (
                      <p className={styles.fieldError} role="alert">
                        {basicForm.formState.errors.logo_url.message}
                      </p>
                    ) : null}
                  </div>

                  <div className={styles.basicFields}>
                    <FormField
                      label="应用名称"
                      htmlFor="application-name"
                      required
                      error={basicForm.formState.errors.name?.message}
                    >
                      <Input id="application-name" maxLength={32} {...basicForm.register('name')} />
                    </FormField>
                    <FormField
                      label="描述"
                      htmlFor="application-description"
                      error={basicForm.formState.errors.description?.message}
                    >
                      <Input.TextArea
                        id="application-description"
                        rows={3}
                        placeholder="简要说明该应用的用途与接入场景"
                        {...basicForm.register('description')}
                      />
                    </FormField>
                  </div>
                </div>
              </section>

              <section className={styles.section} aria-labelledby="app-config-section">
                <header className={styles.sectionHeader}>
                  <h2 id="app-config-section" className={styles.sectionTitle}>
                    配置信息
                  </h2>
                  <div className={styles.panelActions}>
                    {configForm.formState.isDirty ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={savingConfig}
                        onClick={() => {
                          configForm.reset(configFromApplication(data))
                          setConfigResetVersion(v => v + 1)
                        }}
                      >
                        取消
                      </Button>
                    ) : null}
                    <Button
                      type="button"
                      size="sm"
                      disabled={savingConfig || !configForm.formState.isDirty}
                      onClick={() => void saveConfig()}
                    >
                      {savingConfig ? <LoaderCircle className="animate-spin" /> : <Save />}保存
                    </Button>
                  </div>
                </header>

                <div className={styles.settingList}>
                  {uriFields.map(field => (
                    <Controller
                      key={field.name}
                      name={field.name}
                      control={configForm.control}
                      render={({ field: controlField, fieldState }) => (
                        <div className={styles.settingRow}>
                          <div className={styles.settingMeta}>
                            <label htmlFor={field.name}>{field.label}</label>
                            <p>{field.description}</p>
                          </div>
                          <div className={styles.settingControl}>
                            <UriTagsInput
                              id={field.name}
                              value={controlField.value}
                              onChange={controlField.onChange}
                              placeholder="输入地址后按回车"
                            />
                            {fieldState.error?.message ? (
                              <p className={styles.fieldError} role="alert">
                                {fieldState.error.message}
                              </p>
                            ) : null}
                          </div>
                        </div>
                      )}
                    />
                  ))}

                  <div className={styles.tokenSection}>
                    <div className={styles.subSectionHeader}>
                      <h3>令牌有效期</h3>
                      <p>留空使用系统默认值；Refresh Token 绝对有效期填 0 表示不设绝对上限。</p>
                    </div>
                    <div className={styles.durationGrid}>
                      {durationFields.map(field => (
                        <Controller
                          key={`${field.name}-${configResetVersion}`}
                          name={field.name}
                          control={configForm.control}
                          render={({ field: controlField, fieldState }) => (
                            <div className={styles.durationItem}>
                              <FormField
                                label={field.label}
                                htmlFor={field.name}
                                description={field.description}
                                error={fieldState.error?.message}
                              >
                                <DurationInput
                                  id={field.name}
                                  value={controlField.value}
                                  onChange={controlField.onChange}
                                />
                              </FormField>
                            </div>
                          )}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </section>
            </div>
          ) : null}

          {activeTab === 'auth' ? (
            <div className={styles.authContent}>
              {idpError ? (
                <Alert
                  variant="error"
                  title="应用身份源加载失败"
                  action={<Button onClick={refreshIdpConfigs}>重试</Button>}
                />
              ) : idpLoading || sortingIdp ? (
                <div className="flex min-h-40 items-center justify-center">
                  <Spinner />
                </div>
              ) : !idpConfigs?.length ? (
                <Empty
                  title="尚未配置身份源"
                  description="添加后，应用即可使用该身份源完成认证。"
                  actions={
                    <Button type="button" onClick={openCreateIdp}>
                      <Plus />
                      添加身份源
                    </Button>
                  }
                />
              ) : (
                <>
                  <p className={styles.tabHint}>
                    拖动手柄可调整登录页展示的身份源优先级 · 共 {idpConfigs.length} 个身份源
                  </p>
                  <DndContext
                    sensors={sensors}
                    collisionDetection={closestCenter}
                    onDragEnd={handleDragEnd}
                  >
                    <SortableContext
                      items={idpConfigs.map(item => item.type)}
                      strategy={verticalListSortingStrategy}
                    >
                      <div className={styles.idpList}>
                        {idpConfigs.map(idp => (
                          <SortableIdpCard
                            key={idp.type}
                            idp={idp}
                            onEdit={openEditIdp}
                            onDelete={setPendingDelete}
                          />
                        ))}
                      </div>
                    </SortableContext>
                  </DndContext>
                </>
              )}
            </div>
          ) : null}

          {activeTab === 'relations' ? (
            <ServicePermissionsView
              appId={appId!}
              appName={data.name}
              appLogoUrl={resolveBrandLogoUrl(data.logo_url, data.app_id)}
              data={serviceRelations ?? []}
              loading={relationsLoading}
              error={relationsError}
              view={relationsView}
              addOpen={addRelationOpen}
              onAddOpenChange={setAddRelationOpen}
              onRetry={refreshRelations}
              onNavigateToService={id => navigate(`/services/${id}`)}
              onRelationsChange={refreshRelations}
            />
          ) : null}
        </div>
      </div>

      <Dialog
        open={clientSecret !== null}
        onOpenChange={open => {
          if (!open) setClientSecret(null)
        }}
        title="OAuth 客户端凭据"
        description="请保存到目标服务的 Secret 配置中。Atlas 不会持久化这份明文。"
        footer={
          <Button type="button" onClick={() => setClientSecret(null)}>
            完成
          </Button>
        }
      >
        {clientSecret ? (
          <div className="grid gap-4">
            {(
              [
                ['Client ID', clientSecret.client_id],
                ['Client Secret', clientSecret.secret],
              ] as const
            ).map(([label, value]) => (
              <div key={label} className="grid gap-2">
                <span className="text-sm font-medium">{label}</span>
                <div className="flex gap-2">
                  <Input value={value} readOnly className="font-mono" aria-label={label} />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label={`复制 ${label}`}
                    onClick={() => void copyCredential(label, value)}
                  >
                    <Copy />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        ) : null}
      </Dialog>

      <Dialog
        open={idpOpen}
        onOpenChange={open => {
          setIdpOpen(open)
          if (!open) setEditingIdp(null)
        }}
        title={editingIdp ? '编辑身份源' : '添加身份源'}
        description="身份源由域统一提供，优先级数值越大越优先。"
      >
        <form className="grid gap-5" onSubmit={saveIdp} noValidate>
          <Controller
            name="type"
            control={idpForm.control}
            render={({ field, fieldState }) => (
              <FormField
                label="身份源类型"
                htmlFor="idp-type"
                required
                error={fieldState.error?.message}
              >
                <Select<string>
                  id="idp-type"
                  value={field.value || null}
                  onChange={value => field.onChange(value ?? '')}
                  disabled={Boolean(editingIdp)}
                  placeholder="选择身份源类型"
                  options={availableIdpTypes.map(type => ({
                    value: type,
                    label: getIdpTypeLabel(type),
                  }))}
                />
              </FormField>
            )}
          />
          <Controller
            name="priority"
            control={idpForm.control}
            render={({ field, fieldState }) => (
              <FormField label="优先级" htmlFor="idp-priority" error={fieldState.error?.message}>
                <Input
                  id="idp-priority"
                  type="number"
                  min={0}
                  value={field.value}
                  onChange={event => field.onChange(Number(event.target.value))}
                />
              </FormField>
            )}
          />
          <FormField
            label="策略"
            htmlFor="idp-strategy"
            error={idpForm.formState.errors.strategy?.message}
          >
            <Input id="idp-strategy" placeholder="如：password" {...idpForm.register('strategy')} />
          </FormField>
          <FormField
            label="第三方应用 ID"
            htmlFor="idp-t-app-id"
            error={idpForm.formState.errors.t_app_id?.message}
          >
            <Input
              id="idp-t-app-id"
              placeholder="留空时使用域级配置"
              {...idpForm.register('t_app_id')}
            />
          </FormField>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setIdpOpen(false)}>
              取消
            </Button>
            <Button type="submit" disabled={savingIdp}>
              {savingIdp ? <LoaderCircle className="animate-spin" /> : null}
              {editingIdp ? '保存' : '添加'}
            </Button>
          </div>
        </form>
      </Dialog>

      <Dialog
        open={pendingDelete !== null}
        onOpenChange={open => !open && setPendingDelete(null)}
        title="删除身份源"
        description={`确定删除“${pendingDelete ? getIdpTypeLabel(pendingDelete.type) : ''}”配置？`}
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setPendingDelete(null)}>
              取消
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={savingIdp}
              onClick={() => void deleteIdp()}
            >
              {savingIdp ? <LoaderCircle className="animate-spin" /> : <Trash2 />}删除
            </Button>
          </>
        }
      />
    </div>
  )
}
