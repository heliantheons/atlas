import { useEffect, useMemo, useState } from 'react'
import { Button, Dialog, Drawer, Input, Select, Spinner, Tag, toast } from '@heliannuuthus/ui'
import { AlertCircle, CheckCircle2, Diff, FileCode2, Save } from 'lucide-react'
import { CopyableId } from '@atlas/ui/copyable-id'
import {
  chaosConfigCenterApi,
  type ConfigDetail,
  type ConfigFormat,
  type ConfigKeyParams,
  type ConfigNamespace,
} from '@/services'
import { computeLineDiff, validateConfigSyntax } from './diff'
import { DiffViewer } from './DiffViewer'
import styles from './ConfigEditorDrawer.module.scss'

const formatOptions: readonly { value: ConfigFormat; label: string }[] = [
  { value: 'yaml', label: 'YAML' },
  { value: 'toml', label: 'TOML' },
  { value: 'json', label: 'JSON' },
  { value: 'properties', label: 'Properties' },
  { value: 'xml', label: 'XML' },
  { value: 'html', label: 'HTML' },
  { value: 'text', label: 'Plain Text' },
]

const KEY_PATTERN = /^[a-zA-Z0-9._:/-]{1,128}$/

interface ConfigEditorDrawerProps {
  open: boolean
  mode: 'create' | 'edit'
  namespace: ConfigNamespace
  targetKey: ConfigKeyParams | null
  onOpenChange: (open: boolean) => void
  onSaved: (saved: ConfigDetail) => void
}

function formatByteLength(text: string): string {
  const bytes = new TextEncoder().encode(text).length
  if (bytes < 1024) return `${bytes} B`
  return `${(bytes / 1024).toFixed(1)} KiB`
}

