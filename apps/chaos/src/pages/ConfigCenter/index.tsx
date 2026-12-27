import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Alert, Button, Dialog, Empty, Input, Pagination, Spinner, toast } from '@heliannuuthus/ui'
import { BrandLoader } from '@atlas/ui/brand-loader'
import { FileCode2, FolderCog, Plus, RefreshCw, Search, SlidersHorizontal } from 'lucide-react'
import {
  chaosConfigCenterApi,
  type ConfigCenterStatus,
  type ConfigDetail,
  type ConfigKeyParams,
  type ConfigNamespace,
  type ConfigSummary,
} from '@/services'
import { ConfigEditorDrawer } from './ConfigEditorDrawer'
import { ConfigReader } from './ConfigReader'
import { HistoryDrawer } from './HistoryDrawer'
import { NamespaceModal } from './NamespaceModal'
import { formatLabel, inferConfigFormat } from './syntax'
import styles from './index.module.scss'

const DEFAULT_PAGE_SIZE = 20

const fallbackPublicNamespace: ConfigNamespace = {
  id: '',
  name: 'public',
  type: '0',
  builtin: true,
}

function formatBytes(size: number): string {
  if (size < 1024) return `${size} B`
  return `${(size / 1024).toFixed(1)} KiB`
}

function keyEquals(a: ConfigKeyParams | null, b: ConfigKeyParams | null): boolean {
  if (!a || !b) return false
  return a.namespace_id === b.namespace_id && a.group === b.group && a.data_id === b.data_id
}

