import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  Alert,
  Button,
  Dialog,
  Empty,
  Input,
  Pagination,
  Spinner,
  Tag,
  toast,
} from '@heliannuuthus/ui'
import {
  FileCode2,
  FolderCog,
  History,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react'
import { CopyableId } from '@atlas/ui/copyable-id'
import {
  chaosConfigCenterApi,
  type ConfigCenterStatus,
  type ConfigKeyParams,
  type ConfigNamespace,
  type ConfigSummary,
} from '@/services'
import { ConfigEditorDrawer } from './ConfigEditorDrawer'
import { HistoryDrawer } from './HistoryDrawer'
import { NamespaceModal } from './NamespaceModal'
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

  const [namespaceModalOpen, setNamespaceModalOpen] = useState(false)
  const [editorState, setEditorState] = useState<{
    open: boolean
    mode: 'create' | 'edit'
    targetKey: ConfigKeyParams | null
  }>({ open: false, mode: 'create', targetKey: null })
  const [historyTarget, setHistoryTarget] = useState<ConfigKeyParams | null>(null)
  const [pendingDelete, setPendingDelete] = useState<ConfigSummary | null>(null)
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
      setPage(1)
    }
  }, [])

  const loadConfigs = useCallback(
    async (namespaceId: string, filters: { dataId: string; group: string }, targetPage: number) => {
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
      } catch (reason) {
        setConfigs([])
        setTotal(0)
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
    setPage(1)
  }

  const handleRefresh = () => {
    if (!status?.enabled || !status.reachable) {
      void bootstrap()
      return
    }
    void loadConfigs(activeNamespaceId, appliedFilters, page)
  }

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return
    setDeleting(true)
    try {
      await chaosConfigCenterApi.deleteConfig({
        namespace_id: pendingDelete.namespace_id,
        group: pendingDelete.group,
        data_id: pendingDelete.data_id,
      })
      toast.success(`配置 ${pendingDelete.data_id} 已删除`)
      setPendingDelete(null)
      void loadConfigs(activeNamespaceId, appliedFilters, page)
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
          <p>通过 Chaos 统一鉴权管理集群内 r-nacos 命名空间、运行时配置、发布 Diff 与历史回滚。</p>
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

          <form className={styles.toolbar} onSubmit={handleSearch} aria-label="配置筛选">
            <label className={styles.searchField}>
              <span className={styles.fieldLabel}>Data ID</span>
              <Input
                prefix={<Search aria-hidden="true" />}
                value={dataIdInput}
                onChange={event => setDataIdInput(event.target.value)}
                placeholder="按 Data ID 模糊检索"
                spellCheck={false}
              />
            </label>
            <label className={styles.groupField}>
              <span className={styles.fieldLabel}>Group</span>
              <Input
                value={groupInput}
                onChange={event => setGroupInput(event.target.value)}
                placeholder="DEFAULT_GROUP"
                spellCheck={false}
              />
            </label>
            <div className={styles.toolbarActions}>
              <Button type="submit" disabled={listLoading}>
                筛选
              </Button>
              {hasFilters ? (
                <Button type="button" variant="ghost" onClick={handleResetFilters}>
                  重置
                </Button>
              ) : null}
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="刷新配置列表"
                onClick={handleRefresh}
              >
                <RefreshCw aria-hidden="true" />
              </Button>
            </div>
            <span className={styles.totalCount}>{listLoading ? '读取中…' : `共 ${total} 项`}</span>
          </form>

          <section className={styles.inventory} aria-busy={listLoading}>
            <div className={styles.tableHead} aria-hidden="true">
              <span>Data ID</span>
              <span>Group</span>
              <span>校验摘要</span>
              <span>大小</span>
              <span className={styles.alignRight}>操作</span>
            </div>

            {listLoading ? (
              <div className={styles.state}>
                <Spinner /> 正在加载「{activeNamespace.name}」配置…
              </div>
            ) : listError ? (
              <div className={styles.state}>
                <p>{listError}</p>
                <Button variant="outline" onClick={handleRefresh}>
                  重试
                </Button>
              </div>
            ) : configs.length === 0 ? (
              <div className={styles.emptyWrap}>
                <Empty
                  icon={<FileCode2 />}
                  title={hasFilters ? '没有匹配的配置项' : '该命名空间暂无配置'}
                  description={
                    hasFilters
                      ? '尝试清空筛选条件或切换到其他命名空间。'
                      : `在「${activeNamespace.name}」下新建第一份运行时配置。`
                  }
                  actions={
                    hasFilters ? (
                      <Button variant="outline" onClick={handleResetFilters}>
                        清空筛选
                      </Button>
                    ) : (
                      <Button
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
              configs.map(item => {
                const keyParams: ConfigKeyParams = {
                  namespace_id: item.namespace_id,
                  group: item.group,
                  data_id: item.data_id,
                }
                return (
                  <article
                    key={`${item.namespace_id}:${item.group}:${item.data_id}`}
                    className={styles.row}
                  >
                    <div className={styles.identity}>
                      <span className={styles.rowIcon}>
                        <FileCode2 aria-hidden="true" />
                      </span>
                      <div className={styles.identityBody}>
                        <div className={styles.identityTitle}>
                          <button
                            type="button"
                            className={styles.dataIdLink}
                            onClick={() =>
                              setEditorState({ open: true, mode: 'edit', targetKey: keyParams })
                            }
                          >
                            {item.data_id}
                          </button>
                          <CopyableId value={item.data_id} label="Data ID" />
                        </div>
                        {item.desc ? <small>{item.desc}</small> : null}
                      </div>
                    </div>

                    <div className={styles.groupCell}>
                      <Tag type="default">{item.group}</Tag>
                    </div>

                    <div className={styles.md5Cell}>
                      <code>{item.md5 ? item.md5.slice(0, 12) : '—'}</code>
                    </div>

                    <div className={styles.sizeCell}>{formatBytes(item.content_size)}</div>

                    <div className={styles.rowActions}>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`编辑 ${item.data_id}`}
                        onClick={() =>
                          setEditorState({ open: true, mode: 'edit', targetKey: keyParams })
                        }
                      >
                        <Pencil aria-hidden="true" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`查看 ${item.data_id} 历史版本`}
                        onClick={() => setHistoryTarget(keyParams)}
                      >
                        <History aria-hidden="true" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`删除 ${item.data_id}`}
                        onClick={() => setPendingDelete(item)}
                      >
                        <Trash2 aria-hidden="true" />
                      </Button>
                    </div>
                  </article>
                )
              })
            )}

            {!listLoading && total > DEFAULT_PAGE_SIZE ? (
              <div className={styles.paginationBar}>
                <Pagination
                  page={page}
                  total={total}
                  limit={{ value: DEFAULT_PAGE_SIZE }}
                  summary={(count, [start, end]) => `第 ${start}–${end} 项，共 ${count} 项`}
                  onChange={nextPage => setPage(nextPage)}
                />
              </div>
            ) : null}
          </section>
        </>
      ) : bootLoading ? (
        <div className={styles.bootState}>
          <Spinner /> 正在连接配置中心…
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
        onSaved={() => {
          void loadConfigs(activeNamespaceId, appliedFilters, page)
        }}
      />

      <HistoryDrawer
        open={historyTarget !== null}
        namespace={activeNamespace}
        targetKey={historyTarget}
        onOpenChange={nextOpen => {
          if (!nextOpen) setHistoryTarget(null)
        }}
        onRolledBack={() => {
          void loadConfigs(activeNamespaceId, appliedFilters, page)
        }}
      />

      <Dialog
        open={pendingDelete !== null}
        onOpenChange={nextOpen => {
          if (!nextOpen && !deleting) setPendingDelete(null)
        }}
        title="删除配置"
        description={`确认从命名空间「${activeNamespace.name}」删除配置 ${pendingDelete?.group ?? ''} / ${pendingDelete?.data_id ?? ''}？删除后依赖该配置的服务将收到变更通知。`}
        cancel={{ label: '取消' }}
        confirm={{
          label: deleting ? '删除中…' : '确认删除',
          onClick: () => void handleConfirmDelete(),
        }}
      />
    </section>
  )
}
