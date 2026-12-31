import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useDebounce, useRequest } from 'ahooks'
import { AppWindow, MoreHorizontal, Plus, RefreshCw, Search, Trash2 } from 'lucide-react'
import {
  Alert,
  Button,
  Dialog,
  DropdownMenu,
  Empty,
  Input,
  Select,
  Spinner,
  Table,
  toast,
} from '@heliannuuthus/ui'
import { eq, formatDateTime, formatDuration, prefix, resolveBrandLogoUrl } from '@atlas/shared'
import { BrandLogo } from '@atlas/ui/brand-logo'
import { CopyableId } from '@atlas/ui/copyable-id'
import { useAppNavigate, useBasePath, useDomainId } from '@/contexts/DomainContext'
import { applicationApi } from '@/services'
import type { Application } from '@/types'
import { CreateApplicationDialog } from './CreateApplicationDialog'
import styles from './index.module.scss'

export function List() {
  const navigate = useAppNavigate()
  const basePath = useBasePath()
  const domainId = useDomainId()
  const [keyword, setKeyword] = useState('')
  const [searchBy, setSearchBy] = useState<'id' | 'name'>('name')
  const [createOpen, setCreateOpen] = useState(false)
  const [pendingDelete, setPendingDelete] = useState<Application | null>(null)
  const [deleting, setDeleting] = useState(false)
  const debouncedKeyword = useDebounce(keyword.trim(), { wait: 300 })
  const queryKey = `${domainId}:${searchBy}:${debouncedKeyword}`
  const queryRef = useRef(queryKey)
  queryRef.current = queryKey
  const filter = debouncedKeyword
    ? searchBy === 'id'
      ? { app_id: eq(debouncedKeyword) }
      : { name: prefix(debouncedKeyword) }
    : undefined

  const { data, loading, error, refresh, mutate } = useRequest(
    () => applicationApi.getList(domainId!, filter, { size: 20 }),
    { ready: Boolean(domainId), refreshDeps: [domainId, debouncedKeyword, searchBy] }
  )
  const { run: loadMore, loading: loadingMore } = useRequest(
    async () => {
      if (!domainId || !data?.next || loading) return
      const currentQuery = queryKey
      const nextPage = await applicationApi.getList(domainId, filter, {
        token: data.next,
        size: 20,
      })
      if (queryRef.current !== currentQuery) return
      mutate({ items: [...data.items, ...nextPage.items], next: nextPage.next })
    },
    { manual: true, onError: () => toast.error('加载更多应用失败') }
  )
  const applications = data?.items ?? []
  const columns: Table.Column<Application>[] = [
    {
      key: 'application',
      header: '应用',
      width: 380,
      render: (_, app) => {
        const logo = resolveBrandLogoUrl(app.logo_url, app.app_id)
        return (
          <div className={styles.applicationCell}>
            <span className={styles.applicationLogo}>
              <BrandLogo
                brandId={app.app_id}
                src={logo}
                fallback={<AppWindow aria-hidden="true" />}
              />
            </span>
            <span className={styles.applicationCopy}>
              <span className={styles.applicationTitleRow}>
                <Link to={`${basePath}/applications/${encodeURIComponent(app.app_id)}`}>
                  {app.name || app.app_id}
                </Link>
                <CopyableId value={app.app_id} label="应用 ID" />
              </span>
              <span title={app.description}>{app.description || '暂无描述'}</span>
            </span>
          </div>
        )
      },
    },
    {
      key: 'redirects',
      header: '回调地址',
      width: 230,
      render: (_, app) => {
        const uris = app.allowed_redirect_uris ?? []
        return uris.length ? (
          <div className={styles.callbackCell}>
            <span title={uris[0]}>{uris[0]}</span>
            <small>{uris.length} 个地址</small>
          </div>
        ) : (
          <span className={styles.muted}>未配置</span>
        )
      },
    },
    {
      key: 'expiry',
      header: '身份令牌有效期',
      width: 140,
      render: (_, app) => (
        <span className={styles.value}>{formatDuration(app.id_token_expires_in)}</span>
      ),
    },
    {
      key: 'updated',
      header: '最近更新',
      width: 140,
      render: (_, app) => (
        <time className={styles.muted} dateTime={app.updated_at} title={app.updated_at}>
          {formatDateTime(app.updated_at)}
        </time>
      ),
    },
    {
      key: 'actions',
      header: '操作',
      width: 64,
      align: 'end',
      render: (_, app) => (
        <DropdownMenu
          align="end"
          trigger={
            <Button variant="ghost" size="icon" aria-label={`${app.name || app.app_id} 的操作`}>
              <MoreHorizontal aria-hidden="true" />
            </Button>
          }
          items={[
            {
              label: '查看与配置',
              icon: <AppWindow />,
              onSelect: () => navigate(`/applications/${encodeURIComponent(app.app_id)}`),
            },
            { type: 'separator' },
            {
              label: '删除应用',
              icon: <Trash2 />,
              destructive: true,
              onSelect: () => setPendingDelete(app),
            },
          ]}
        />
      ),
    },
  ]

  const deleteApplication = async () => {
    if (!pendingDelete || deleting) return
    setDeleting(true)
    try {
      await applicationApi.delete(domainId!, pendingDelete.app_id)
      toast.success('应用已删除')
      setPendingDelete(null)
      refresh()
    } catch {
      toast.error('删除失败，请重试')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <section className={styles.container} aria-labelledby="applications-title">
      <header className={styles.pageHeader}>
        <div>
          <h1 id="applications-title">应用</h1>
          <p>管理客户端的登录策略、回调地址与服务授权。</p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus aria-hidden="true" />
          创建应用
        </Button>
      </header>

      <div className={styles.panel}>
        <div className={styles.toolbar}>
          <div className={styles.searchGroup} role="search">
            <label className={styles.srOnly} htmlFor="application-search">
              搜索应用
            </label>
            <Select<'id' | 'name'>
              value={searchBy}
              onChange={value => value && setSearchBy(value)}
              options={[
                { label: '名称', value: 'name' },
                { label: '标识', value: 'id' },
              ]}
              classes={{ trigger: styles.searchType }}
            />
            <Input
              id="application-search"
              autoComplete="off"
              prefix={<Search aria-hidden="true" />}
              placeholder={searchBy === 'id' ? '搜索客户端标识' : '搜索应用名称'}
              value={keyword}
              onChange={event => setKeyword(event.target.value)}
            />
          </div>
          <div className={styles.toolbarEnd}>
            <span aria-live="polite">
              {loading ? '正在更新…' : `已加载 ${applications.length} 个应用`}
            </span>
            <Button
              variant="ghost"
              size="icon"
              aria-label="刷新应用列表"
              disabled={loading}
              onClick={refresh}
            >
              <RefreshCw aria-hidden="true" />
            </Button>
          </div>
        </div>

        {error ? (
          <div className={styles.state}>
            <Alert
              variant="error"
              title="应用列表加载失败"
              description="无法连接应用管理接口，请稍后重试。"
              action={
                <Button variant="outline" onClick={refresh}>
                  重试
                </Button>
              }
            />
          </div>
        ) : !loading && applications.length === 0 ? (
          <Empty
            className={styles.emptyState}
            icon={<AppWindow />}
            title={debouncedKeyword ? '没有匹配的应用' : '创建你的第一个应用'}
            description={
              debouncedKeyword
                ? '尝试其他关键词，或清除当前搜索条件。'
                : '配置一个客户端，接入登录与访问控制。'
            }
            actions={
              debouncedKeyword ? (
                <Button variant="outline" onClick={() => setKeyword('')}>
                  清除搜索
                </Button>
              ) : (
                <Button onClick={() => setCreateOpen(true)}>
                  <Plus />
                  创建应用
                </Button>
              )
            }
          />
        ) : (
          <Table<Application>
            aria-label="应用列表"
            data={applications}
            columns={columns}
            rowKey="app_id"
            loading={loading}
            pagination={false}
            sorting={false}
            classes={{
              container: styles.tableContainer,
              table: styles.table,
              header: styles.tableHeader,
              body: styles.tableBody,
            }}
          />
        )}
        <footer className={styles.listFooter}>
          <span>
            {data?.next ? '还有更多应用' : '已显示当前结果'}
            {debouncedKeyword ? ` · 匹配“${debouncedKeyword}”` : ''}
          </span>
          {data?.next ? (
            <Button
              variant="outline"
              size="sm"
              disabled={loadingMore || loading}
              onClick={loadMore}
            >
              {loadingMore ? <Spinner size="sm" /> : null}加载更多
            </Button>
          ) : null}
        </footer>
      </div>

      {domainId ? (
        <CreateApplicationDialog
          open={createOpen}
          domainId={domainId}
          onOpenChange={setCreateOpen}
          onCreated={created => {
            refresh()
            navigate(`/applications/${encodeURIComponent(created.app_id)}`)
          }}
        />
      ) : null}

      <Dialog
        open={pendingDelete !== null}
        onOpenChange={open => !open && !deleting && setPendingDelete(null)}
        closable={!deleting}
        title="删除应用"
        description={`确定删除“${pendingDelete?.name || pendingDelete?.app_id || ''}”？此操作无法撤销。`}
        footer={
          <>
            <Button variant="outline" disabled={deleting} onClick={() => setPendingDelete(null)}>
              取消
            </Button>
            <Button
              variant="destructive"
              disabled={deleting}
              onClick={() => void deleteApplication()}
            >
              {deleting ? <Spinner size="sm" /> : null}删除应用
            </Button>
          </>
        }
      />
    </section>
  )
}