export function ConfigEditorDrawer({
  open,
  mode,
  namespace,
  targetKey,
  onOpenChange,
  onSaved,
}: ConfigEditorDrawerProps) {
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [group, setGroup] = useState('DEFAULT_GROUP')
  const [dataId, setDataId] = useState('')
  const [format, setFormat] = useState<ConfigFormat>('yaml')
  const [desc, setDesc] = useState('')
  const [content, setContent] = useState('')
  const [original, setOriginal] = useState<ConfigDetail | null>(null)
  const [previewDiff, setPreviewDiff] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (!open) return
    setErrors({})
    setPreviewDiff(false)
    setConfirmOpen(false)
    setLoadError(null)

    if (mode === 'create' || !targetKey) {
      setOriginal(null)
      setGroup('DEFAULT_GROUP')
      setDataId('')
      setFormat('yaml')
      setDesc('')
      setContent('')
      setLoading(false)
      return
    }

    let cancelled = false
    setLoading(true)
    void chaosConfigCenterApi
      .getConfig(targetKey)
      .then(detail => {
        if (cancelled) return
        setOriginal(detail)
        setGroup(detail.group)
        setDataId(detail.data_id)
        const normalizedType = (detail.type || 'text').toLowerCase() as ConfigFormat
        setFormat(
          formatOptions.some(item => item.value === normalizedType) ? normalizedType : 'text'
        )
        setDesc(detail.desc ?? '')
        setContent(detail.content ?? '')
      })
      .catch(reason => {
        if (cancelled) return
        setLoadError(reason instanceof Error ? reason.message : '读取配置详情失败')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [mode, open, targetKey])

  const syntaxCheck = useMemo(() => validateConfigSyntax(content, format), [content, format])

  const diffSummary = useMemo(
    () => computeLineDiff(original?.content ?? '', content),
    [content, original]
  )

  const lineCount = useMemo(() => (content === '' ? 0 : content.split('\n').length), [content])

  const hasAnyMutation = useMemo(() => {
    if (mode === 'create') return true
    if (!original) return false
    return (
      content !== original.content ||
      format !== (original.type || 'text').toLowerCase() ||
      desc.trim() !== (original.desc ?? '').trim()
    )
  }, [content, desc, format, mode, original])

  const validateBeforePublish = () => {
    const next: Record<string, string> = {}
    const trimmedGroup = group.trim() || 'DEFAULT_GROUP'
    const trimmedDataId = dataId.trim()
    if (!KEY_PATTERN.test(trimmedGroup)) {
      next.group = 'Group 仅支持字母、数字及 . _ : / -（最长 128 位）。'
    }
    if (!KEY_PATTERN.test(trimmedDataId)) {
      next.dataId = 'Data ID 不能为空，且仅支持字母、数字及 . _ : / -（最长 128 位）。'
    }
    if (desc.trim().length > 512) {
      next.desc = '配置说明不超过 512 个字符。'
    }
    if (format === 'json' && !syntaxCheck.valid) {
      next.content = syntaxCheck.message
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleRequestPublish = () => {
    if (!validateBeforePublish()) return
    setConfirmOpen(true)
  }

  const handleConfirmPublish = async () => {
    setSaving(true)
    try {
      const saved = await chaosConfigCenterApi.upsertConfig({
        namespace_id: namespace.id,
        group: group.trim() || 'DEFAULT_GROUP',
        data_id: dataId.trim(),
        content,
        type: format,
        desc: desc.trim(),
      })
      toast.success(mode === 'create' ? '配置已创建并发布' : '配置变更已发布')
      setConfirmOpen(false)
      onOpenChange(false)
      onSaved(saved)
    } catch {
      // Request interceptor surfaces API error toast
    } finally {
      setSaving(false)
    }
  }

  const drawerFooter = (
    <div className={styles.footer}>
      <div className={styles.footerHint}>
        {mode === 'edit' && original ? (
          <span>
            变更：
            <strong className={styles.addCount}>+{diffSummary.added}</strong> /{' '}
            <strong className={styles.removeCount}>−{diffSummary.removed}</strong> 行
          </span>
        ) : (
          <span>发布前将展示完整内容核对</span>
        )}
      </div>
      <div className={styles.footerActions}>
        <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
          取消
        </Button>
        <Button
          onClick={handleRequestPublish}
          disabled={loading || Boolean(loadError) || saving || !hasAnyMutation}
        >
          <Save aria-hidden="true" />
          {mode === 'create' ? '核对并发布' : '对比并发布'}
        </Button>
      </div>
    </div>
  )

  return (
    <>
      <Drawer
        open={open}
        onOpenChange={onOpenChange}
        side="right"
        behavior="panel"
        title={mode === 'create' ? '新建配置' : '编辑配置'}
        description={`命名空间：${namespace.name}${namespace.id ? ` (${namespace.id})` : ' (默认)'}`}
        classes={{ content: styles.drawer }}
        footer={drawerFooter}
      >
        {loading ? (
          <div className={styles.state}>
            <Spinner /> 正在读取线上配置…
          </div>
        ) : loadError ? (
          <div className={styles.state}>
            <AlertCircle aria-hidden="true" />
            <span>{loadError}</span>
          </div>
        ) : (
          <div className={styles.body}>
            <section className={styles.metaGrid} aria-label="配置坐标与元信息">
              {mode === 'create' ? (
                <>
                  <label>
                    <span>Data ID</span>
                    <Input
                      value={dataId}
                      onChange={event => {
                        setDataId(event.target.value)
                        setErrors(current => ({ ...current, dataId: '' }))
                      }}
                      placeholder="例如：aegis-runtime.toml"
                      maxLength={128}
                      spellCheck={false}
                      aria-invalid={Boolean(errors.dataId)}
                    />
                    {errors.dataId ? (
                      <small className={styles.fieldError}>{errors.dataId}</small>
                    ) : null}
                  </label>
                  <label>
                    <span>Group</span>
                    <Input
                      value={group}
                      onChange={event => {
                        setGroup(event.target.value)
                        setErrors(current => ({ ...current, group: '' }))
                      }}
                      placeholder="DEFAULT_GROUP"
                      maxLength={128}
                      spellCheck={false}
                      aria-invalid={Boolean(errors.group)}
                    />
                    {errors.group ? (
                      <small className={styles.fieldError}>{errors.group}</small>
                    ) : null}
                  </label>
                </>
              ) : (
                <div className={styles.identityStrip}>
                  <div className={styles.identityCell}>
                    <span>Data ID</span>
                    <CopyableId value={dataId} label="Data ID" />
                  </div>
                  <div className={styles.identityCell}>
                    <span>Group</span>
                    <CopyableId value={group} label="Group" />
                  </div>
                  {original?.md5 ? (
                    <div className={styles.identityCell}>
                      <span>线上 MD5</span>
                      <code className={styles.md5Code}>{original.md5.slice(0, 12)}</code>
                    </div>
                  ) : null}
                </div>
              )}

              <div className={styles.formatAndDesc}>
                <label className={styles.formatField}>
                  <span>配置格式</span>
                  <Select
                    value={format}
                    onChange={next => {
                      if (next) setFormat(next as ConfigFormat)
                    }}
                    options={formatOptions}
                    aria-label="选择配置格式"
                  />
                </label>
                <label className={styles.descField}>
                  <span>用途说明</span>
                  <Input
                    value={desc}
                    onChange={event => setDesc(event.target.value)}
                    placeholder="简述消费方或生效范围（可选）"
                    maxLength={512}
                  />
                </label>
              </div>
            </section>

            <section className={styles.editorSection} aria-label="配置正文">
              <div className={styles.editorBar}>
                <div className={styles.editorTitle}>
                  <FileCode2 aria-hidden="true" />
                  <span>配置内容</span>
                  <span className={styles.metrics}>
                    {lineCount} 行 · {formatByteLength(content)}
                  </span>
                </div>
                <div className={styles.editorTools}>
                  <span className={styles.syntaxBadge} data-severity={syntaxCheck.severity}>
                    {syntaxCheck.severity === 'ok' ? (
                      <CheckCircle2 aria-hidden="true" />
                    ) : (
                      <AlertCircle aria-hidden="true" />
                    )}
                    {syntaxCheck.message}
                  </span>
                  {mode === 'edit' ? (
                    <Button
                      size="xs"
                      variant={previewDiff ? 'default' : 'outline'}
                      onClick={() => setPreviewDiff(current => !current)}
                    >
                      <Diff aria-hidden="true" />
                      {previewDiff ? '返回编辑' : '查看差异'}
                    </Button>
                  ) : null}
                </div>
              </div>

              {previewDiff && mode === 'edit' ? (
                <DiffViewer
                  before={original?.content ?? ''}
                  after={content}
                  beforeLabel="线上版本"
                  afterLabel="当前草稿"
                  maxHeight="460px"
                />
              ) : (
                <Input.TextArea
                  className={styles.codeArea}
                  value={content}
                  onChange={event => {
                    setContent(event.target.value)
                    setErrors(current => ({ ...current, content: '' }))
                  }}
                  rows={20}
                  spellCheck={false}
                  placeholder={
                    format === 'json'
                      ? '{\n  "feature": true\n}'
                      : format === 'toml'
                        ? '[server]\ntimeout = 10\n'
                        : 'key: value\n'
                  }
                  aria-label="配置正文内容"
                  aria-invalid={Boolean(errors.content)}
                />
              )}
              {errors.content ? (
                <small className={styles.fieldError}>{errors.content}</small>
              ) : null}
            </section>
          </div>
        )}
      </Drawer>

      <Dialog
        open={confirmOpen}
        onOpenChange={nextOpen => {
          if (!nextOpen && !saving) setConfirmOpen(false)
        }}
        title={mode === 'create' ? '确认发布新配置' : '发布前变更核对'}
        description="发布后配置将立即写入 r-nacos 并推送至订阅该坐标的集群服务。"
        classes={{ content: styles.confirmDialog }}
        cancel={{ label: '返回修改' }}
        confirm={{
          label: saving ? '发布中…' : '确认发布',
          onClick: () => void handleConfirmPublish(),
        }}
      >
        <div className={styles.confirmBody}>
          <div className={styles.confirmMeta}>
            <div>
              <span>命名空间</span>
              <strong>{namespace.name}</strong>
            </div>
            <div>
              <span>Group</span>
              <code>{group.trim() || 'DEFAULT_GROUP'}</code>
            </div>
            <div>
              <span>Data ID</span>
              <code>{dataId.trim()}</code>
            </div>
            <div>
              <span>格式</span>
              <Tag type="info">{format.toUpperCase()}</Tag>
            </div>
          </div>

          <DiffViewer
            before={mode === 'edit' ? (original?.content ?? '') : ''}
            after={content}
            beforeLabel={mode === 'edit' ? '线上版本' : '新建配置（空）'}
            afterLabel="即将发布"
            emptyMessage={
              mode === 'edit'
                ? '正文内容未变化，本次将仅更新配置格式或说明元数据。'
                : '将发布空白配置。'
            }
            maxHeight="340px"
          />
        </div>
      </Dialog>
    </>
  )
}
