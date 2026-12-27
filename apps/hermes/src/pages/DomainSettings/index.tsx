import { useMemo, useState, type FormEvent } from 'react'
import { useRequest } from 'ahooks'
import { useNavigate } from 'react-router-dom'
import { Alert, Button, Dialog, Empty, Input, Select, Spinner, Tag, toast } from '@heliannuuthus/ui'
import {
  Fingerprint,
  Globe,
  KeyRound,
  Layers3,
  LoaderCircle,
  Pencil,
  Plus,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Trash2,
  UserRound,
} from 'lucide-react'
import { formatDateTime } from '@atlas/shared'
import { BrandLoader } from '@atlas/ui/brand-loader'
import { CopyableId } from '@atlas/ui/copyable-id'
import {
  IDP_CATALOG,
  IDP_CATEGORY_LABELS,
  getIdpCatalogItem,
  getIdpIconUrl,
  getIdpTypeLabel,
  type IdpCatalogItem,
} from '@/constants/idp'
import { useDomainId } from '@/contexts/DomainContext'
import { domainApi, idpKeyApi } from '@/services'
import type { DomainIDPConfig, IDPKey } from '@/types'
import styles from './index.module.scss'

interface ConfigDraft {
  idp_type: string
  customType: boolean
  priority: string
  strategy: string
  t_app_id: string
}

interface KeyDraft {
  idp_type: string
  t_app_id: string
  t_secret: string
}

const STRATEGY_PRESETS = ['password', 'webauthn'] as const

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
        className={styles.idpBrandImg}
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

function toggleStrategyToken(current: string, token: string): string {
  const tokens = current
    .split(',')
    .map(part => part.trim())
    .filter(Boolean)
  const next = tokens.includes(token) ? tokens.filter(part => part !== token) : [...tokens, token]
  return next.join(',')
}