export function ConfigCenter() {
  const [status, setStatus] = useState<ConfigCenterStatus | null>(null)
  const [namespaces, setNamespaces] = useState<ConfigNamespace[]>([fallbackPublicNamespace])
  const [activeNamespaceId, setActiveNamespaceId] = useState('')

  const [dataIdInput, setDataIdInput] = useState('')
  const [groupInput, setGroupInput] = useState('')
  const [appliedFilters, setAppliedFilters] = useState({ dataId: '', group: '' })
  const [page, setPage] = useState(1)

  const [configs, setConfigs] = useState<ConfigSummary[]>([])
  const [total, setTotal] = useState(0)
  const [bootLoading, setBootLoading] = useState(true)
  const [listLoading, setListLoading] = useState(false)
  const [listError, setListError] = useState<string | null>(null)

  const [selectedKey, setSelectedKey] = useState<ConfigKeyParams | null>(null)
  const [readerReloadToken, setReaderReloadToken] = useState(0)
  const [mobileView, setMobileView] = useState<'list' | 'reader'>('list')

  const [namespaceModalOpen, setNamespaceModalOpen] = useState(false)
  const [editorState, setEditorState] = useState<{
    open: boolean
    mode: 'create' | 'edit'
    targetKey: ConfigKeyParams | null
  }>({ open: false, mode: 'create', targetKey: null })
  const [historyTarget, setHistoryTarget] = useState<ConfigKeyParams | null>(null)
  const [pendingDelete, setPendingDelete] = useState<ConfigKeyParams | null>(null)
  const [deleting, setDeleting] = useState(false)

  const activeNamespace = useMemo(
    () =>
      namespaces.find(ns => ns.id === activeNamespaceId) ??
      namespaces[0] ??
      fallbackPublicNamespace,
    [activeNamespaceId, namespaces]
  )

  const loadNamespaces = useCallback(async (selectId?: string) => {
    const res = await chaosConfigCenterApi.listNamespaces()
    const nextList = res.items.length > 0 ? res.items : [fallbackPublicNamespace]
    setNamespaces(nextList)
    if (selectId !== undefined) {
      const exists = nextList.some(item => item.id === selectId)
      setActiveNamespaceId(exists ? selectId : (nextList[0]?.id ?? ''))
      setSelectedKey(null)
      setMobileView('list')
      setPage(1)
    }
  }, [])

  const loadConfigs = useCallback(
    async (
      namespaceId: string,
      filters: { dataId: string; group: string },
      targetPage: number,
      preferKey?: ConfigKeyParams | null
    ) => {
      setListLoading(true)
      setListError(null)
      try {
        const res = await chaosConfigCenterApi.listConfigs({
          namespace_id: namespaceId,
          data_id: filters.dataId || undefined,
          group: filters.group || undefined,
          page: targetPage,
          page_size: DEFAULT_PAGE_SIZE,
        })
        setConfigs(res.items)
        setTotal(res.total)

        setSelectedKey(current => {
          const desired = preferKey !== undefined ? preferKey : current
          if (desired) {
            const match = res.items.find(
              item =>
                item.namespace_id === desired.namespace_id &&
                item.group === desired.group &&
                item.data_id === desired.data_id
            )
            if (match) {
              return {
                namespace_id: match.namespace_id,
                group: match.group,
                data_id: match.data_id,
              }
            }
          }
          const first = res.items[0]
          return first
            ? {
                namespace_id: first.namespace_id,
                group: first.group,
                data_id: first.data_id,
              }
            : null
        })
      } catch (reason) {
        setConfigs([])
        setTotal(0)
        setSelectedKey(null)
        setListError(reason instanceof Error ? reason.message : '读取配置列表失败')
      } finally {
        setListLoading(false)
      }
    },
    []
  )

  const bootstrap = useCallback(async () => {
    setBootLoading(true)
    setListError(null)
    try {
      const nextStatus = await chaosConfigCenterApi.getStatus()
      setStatus(nextStatus)
      if (nextStatus.enabled && nextStatus.reachable) {
        await loadNamespaces()
      }
    } catch (reason) {
      setStatus({ enabled: true, reachable: false })
      setListError(reason instanceof Error ? reason.message : '无法连接配置中心状态接口')
    } finally {
      setBootLoading(false)
    }
  }, [loadNamespaces])

  useEffect(() => {
    void bootstrap()
  }, [bootstrap])

  useEffect(() => {
    if (!status?.enabled || !status.reachable) return
    void loadConfigs(activeNamespaceId, appliedFilters, page)
  }, [activeNamespaceId, appliedFilters, loadConfigs, page, status])

  const handleSearch = (event: FormEvent) => {
    event.preventDefault()
    setPage(1)
    setAppliedFilters({
      dataId: dataIdInput.trim(),
      group: groupInput.trim(),
    })
  }

  const handleResetFilters = () => {
    setDataIdInput('')
    setGroupInput('')
    setPage(1)
    setAppliedFilters({ dataId: '', group: '' })
  }

  const handleNamespaceSelect = (nsId: string) => {
    if (nsId === activeNamespaceId) return
    setActiveNamespaceId(nsId)
    setSelectedKey(null)
    setMobileView('list')
    setPage(1)
  }

  const handleRefresh = () => {
    if (!status?.enabled || !status.reachable) {
      void bootstrap()
      return
    }
    void loadConfigs(activeNamespaceId, appliedFilters, page)
    setReaderReloadToken(n => n + 1)
  }

  const handleSelectConfig = (item: ConfigSummary) => {
    setSelectedKey({
      namespace_id: item.namespace_id,
      group: item.group,
      data_id: item.data_id,
    })
    setMobileView('reader')
  }

  const handleSaved = (saved: ConfigDetail) => {
    const savedKey: ConfigKeyParams = {
      namespace_id: saved.namespace_id,
      group: saved.group,
      data_id: saved.data_id,
    }
    setSelectedKey(savedKey)
    setReaderReloadToken(n => n + 1)
    void loadConfigs(activeNamespaceId, appliedFilters, page, savedKey)
  }

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return
    setDeleting(true)
    try {
      await chaosConfigCenterApi.deleteConfig(pendingDelete)
      toast.success(`配置 ${pendingDelete.data_id} 已删除`)
      const deleted = pendingDelete
      setPendingDelete(null)
      if (keyEquals(selectedKey, deleted)) {
        setSelectedKey(null)
        setMobileView('list')
      }
      void loadConfigs(activeNamespaceId, appliedFilters, page, null)
    } catch {
      // Request interceptor surfaces API error toast
    } finally {
      setDeleting(false)
    }
  }

  const serviceReady = Boolean(status?.enabled && status?.reachable)
  const hasFilters = Boolean(appliedFilters.dataId || appliedFilters.group)

  return (
    <section className={styles.page} aria-labelledby="config-center-title">
      <header className={styles.header}>
        <div>
          <span className={styles.kicker}>CONTROL PLANE / CONFIG CENTER</span>
          <h1 id="config-center-title">配置中心</h1>
          <p>按命名空间浏览集群 r-nacos 实时配置，支持语法高亮阅读、发布前 Diff 核对与历史回滚。</p>
        </div>

        <div className={styles.headerEnd}>
          <div
            className={styles.statusPill}
            data-state={
              bootLoading
                ? 'loading'
                : !status?.enabled
                  ? 'disabled'
                  : status.reachable
                    ? 'ready'
                    : 'error'
            }
          >
            <span className={styles.statusDot} aria-hidden="true" />
            <span>
              {bootLoading
                ? '检测连接'
                : !status?.enabled
                  ? '未启用'
                  : status.reachable
                    ? 'r-nacos 在线'
                    : '上游不可达'}
            </span>
          </div>

          <Button
            variant="outline"
            disabled={!serviceReady}
            onClick={() => setNamespaceModalOpen(true)}
          >
            <FolderCog aria-hidden="true" /> 命名空间
          </Button>
          <Button
            disabled={!serviceReady}
            onClick={() => setEditorState({ open: true, mode: 'create', targetKey: null })}
          >
            <Plus aria-hidden="true" /> 新建配置
          </Button>
        </div>
      </header>

      {!bootLoading && status && !status.enabled ? (
        <Alert
          variant="info"
          title="配置中心尚未在当前 Chaos 实例启用"
          description="请在集群部署配置中填写 [rnacos] 集群内地址与服务账号凭据后重启 Chaos。"
          action={
            <Button variant="outline" onClick={() => void bootstrap()}>
              重新检测
            </Button>
          }
        />
      ) : null}

      {!bootLoading && status?.enabled && !status.reachable ? (
        <Alert
          variant="error"
          title="无法连接到集群内 r-nacos 服务"
          description="请确认 rnacos Pod 处于 Running 状态且 NetworkPolicy 已放通 chaos 访问 10848 端口。"
          action={
            <Button variant="outline" onClick={() => void bootstrap()}>
              重试连接
            </Button>
          }
        />
      ) : null}

      {serviceReady ? (
        <>
          <section className={styles.namespaceRail} aria-label="命名空间切换">
            <div className={styles.railLabel}>
              <SlidersHorizontal aria-hidden="true" />
              <span>命名空间</span>
            </div>
            <div className={styles.railTabs} role="tablist" aria-label="命名空间列表">
              {namespaces.map(ns => {
                const isSelected = ns.id === activeNamespace.id
                return (
                  <button
                    key={ns.id || 'public'}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    className={styles.nsTab}
                    onClick={() => handleNamespaceSelect(ns.id)}
                  >
                    <strong>{ns.name}</strong>
                    {ns.id ? <code>{ns.id}</code> : <span className={styles.defaultTag}>默认</span>}
                  </button>
                )
              })}
            </div>
          </section>

          <div className={styles.workbench} data-mobile-view={mobileView}>
            <aside className={styles.listRail} aria-label="配置索引列表" aria-busy={listLoading}>
              <form className={styles.filterBox} onSubmit={handleSearch} aria-label="配置筛选">
                <div className={styles.filterRow}>
                  <Input
                    prefix={<Search aria-hidden="true" />}
                    value={dataIdInput}
                    onChange={event => setDataIdInput(event.target.value)}
                    placeholder="检索 Data ID…"
                    aria-label="按 Data ID 筛选"
                    spellCheck={false}
                  />
                  <Button size="sm" type="submit" disabled={listLoading}>
                    筛选
                  </Button>
                </div>

                <Input
                  value={groupInput}
                  onChange={event => setGroupInput(event.target.value)}
                  placeholder="Group（默认全部，如 DEFAULT_GROUP）"
                  aria-label="按 Group 筛选"
                  spellCheck={false}
                />

                <div className={styles.filterMeta}>
                  <span className={styles.totalCount}>
                    {listLoading ? '读取中…' : `共 ${total} 项配置`}
                  </span>
                  <div className={styles.filterActions}>
                    {hasFilters ? (
                      <Button type="button" size="xs" variant="ghost" onClick={handleResetFilters}>
                        重置
                      </Button>
                    ) : null}
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label="刷新配置列表"
                      onClick={handleRefresh}
                    >
                      <RefreshCw aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              </form>

              {listLoading ? (
                <div className={styles.state}>
                  <Spinner /> 正在加载「{activeNamespace.name}」配置…
                </div>
              ) : listError ? (
                <div className={styles.state}>
                  <p>{listError}</p>
                  <Button size="sm" variant="outline" onClick={handleRefresh}>
                    重试
                  </Button>
                </div>
              ) : configs.length === 0 ? (
                <div className={styles.emptyWrap}>
                  <Empty
                    icon={<FileCode2 />}
                    title={hasFilters ? '没有匹配的配置' : '暂无配置'}
                    description={
                      hasFilters
                        ? '请调整筛选条件或切换命名空间。'
                        : `在「${activeNamespace.name}」下新建第一份配置。`
                    }
                    actions={
                      hasFilters ? (
                        <Button size="sm" variant="outline" onClick={handleResetFilters}>
                          清空筛选
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          onClick={() =>
                            setEditorState({ open: true, mode: 'create', targetKey: null })
                          }
                        >
                          <Plus aria-hidden="true" /> 新建配置
                        </Button>
                      )
                    }
                  />
                </div>
              ) : (
                <div className={styles.itemList} role="listbox" aria-label="配置项列表">
                  {configs.map(item => {
                    const key: ConfigKeyParams = {
                      namespace_id: item.namespace_id,
                      group: item.group,
                      data_id: item.data_id,
                    }
                    const isActive = keyEquals(selectedKey, key)
                    const inferredFormat = inferConfigFormat(item.data_id)
                    return (
                      <button
                        key={`${item.namespace_id}:${item.group}:${item.data_id}`}
                        type="button"
                        role="option"
                        aria-selected={isActive}
                        className={styles.configItem}
                        data-active={isActive}
                        onClick={() => handleSelectConfig(item)}
                      >
                        <div className={styles.itemTop}>
                          <span className={styles.itemName} title={item.data_id}>
                            {item.data_id}
                          </span>
                          <span className={styles.itemFormat}>{formatLabel(inferredFormat)}</span>
                        </div>
                        <div className={styles.itemSub}>
                          <span className={styles.itemGroup}>{item.group}</span>
                          <span>{formatBytes(item.content_size)}</span>
                        </div>
                        {item.desc ? <span className={styles.itemDesc}>{item.desc}</span> : null}
                      </button>
                    )
                  })}
                </div>
              )}

              {!listLoading && total > DEFAULT_PAGE_SIZE ? (
                <div className={styles.paginationBar}>
                  <Pagination
                    size="sm"
                    page={page}
                    total={total}
                    limit={{ value: DEFAULT_PAGE_SIZE }}
                    onChange={nextPage => setPage(nextPage)}
                  />
                </div>
              ) : null}
            </aside>

            <div className={styles.readerSlot}>
              <ConfigReader
                namespace={activeNamespace}
                selectedKey={selectedKey}
                reloadToken={readerReloadToken}
                onBack={() => setMobileView('list')}
                onEdit={key => setEditorState({ open: true, mode: 'edit', targetKey: key })}
                onHistory={key => setHistoryTarget(key)}
                onDelete={detail =>
                  setPendingDelete({
                    namespace_id: detail.namespace_id,
                    group: detail.group,
                    data_id: detail.data_id,
                  })
                }
              />
            </div>
          </div>
        </>
      ) : bootLoading ? (
        <div className={styles.bootState}>
          <BrandLoader brand="chaos" size="sm" label="正在连接配置中心…" />
        </div>
      ) : null}

      <NamespaceModal
        open={namespaceModalOpen}
        namespaces={namespaces}
        onOpenChange={setNamespaceModalOpen}
        onChanged={selectId => {
          void loadNamespaces(selectId)
        }}
      />

      <ConfigEditorDrawer
        open={editorState.open}
        mode={editorState.mode}
        namespace={activeNamespace}
        targetKey={editorState.targetKey}
        onOpenChange={nextOpen => setEditorState(current => ({ ...current, open: nextOpen }))}
        onSaved={handleSaved}
      />

      <HistoryDrawer
        open={historyTarget !== null}
        namespace={activeNamespace}
        targetKey={historyTarget}
        onOpenChange={nextOpen => {
          if (!nextOpen) setHistoryTarget(null)
        }}
        onRolledBack={() => {
          setReaderReloadToken(n => n + 1)
          void loadConfigs(activeNamespaceId, appliedFilters, page)
        }}
      />

      <Dialog
        open={pendingDelete !== null}
        onOpenChange={nextOpen => {
          if (!nextOpen && !deleting) setPendingDelete(null)
        }}
        title="删除配置"
        description={`确认从命名空间「${activeNamespace.name}」删除配置 ${pendingDelete?.group ?? ''} / ${pendingDelete?.data_id ?? ''}？删除后订阅该配置的服务将收到变更通知。`}
        cancel={{ label: '取消' }}
        confirm={{
          label: deleting ? '删除中…' : '确认删除',
          onClick: () => void handleConfirmDelete(),
        }}
      />
    </section>
  )
}
