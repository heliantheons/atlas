import { useNavigate } from 'react-router-dom'
import { useRequest } from 'ahooks'
import { Alert, Button, Empty, Spinner, Tag } from '@heliannuuthus/ui'
import {
  ArrowRight,
  FileCode2,
  Plus,
  ScrollText,
  SlidersHorizontal,
  UploadCloud,
} from 'lucide-react'
import { CopyableId } from '@atlas/ui/copyable-id'
import { chaosTemplateApi } from '@/services'
import styles from './index.module.scss'

const formatRelative = (value: string) => {
  const elapsed = Date.now() - new Date(value).getTime()
  const minutes = Math.max(1, Math.round(elapsed / 60_000))
  if (minutes < 60) return `${minutes} 分钟前`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} 小时前`
  return `${Math.round(hours / 24)} 天前`
}

export function Dashboard() {
  const navigate = useNavigate()
  const { data, loading, error, refresh } = useRequest(() => chaosTemplateApi.getList())
  const templates = data ?? []
  const enabled = templates.filter(template => template.is_enabled).length
  const disabled = templates.length - enabled
  const builtIn = templates.filter(template => template.is_builtin).length
  const recent = [...templates]
    .sort((left, right) => Date.parse(right.updated_at) - Date.parse(left.updated_at))
    .slice(0, 5)

  const metrics = [
    { label: '模板总数', value: templates.length, note: '已登记的邮件模板', path: '/templates' },
    { label: '允许投递', value: enabled, note: '当前启用状态', path: '/templates' },
    { label: '已停用', value: disabled, note: '暂不参与投递', path: '/templates' },
    { label: '系统内置', value: builtIn, note: '只读内置模板', path: '/templates' },
  ]

  return (
    <section className={styles.page} aria-labelledby="chaos-overview-title">
      <header className={styles.header}>
        <div>
          <h1 id="chaos-overview-title">运行概览</h1>
          <p>
            管理运行时配置中心、可复用的 Go 邮件模板、签发直传对象，并按 Trace ID 检索运行日志。
          </p>
        </div>
        <div className={styles.headerActions}>
          <Button variant="outline" onClick={() => navigate('/configs')}>
            <SlidersHorizontal aria-hidden="true" /> 配置中心
          </Button>
          <Button variant="outline" onClick={() => navigate('/logs')}>
            <ScrollText aria-hidden="true" /> 检索日志
          </Button>
          <Button onClick={() => navigate('/templates/create')}>
            <Plus aria-hidden="true" /> 创建模板
          </Button>
        </div>
      </header>

      {error ? (
        <Alert
          variant="error"
          title="Chaos 管理接口暂不可用"
          description="无法读取模板资产，请确认服务连接后重试。"
          action={
            <Button variant="outline" onClick={refresh}>
              重新加载
            </Button>
          }
        />
      ) : null}

      <div className={styles.metrics} aria-label="模板统计">
        {metrics.map(metric => (
          <button
            key={metric.label}
            type="button"
            className={styles.metric}
            onClick={() => navigate(metric.path)}
          >
            <span>{metric.label}</span>
            <strong>{loading || error ? '—' : metric.value}</strong>
            <small>{metric.note}</small>
            <ArrowRight aria-hidden="true" />
          </button>
        ))}
      </div>

      <div className={styles.workbench}>
        <section className={styles.panel} aria-labelledby="recent-templates-title">
          <div className={styles.panelHeader}>
            <h2 id="recent-templates-title">最近更新的模板</h2>
            <Button variant="ghost" size="sm" onClick={() => navigate('/templates')}>
              全部模板 <ArrowRight aria-hidden="true" />
            </Button>
          </div>
          {loading ? (
            <div className={styles.state}>
              <Spinner /> 正在读取内容资产…
            </div>
          ) : error ? (
            <div className={styles.state}>无法读取模板，请重试。</div>
          ) : recent.length === 0 ? (
            <div className={styles.emptyWrap}>
              <Empty
                title="还没有模板"
                description="创建一份模板后，它会显示在这里。"
                actions={<Button onClick={() => navigate('/templates/create')}>创建模板</Button>}
              />
            </div>
          ) : (
            <div className={styles.assetList}>
              {recent.map(template => (
                <article key={template.template_id} className={styles.assetRow}>
                  <span className={styles.assetIcon}>
                    <FileCode2 aria-hidden="true" />
                  </span>
                  <div className={styles.assetIdentity}>
                    <button
                      type="button"
                      className={styles.assetTitle}
                      onClick={() => navigate(`/templates/${template.template_id}`)}
                    >
                      {template.name}
                    </button>
                    <CopyableId value={template.template_id} label="模板 ID" />
                  </div>
                  <span className={styles.assetSubject}>{template.subject}</span>
                  <Tag type={template.is_enabled ? 'success' : 'default'}>
                    {template.is_enabled ? '启用' : '停用'}
                  </Tag>
                  <time dateTime={template.updated_at}>{formatRelative(template.updated_at)}</time>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`打开 ${template.name}`}
                    onClick={() => navigate(`/templates/${template.template_id}`)}
                  >
                    <ArrowRight className={styles.assetArrow} aria-hidden="true" />
                  </Button>
                </article>
              ))}
            </div>
          )}
        </section>

        <aside className={styles.panel} aria-labelledby="quick-commands-title">
          <div className={styles.panelHeader}>
            <h2 id="quick-commands-title">快捷操作</h2>
          </div>
          <div className={styles.commandList}>
            <button type="button" onClick={() => navigate('/templates/create')}>
              <span className={styles.commandIcon}>
                <FileCode2 aria-hidden="true" />
              </span>
              <span className={styles.commandCopy}>
                <strong>创建邮件模板</strong>
                <small>编写可复用的 Go template 内容与渲染预览</small>
              </span>
              <ArrowRight aria-hidden="true" />
            </button>
            <button type="button" onClick={() => navigate('/files')}>
              <span className={styles.commandIcon}>
                <UploadCloud aria-hidden="true" />
              </span>
              <span className={styles.commandCopy}>
                <strong>上传对象</strong>
                <small>签发预签名地址后直传对象存储</small>
              </span>
              <ArrowRight aria-hidden="true" />
            </button>
            <button type="button" onClick={() => navigate('/configs')}>
              <span className={styles.commandIcon}>
                <SlidersHorizontal aria-hidden="true" />
              </span>
              <span className={styles.commandCopy}>
                <strong>管理配置中心</strong>
                <small>维护命名空间、发布配置变更 Diff 与历史版本回滚</small>
              </span>
              <ArrowRight aria-hidden="true" />
            </button>
            <button type="button" onClick={() => navigate('/logs')}>
              <span className={styles.commandIcon}>
                <ScrollText aria-hidden="true" />
              </span>
              <span className={styles.commandCopy}>
                <strong>检索运行日志</strong>
                <small>按服务、级别或 Trace ID 追踪历史与实时日志流</small>
              </span>
              <ArrowRight aria-hidden="true" />
            </button>
          </div>
        </aside>
      </div>
    </section>
  )
}