export function DomainSettings() {
  const domainId = useDomainId()!
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [savingDomain, setSavingDomain] = useState(false)
  const [confirmDeleteDomain, setConfirmDeleteDomain] = useState(false)
  const [deletingDomain, setDeletingDomain] = useState(false)

  const [configDraft, setConfigDraft] = useState<ConfigDraft | null>(null)
  const [editingConfig, setEditingConfig] = useState<DomainIDPConfig | null>(null)
  const [savingConfig, setSavingConfig] = useState(false)
  const [pendingConfigDelete, setPendingConfigDelete] = useState<DomainIDPConfig | null>(null)

  const [keyDraft, setKeyDraft] = useState<KeyDraft | null>(null)
  const [editingKey, setEditingKey] = useState<IDPKey | null>(null)
  const [savingKey, setSavingKey] = useState(false)
  const [pendingKeyDelete, setPendingKeyDelete] = useState<IDPKey | null>(null)

  const { data, loading, error, refresh } = useRequest(
    async () => {
      const domain = await domainApi.getDetail(domainId)
      const [configsResult, keysResult] = await Promise.allSettled([
        domainApi.getIDPConfigs(domainId),
        idpKeyApi.getList(),
      ])
      return {
        domain,
        configs: configsResult.status === 'fulfilled' ? configsResult.value : [],
        configsError: configsResult.status === 'rejected',
        keys: keysResult.status === 'fulfilled' ? keysResult.value : [],
        keysError: keysResult.status === 'rejected',
      }
    },
    {
      refreshDeps: [domainId],
      onSuccess: result => {
        setName(result.domain.name)
        setDescription(result.domain.description ?? '')
      },
    }
  )

  const enabledTypes = useMemo(
    () => new Set((data?.configs ?? []).map(config => config.idp_type)),
    [data?.configs]
  )

  const availableCatalog = useMemo(
    () => IDP_CATALOG.filter(item => !enabledTypes.has(item.type)),
    [enabledTypes]
  )

  const keyLookup = useMemo(() => {
    const map = new Map<string, IDPKey[]>()
    for (const key of data?.keys ?? []) {
      const list = map.get(key.idp_type) ?? []
      list.push(key)
      map.set(key.idp_type, list)
    }
    return map
  }, [data?.keys])

  const matchingKeysForDraft = useMemo(
    () => (configDraft?.idp_type ? (keyLookup.get(configDraft.idp_type.trim()) ?? []) : []),
    [configDraft?.idp_type, keyLookup]
  )

  const activeCatalogMeta = configDraft?.idp_type
    ? getIdpCatalogItem(configDraft.idp_type.trim())
    : undefined

  const saveDomain = async (event: FormEvent) => {
    event.preventDefault()
    if (!name.trim()) return
    setSavingDomain(true)
    try {
      await domainApi.update(domainId, {
        name: name.trim(),
        description: description.trim() || null,
      })
      toast.success('域信息已保存')
      refresh()
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : '域信息保存失败')
    } finally {
      setSavingDomain(false)
    }
  }

  const deleteDomain = async () => {
    if (deletingDomain) return
    setDeletingDomain(true)
    try {
      await domainApi.delete(domainId)
      toast.success('工作域已删除')
      setConfirmDeleteDomain(false)
      navigate('/', { replace: true })
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : '删除工作域失败')
    } finally {
      setDeletingDomain(false)
    }
  }

  const openEnablePreset = (item: IdpCatalogItem) => {
    const existingKeys = keyLookup.get(item.type) ?? []
    setEditingConfig(null)
    setConfigDraft({
      idp_type: item.type,
      customType: false,
      priority: String(Math.max(10, (data?.configs.length ?? 0) * 10 + 10)),
      strategy: item.defaultStrategy ?? '',
      t_app_id: existingKeys[0]?.t_app_id ?? item.suggestedTAppId ?? '',
    })
  }

  const openCustomConfig = () => {
    setEditingConfig(null)
    setConfigDraft({
      idp_type: '',
      customType: true,
      priority: '10',
      strategy: '',
      t_app_id: '',
    })
  }

  const openEditConfig = (config: DomainIDPConfig) => {
    setEditingConfig(config)
    setConfigDraft({
      idp_type: config.idp_type,
      customType: !getIdpCatalogItem(config.idp_type),
      priority: String(config.priority),
      strategy: config.strategy ?? '',
      t_app_id: config.t_app_id,
    })
  }

  const saveConfig = async () => {
    if (!configDraft?.idp_type.trim() || !configDraft.t_app_id.trim()) return
    setSavingConfig(true)
    try {
      if (editingConfig) {
        await domainApi.updateIDPConfig(domainId, editingConfig.idp_type, {
          priority: Number(configDraft.priority) || 0,
          strategy: configDraft.strategy.trim() || null,
          t_app_id: configDraft.t_app_id.trim(),
        })
      } else {
        await domainApi.createIDPConfig(domainId, {
          idp_type: configDraft.idp_type.trim(),
          priority: Number(configDraft.priority) || 0,
          strategy: configDraft.strategy.trim() || undefined,
          t_app_id: configDraft.t_app_id.trim(),
        })
      }
      toast.success(editingConfig ? '身份源配置已更新' : '身份源已启用')
      setConfigDraft(null)
      setEditingConfig(null)
      refresh()
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : '身份源配置保存失败')
    } finally {
      setSavingConfig(false)
    }
  }

  const openCreateKey = (presetType?: string) => {
    setEditingKey(null)
    setKeyDraft({
      idp_type: presetType ?? '',
      t_app_id: '',
      t_secret: '',
    })
  }

  const saveKey = async () => {
    if (!keyDraft?.idp_type.trim() || !keyDraft.t_app_id.trim() || !keyDraft.t_secret) return
    setSavingKey(true)
    try {
      const savedType = keyDraft.idp_type.trim()
      const savedAppId = keyDraft.t_app_id.trim()
      if (editingKey) {
        await idpKeyApi.update(editingKey.idp_type, editingKey.t_app_id, keyDraft.t_secret)
      } else {
        await idpKeyApi.create({
          idp_type: savedType,
          t_app_id: savedAppId,
          t_secret: keyDraft.t_secret,
        })
      }
      toast.success(editingKey ? '凭据已轮换' : '凭据已保存')
      setKeyDraft(null)
      setEditingKey(null)
      if (configDraft && configDraft.idp_type.trim() === savedType && !configDraft.t_app_id) {
        setConfigDraft({ ...configDraft, t_app_id: savedAppId })
      }
      refresh()
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : 'IDP 凭据保存失败')
    } finally {
      setSavingKey(false)
    }
  }

  const deleteConfig = async () => {
    if (!pendingConfigDelete) return
    try {
      await domainApi.deleteIDPConfig(domainId, pendingConfigDelete.idp_type)
      setPendingConfigDelete(null)
      refresh()
      toast.success('已移除该身份源')
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : '移除身份源失败')
    }
  }

  const deleteKey = async () => {
    if (!pendingKeyDelete) return
    try {
      await idpKeyApi.delete(pendingKeyDelete.idp_type, pendingKeyDelete.t_app_id)
      setPendingKeyDelete(null)
      refresh()
      toast.success('IDP 凭据已删除')
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : 'IDP 凭据删除失败')
    }
  }

  if (loading) {
    return (
      <div className={styles.state}>
        <BrandLoader brand="hermes" size="sm" label="正在读取工作域配置…" />
      </div>
    )
  }

  if (error || !data) {
    return (
      <Empty
        title="工作域配置暂不可用"
        description="无法读取 Hermes 域管理接口，请稍后重试。"
        actions={<Button onClick={refresh}>重试</Button>}
      />
    )
  }

  const activeStrategies = (configDraft?.strategy ?? '')
    .split(',')
    .map(part => part.trim())
    .filter(Boolean)

  return (
    <section className={styles.page} aria-labelledby="domain-settings-title">
      <header className={styles.pageHeader}>
        <div>
          <div className={styles.titleRow}>
            <h1 id="domain-settings-title">域与身份源</h1>
            <CopyableId value={domainId} label="域 ID" size="md" />
          </div>
          <p>维护当前工作域的基础信息、允许接入的身份提供方（IDP）策略与第三方凭据。</p>
        </div>
        <Button variant="outline" onClick={refresh}>
          <RefreshCw aria-hidden="true" />
          刷新
        </Button>
      </header>

      <div className={styles.sections}>
        <form className={styles.panel} onSubmit={event => void saveDomain(event)}>
          <div className={styles.panelHeader}>
            <div className={styles.panelHeading}>
              <span className={styles.panelIcon}>
                <Layers3 aria-hidden="true" />
              </span>
              <div>
                <div className={styles.panelTitleRow}>
                  <h2>域基本信息</h2>
                  <CopyableId value={domainId} label="域 ID" />
                </div>
                <p>名称与描述会同步展示在域管理与顶部工作域切换菜单中。</p>
              </div>
            </div>
            <Button type="submit" disabled={savingDomain || !name.trim()}>
              {savingDomain ? <Spinner size="sm" /> : null}
              保存修改
            </Button>
          </div>
          <div className={styles.metaGrid}>
            <label className={`${styles.field} ${styles.fieldFull}`}>
              <span>域名称</span>
              <Input
                value={name}
                onChange={event => setName(event.target.value)}
                placeholder="输入工作域名称"
                required
              />
            </label>
            <label className={`${styles.field} ${styles.fieldFull}`}>
              <span>域描述</span>
              <Input.TextArea
                value={description}
                onChange={event => setDescription(event.target.value)}
                placeholder="说明该工作域承载的用户范围与业务边界"
                rows={3}
              />
            </label>
          </div>
          <div className={styles.dangerBar}>
            <span>删除工作域将一并清理域内应用、服务与身份源配置，且无法恢复。</span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className={styles.dangerButton}
              onClick={() => setConfirmDeleteDomain(true)}
            >
              <Trash2 aria-hidden="true" />
              删除工作域
            </Button>
          </div>
        </form>

        <section className={styles.panel} aria-labelledby="idp-configs-title">
          <div className={styles.panelHeader}>
            <div className={styles.panelHeading}>
              <span className={styles.panelIcon}>
                <ShieldCheck aria-hidden="true" />
              </span>
              <div>
                <h2 id="idp-configs-title">身份源配置（已启用 {data.configs.length} 项）</h2>
                <p>域内应用仅可选用此处已启用的身份源；优先级数值越大越靠前。</p>
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={openCustomConfig}>
              <Plus aria-hidden="true" />
              自定义添加
            </Button>
          </div>

          {data.configsError ? (
            <div className={styles.alertWrap}>
              <Alert
                variant="error"
                title="身份源策略读取失败"
                description="无法加载当前域的 IDP 配置，请点击右上角刷新重试。"
              />
            </div>
          ) : null}

          <div className={styles.panelBody}>
            {data.configs.length > 0 ? (
              <div className={styles.enabledList}>
                {data.configs.map(config => {
                  const catalogItem = getIdpCatalogItem(config.idp_type)
                  const matchedKey = (keyLookup.get(config.idp_type) ?? []).some(
                    key => key.t_app_id === config.t_app_id
                  )
                  const strategies = config.strategy
                    ? config.strategy
                        .split(',')
                        .map(part => part.trim())
                        .filter(Boolean)
                    : []
                  return (
                    <article key={config.idp_type} className={styles.enabledRow}>
                      <div className={styles.idpIdentity}>
                        <span className={styles.idpIconWrap}>
                          <IdpIcon idpType={config.idp_type} />
                        </span>
                        <div className={styles.idpCopy}>
                          <div className={styles.idpNameLine}>
                            <strong>{getIdpTypeLabel(config.idp_type)}</strong>
                            <code>{config.idp_type}</code>
                            <Tag type="info">优先级 {config.priority}</Tag>
                          </div>
                          <div className={styles.idpMetaLine}>
                            <span>应用凭据 ID：</span>
                            <CopyableId value={config.t_app_id} label="第三方应用 ID" />
                            {catalogItem?.requiresCredential && !matchedKey ? (
                              <Tag type="warning">未匹配凭据密钥</Tag>
                            ) : null}
                          </div>
                        </div>
                      </div>
                      <div className={styles.strategyTags}>
                        {strategies.length > 0 ? (
                          strategies.map(strategy => (
                            <Tag key={strategy} type="default">
                              {strategy}
                            </Tag>
                          ))
                        ) : (
                          <span className={styles.mutedText}>默认策略</span>
                        )}
                      </div>
                      <div className={styles.rowActions}>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => openEditConfig(config)}
                        >
                          <Pencil aria-hidden="true" />
                          配置
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`移除 ${getIdpTypeLabel(config.idp_type)}`}
                          onClick={() => setPendingConfigDelete(config)}
                        >
                          <Trash2 aria-hidden="true" />
                        </Button>
                      </div>
                    </article>
                  )
                })}
              </div>
            ) : (
              <div className={styles.emptyBlock}>
                <Empty
                  title="当前域尚未启用身份源"
                  description="从下方身份源目录中选择需要支持的登录方式，点击「启用」完成配置。"
                />
              </div>
            )}

            {availableCatalog.length > 0 ? (
              <div className={styles.catalogBlock}>
                <div className={styles.catalogHeader}>
                  <h3>可启用的身份源</h3>
                  <span>点击「启用」快速配置并加入到当前工作域</span>
                </div>
                <div className={styles.catalogGrid}>
                  {availableCatalog.map(item => {
                    const keyCount = (keyLookup.get(item.type) ?? []).length
                    return (
                      <article key={item.type} className={styles.catalogCard}>
                        <div className={styles.catalogCardHead}>
                          <span className={styles.idpIconWrap}>
                            <IdpIcon idpType={item.type} />
                          </span>
                          <div className={styles.catalogCardTitle}>
                            <strong>{item.label}</strong>
                            <code>{item.type}</code>
                          </div>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => openEnablePreset(item)}
                          >
                            <Plus aria-hidden="true" />
                            启用
                          </Button>
                        </div>
                        <p className={styles.catalogDesc}>{item.description}</p>
                        <div className={styles.catalogFoot}>
                          <span>{IDP_CATEGORY_LABELS[item.category]}</span>
                          {item.requiresCredential ? (
                            <span>
                              {keyCount > 0 ? `已有 ${keyCount} 条凭据` : '需关联第三方凭据'}
                            </span>
                          ) : (
                            <span>内置认证</span>
                          )}
                        </div>
                      </article>
                    )
                  })}
                </div>
              </div>
            ) : null}
          </div>
        </section>

        <section className={styles.panel} aria-labelledby="idp-keys-title">
          <div className={styles.panelHeader}>
            <div className={styles.panelHeading}>
              <span className={styles.panelIcon}>
                <KeyRound aria-hidden="true" />
              </span>
              <div>
                <h2 id="idp-keys-title">IDP 凭据库（{data.keys.length}）</h2>
                <p>全局加密存储第三方身份源 App Secret，提交后不回显明文。</p>
              </div>
            </div>
            <Button size="sm" onClick={() => openCreateKey()}>
              <Plus aria-hidden="true" />
              新增凭据
            </Button>
          </div>

          {data.keysError ? (
            <div className={styles.alertWrap}>
              <Alert
                variant="error"
                title="IDP 凭据读取失败"
                description="无法读取全局凭据列表，请确认当前账号拥有管理员权限。"
              />
            </div>
          ) : data.keys.length === 0 ? (
            <div className={styles.emptyBlock}>
              <Empty
                title="还没有第三方 IDP 凭据"
                description="配置 GitHub、Google、微信、抖音等第三方登录前，可先录入对应的 App ID 与 Secret。"
                actions={
                  <Button variant="outline" onClick={() => openCreateKey()}>
                    <Plus aria-hidden="true" />
                    新增凭据
                  </Button>
                }
              />
            </div>
          ) : (
            <div className={styles.keyList}>
              <div className={styles.keyHeader}>
                <span>身份源类型</span>
                <span>第三方应用 ID</span>
                <span>最近更新</span>
                <span />
              </div>
              {data.keys.map(key => (
                <article key={`${key.idp_type}:${key.t_app_id}`} className={styles.keyRow}>
                  <div className={styles.keyTypeCell}>
                    <span className={styles.idpIconSmall}>
                      <IdpIcon idpType={key.idp_type} />
                    </span>
                    <strong>{getIdpTypeLabel(key.idp_type)}</strong>
                    <code>{key.idp_type}</code>
                  </div>
                  <div className={styles.keyAppId}>
                    <CopyableId value={key.t_app_id} label="第三方应用 ID" />
                  </div>
                  <time dateTime={key.updated_at}>{formatDateTime(key.updated_at)}</time>
                  <div className={styles.rowActions}>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setEditingKey(key)
                        setKeyDraft({
                          idp_type: key.idp_type,
                          t_app_id: key.t_app_id,
                          t_secret: '',
                        })
                      }}
                    >
                      轮换 Secret
                    </Button>
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="ghost"
                      aria-label={`删除 ${key.idp_type} 凭据`}
                      onClick={() => setPendingKeyDelete(key)}
                    >
                      <Trash2 aria-hidden="true" />
                    </Button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>

      <Dialog
        open={configDraft !== null}
        onOpenChange={open => {
          if (!open && !savingConfig) {
            setConfigDraft(null)
            setEditingConfig(null)
          }
        }}
        closable={!savingConfig}
        title={
          editingConfig
            ? `配置身份源 · ${getIdpTypeLabel(editingConfig.idp_type)}`
            : configDraft && !configDraft.customType && configDraft.idp_type
              ? `启用身份源 · ${getIdpTypeLabel(configDraft.idp_type)}`
              : '添加身份源配置'
        }
        description="启用后，该工作域下的应用即可选择此身份源。"
        footer={
          <>
            <Button
              type="button"
              variant="outline"
              disabled={savingConfig}
              onClick={() => {
                setConfigDraft(null)
                setEditingConfig(null)
              }}
            >
              取消
            </Button>
            <Button
              type="button"
              disabled={
                savingConfig || !configDraft?.idp_type.trim() || !configDraft.t_app_id.trim()
              }
              onClick={() => void saveConfig()}
            >
              {savingConfig ? <LoaderCircle className={styles.spinner} aria-hidden="true" /> : null}
              {editingConfig ? '保存配置' : '确认启用'}
            </Button>
          </>
        }
      >
        {configDraft ? (
          <div className={styles.dialogFields}>
            <label className={styles.field}>
              <span>身份源类型</span>
              {editingConfig || !configDraft.customType ? (
                <Input
                  value={`${getIdpTypeLabel(configDraft.idp_type)} (${configDraft.idp_type})`}
                  disabled
                />
              ) : (
                <Input
                  value={configDraft.idp_type}
                  onChange={event =>
                    setConfigDraft({ ...configDraft, idp_type: event.target.value })
                  }
                  placeholder="例如 github / google / staff"
                />
              )}
            </label>

            <div className={styles.field}>
              <div className={styles.fieldLabelRow}>
                <span>第三方应用 ID（t_app_id）</span>
                {activeCatalogMeta?.requiresCredential ? (
                  <button
                    type="button"
                    className={styles.inlineLink}
                    onClick={() => openCreateKey(configDraft.idp_type)}
                  >
                    + 新增凭据
                  </button>
                ) : null}
              </div>
              <Input
                value={configDraft.t_app_id}
                onChange={event => setConfigDraft({ ...configDraft, t_app_id: event.target.value })}
                placeholder={
                  activeCatalogMeta?.requiresCredential
                    ? '填入或选择对应的第三方 App ID / Client ID'
                    : `默认可填 ${configDraft.idp_type || 'default'}`
                }
              />
              {matchingKeysForDraft.length > 0 ? (
                <div className={styles.quickChips}>
                  <span>已有凭据：</span>
                  {matchingKeysForDraft.map(key => (
                    <button
                      key={key.t_app_id}
                      type="button"
                      className={styles.chipButton}
                      data-active={configDraft.t_app_id === key.t_app_id}
                      onClick={() => setConfigDraft({ ...configDraft, t_app_id: key.t_app_id })}
                    >
                      {key.t_app_id}
                    </button>
                  ))}
                </div>
              ) : activeCatalogMeta?.requiresCredential ? (
                <small className={styles.fieldHint}>
                  暂未检测到该类型的加密凭据，可先点右上角「+ 新增凭据」录入 Secret。
                </small>
              ) : (
                <small className={styles.fieldHint}>
                  内置认证不依赖第三方密钥，保留默认标识即可提交。
                </small>
              )}
            </div>

            <label className={styles.field}>
              <span>排序优先级</span>
              <Input
                type="number"
                min={0}
                value={configDraft.priority}
                onChange={event => setConfigDraft({ ...configDraft, priority: event.target.value })}
              />
              <small className={styles.fieldHint}>数值越大，在登录页展示顺序越靠前。</small>
            </label>

            <div className={styles.field}>
              <span>认证策略（可选，多个以逗号分隔）</span>
              <Input
                value={configDraft.strategy}
                onChange={event => setConfigDraft({ ...configDraft, strategy: event.target.value })}
                placeholder="例如 password,webauthn"
              />
              <div className={styles.quickChips}>
                <span>快捷选择：</span>
                {STRATEGY_PRESETS.map(token => (
                  <button
                    key={token}
                    type="button"
                    className={styles.chipButton}
                    data-active={activeStrategies.includes(token)}
                    onClick={() =>
                      setConfigDraft({
                        ...configDraft,
                        strategy: toggleStrategyToken(configDraft.strategy, token),
                      })
                    }
                  >
                    {token}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : null}
      </Dialog>

      <Dialog
        open={keyDraft !== null}
        onOpenChange={open => {
          if (!open && !savingKey) {
            setKeyDraft(null)
            setEditingKey(null)
          }
        }}
        closable={!savingKey}
        title={editingKey ? '轮换 IDP 凭据' : '新增 IDP 凭据'}
        description="Secret 提交后将以 AES-GCM 加密存储，不再回显明文。"
        footer={
          <>
            <Button
              type="button"
              variant="outline"
              disabled={savingKey}
              onClick={() => {
                setKeyDraft(null)
                setEditingKey(null)
              }}
            >
              取消
            </Button>
            <Button
              type="button"
              disabled={
                savingKey ||
                !keyDraft?.idp_type.trim() ||
                !keyDraft.t_app_id.trim() ||
                !keyDraft.t_secret
              }
              onClick={() => void saveKey()}
            >
              {savingKey ? <LoaderCircle className={styles.spinner} aria-hidden="true" /> : null}
              {editingKey ? '确认轮换' : '保存凭据'}
            </Button>
          </>
        }
      >
        {keyDraft ? (
          <div className={styles.dialogFields}>
            <div className={styles.field}>
              <span>身份源类型</span>
              {editingKey ? (
                <Input
                  value={`${getIdpTypeLabel(keyDraft.idp_type)} (${keyDraft.idp_type})`}
                  disabled
                />
              ) : (
                <Select<string>
                  value={keyDraft.idp_type || null}
                  onChange={value => setKeyDraft({ ...keyDraft, idp_type: value ?? '' })}
                  placeholder="选择身份源类型"
                  options={[
                    ...IDP_CATALOG.filter(item => item.requiresCredential).map(item => ({
                      value: item.type,
                      label: `${item.label} (${item.type})`,
                    })),
                    ...(keyDraft.idp_type &&
                    !IDP_CATALOG.some(
                      item => item.requiresCredential && item.type === keyDraft.idp_type
                    )
                      ? [
                          {
                            value: keyDraft.idp_type,
                            label: `${getIdpTypeLabel(keyDraft.idp_type)} (${keyDraft.idp_type})`,
                          },
                        ]
                      : []),
                  ]}
                />
              )}
            </div>
            <label className={styles.field}>
              <span>第三方应用 ID（t_app_id）</span>
              <Input
                value={keyDraft.t_app_id}
                disabled={Boolean(editingKey)}
                onChange={event => setKeyDraft({ ...keyDraft, t_app_id: event.target.value })}
                placeholder="例如 OAuth Client ID 或小程序 AppID"
              />
            </label>
            <label className={styles.field}>
              <span>应用 Secret</span>
              <Input
                type="password"
                value={keyDraft.t_secret}
                onChange={event => setKeyDraft({ ...keyDraft, t_secret: event.target.value })}
                placeholder="输入对应密钥内容"
                autoComplete="new-password"
              />
            </label>
          </div>
        ) : null}
      </Dialog>

      <Dialog
        open={pendingConfigDelete !== null}
        onOpenChange={open => !open && setPendingConfigDelete(null)}
        title="移除身份源"
        description={`确定从当前域移除“${pendingConfigDelete ? getIdpTypeLabel(pendingConfigDelete.idp_type) : ''}”？移除后该域下的应用将无法再选用此身份源。`}
        cancel={{ label: '取消' }}
        confirm={{ label: '确认移除', onClick: () => void deleteConfig() }}
      />

      <Dialog
        open={pendingKeyDelete !== null}
        onOpenChange={open => !open && setPendingKeyDelete(null)}
        title="删除 IDP 凭据"
        description={`确定删除 ${pendingKeyDelete?.idp_type ?? ''} / ${pendingKeyDelete?.t_app_id ?? ''}？引用此凭据的第三方登录将立即失败。`}
        cancel={{ label: '取消' }}
        confirm={{ label: '确认删除', onClick: () => void deleteKey() }}
      />

      <Dialog
        open={confirmDeleteDomain}
        onOpenChange={open => !open && !deletingDomain && setConfirmDeleteDomain(false)}
        closable={!deletingDomain}
        title="删除工作域"
        description={`确定删除“${data.domain.name || domainId}”？域内应用、服务与身份源配置将一并删除，此操作无法撤销。`}
        footer={
          <>
            <Button
              type="button"
              variant="outline"
              disabled={deletingDomain}
              onClick={() => setConfirmDeleteDomain(false)}
            >
              取消
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={deletingDomain}
              onClick={() => void deleteDomain()}
            >
              {deletingDomain ? (
                <LoaderCircle className={styles.spinner} aria-hidden="true" />
              ) : null}
              确认删除
            </Button>
          </>
        }
      />
    </section>
  )
}
