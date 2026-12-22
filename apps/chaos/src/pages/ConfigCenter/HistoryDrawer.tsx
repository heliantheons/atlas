import { useEffect, useState } from 'react'
import { Button, Dialog, Drawer, Empty, Pagination, Spinner, Tag, toast } from '@heliannuuthus/ui'
import { AlertCircle, Clock, Diff, FileText, RotateCcw } from 'lucide-react'
import {
  chaosConfigCenterApi,
  type ConfigHistoryItem,
  type ConfigKeyParams,
  type ConfigNamespace,
} from '@/services'
import { DiffViewer } from './DiffViewer'
import styles from './HistoryDrawer.module.scss'

interface HistoryDrawerProps {
  open: boolean
  namespace: ConfigNamespace
  targetKey: ConfigKeyParams | null
  onOpenChange: (open: boolean) => void
  onRolledBack: () => void
}

function formatTimestamp(ms: number): string {
  if (!ms) return '未知时间'
  return new Intl.DateTimeFormat('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(new Date(ms))
}

export function HistoryDrawer({
  open,
  namespace,
  targetKey,
  onOpenChange,
  onRolledBack,
}: HistoryDrawerProps) {
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [items, setItems] = useState<ConfigHistoryItem[]>([])
  const [total, setTotal] = useState(0)
  const [currentContent, setCurrentContent] = useState('')
  const [selected, setSelected] = useState<ConfigHistoryItem | null>(null)
  const [viewMode, setViewMode] = useState<'diff' | 'raw'>('diff')
  const [pendingRollback, setPendingRollback] = useState<ConfigHistoryItem | null>(null)
  const [rollingBack, setRollingBack] = useState(false)

  useEffect(() => {
    if (!open || !targetKey) return
    let cancelled = false
    setLoading(true)
    setError(null)

    void Promise.all([
      chaosConfigCenterApi.listHistory({ ...targetKey, page, page_size: 15 }),
      chaosConfigCenterApi
        .getConfig(targetKey)
        .then(detail => detail.content)
        .catch(() => ''),
    ])
      .then(([historyRes, liveContent]) => {
        if (cancelled) return
        setItems(historyRes.items)
        setTotal(historyRes.total)
        setCurrentContent(liveContent)
        setSelected(historyRes.items[0] ?? null)
      })
      .catch(reason => {
        if (cancelled) return
        setError(reason instanceof Error ? reason.message : '读取历史版本失败')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [open, page, targetKey])

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setPage(1)
      setPendingRollback(null)
    }
    onOpenChange(nextOpen)
  }

  const confirmRollback = async () => {
    if (!targetKey || !pendingRollback) return
    setRollingBack(true)
    try {
      await chaosConfigCenterApi.rollbackConfig({
        ...targetKey,
        history_id: pendingRollback.id,
      })
      toast.success(`已回滚至历史版本 #${pendingRollback.id}`)
      setPendingRollback(null)
      onOpenChange(false)
      onRolledBack()
    } catch {
      // Request interceptor surfaces API error toast
    } finally {
      setRollingBack(false)
    }
  }

  return (
    <>
      <Drawer
        open={open}
        onOpenChange={handleOpenChange}
        side="right"
        behavior="panel"
        title="历史版本与回滚"
        description={
          targetKey ? `${namespace.name} / ${targetKey.group} / ${targetKey.data_id}` : undefined
        }
        classes={{ content: styles.drawer }}
      >
        {loading ? (
          <div className={styles.state}>
            <Spinner /> 正在加载变更历史…
          </div>
        ) : error ? (
          <div className={styles.state}>
            <AlertCircle aria-hidden="true" />
            <span>{error}</span>
          </div>
        ) : items.length === 0 ? (
          <Empty
            icon={<Clock />}
            title="暂无历史版本"
            description="该配置尚未产生可追踪的修订记录。"
          />
        ) : (
          <div className={styles.layout}>
            <aside className={styles.timeline} aria-label="修订记录列表">
              <div className={styles.timelineList}>
                {items.map((item, idx) => {
                  const isActive = selected?.id === item.id
                  const isLatest = page === 1 && idx === 0
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={styles.revisionBtn}
                      data-active={isActive}
                      onClick={() => setSelected(item)}
                    >
                      <div className={styles.revisionHead}>
                        <code>#{item.id}</code>
                        {isLatest ? <Tag type="success">最新记录</Tag> : null}
                      </div>
                      <time>{formatTimestamp(item.modified_time)}</time>
                      {item.op_user ? <small>操作者：{item.op_user}</small> : null}
                    </button>
                  )
                })}
              </div>

              {total > 15 ? (
                <div className={styles.pager}>
                  <Pagination
                    size="sm"
                    page={page}
                    total={total}
                    limit={{ value: 15 }}
                    onChange={nextPage => setPage(nextPage)}
                  />
                </div>
              ) : null}
            </aside>

            <section className={styles.inspector} aria-label="历史版本详情">
              {selected ? (
                <>
                  <div className={styles.inspectorHead}>
                    <div className={styles.inspectorTitle}>
                      <strong>版本 #{selected.id}</strong>
                      <span>{formatTimestamp(selected.modified_time)}</span>
                    </div>
                    <div className={styles.inspectorActions}>
                      <Button
                        size="xs"
                        variant={viewMode === 'diff' ? 'default' : 'outline'}
                        onClick={() => setViewMode('diff')}
                      >
                        <Diff aria-hidden="true" /> 与线上对比
                      </Button>
                      <Button
                        size="xs"
                        variant={viewMode === 'raw' ? 'default' : 'outline'}
                        onClick={() => setViewMode('raw')}
                      >
                        <FileText aria-hidden="true" /> 完整内容
                      </Button>
                      <Button
                        size="xs"
                        variant="outline"
                        disabled={selected.content === currentContent}
                        onClick={() => setPendingRollback(selected)}
                      >
                        <RotateCcw aria-hidden="true" /> 回滚到此版本
                      </Button>
                    </div>
                  </div>

                  {viewMode === 'diff' ? (
                    <DiffViewer
                      before={currentContent}
                      after={selected.content}
                      beforeLabel="当前线上版本"
                      afterLabel={`历史版本 #${selected.id}`}
                      emptyMessage="该历史版本与当前线上内容一致。"
                      maxHeight="520px"
                    />
                  ) : (
                    <pre className={styles.rawContent}>{selected.content || '（空配置）'}</pre>
                  )}
                </>
              ) : null}
            </section>
          </div>
        )}
      </Drawer>

      <Dialog
        open={pendingRollback !== null}
        onOpenChange={nextOpen => {
          if (!nextOpen && !rollingBack) setPendingRollback(null)
        }}
        title="确认回滚配置"
        description={`将 ${targetKey?.group ?? ''} / ${targetKey?.data_id ?? ''} 回滚至历史版本 #${pendingRollback?.id ?? ''}，并作为新版本立即发布。`}
        classes={{ content: styles.confirmDialog }}
        cancel={{ label: '取消' }}
        confirm={{
          label: rollingBack ? '回滚中…' : '确认回滚',
          onClick: () => void confirmRollback(),
        }}
      >
        {pendingRollback ? (
          <DiffViewer
            before={currentContent}
            after={pendingRollback.content}
            beforeLabel="当前线上"
            afterLabel={`回滚目标 #${pendingRollback.id}`}
            maxHeight="320px"
          />
        ) : null}
      </Dialog>
    </>
  )
}
