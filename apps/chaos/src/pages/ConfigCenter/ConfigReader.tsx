import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Button, Empty, Input, Spinner, toast } from '@heliannuuthus/ui'
import {
  AlertCircle,
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  FileCode2,
  History,
  Pencil,
  RefreshCw,
  Search,
  Trash2,
  WrapText,
} from 'lucide-react'
import { CopyableId } from '@atlas/ui/copyable-id'
import {
  chaosConfigCenterApi,
  type ConfigDetail,
  type ConfigKeyParams,
  type ConfigNamespace,
} from '@/services'
import { formatLabel, inferConfigFormat, tokenizeConfigLine, type SyntaxTokenKind } from './syntax'
import styles from './ConfigReader.module.scss'

interface ConfigReaderProps {
  namespace: ConfigNamespace
  selectedKey: ConfigKeyParams | null
  reloadToken: number
  onBack?: () => void
  onEdit: (key: ConfigKeyParams) => void
  onHistory: (key: ConfigKeyParams) => void
  onDelete: (detail: ConfigDetail) => void
}

const tokenClassMap: Record<SyntaxTokenKind, string | undefined> = {
  plain: undefined,
  comment: styles.tokComment,
  section: styles.tokSection,
  key: styles.tokKey,
  string: styles.tokString,
  number: styles.tokNumber,
  boolean: styles.tokBoolean,
  punctuation: styles.tokPunctuation,
}

function formatByteLength(text: string): string {
  const bytes = new TextEncoder().encode(text).length
  if (bytes < 1024) return `${bytes} B`
  return `${(bytes / 1024).toFixed(1)} KiB`
}

function renderHighlightedText(text: string, needle: string): ReactNode {
  if (!needle) return text
  const lowerText = text.toLowerCase()
  const lowerNeedle = needle.toLowerCase()
  const nodes: ReactNode[] = []
  let cursor = 0
  let matchIdx = lowerText.indexOf(lowerNeedle, cursor)
  let partKey = 0

  while (matchIdx !== -1) {
    if (matchIdx > cursor) {
      nodes.push(text.slice(cursor, matchIdx))
    }
    nodes.push(
      <mark key={partKey++} className={styles.matchMark}>
        {text.slice(matchIdx, matchIdx + needle.length)}
      </mark>
    )
    cursor = matchIdx + needle.length
    matchIdx = lowerText.indexOf(lowerNeedle, cursor)
  }

  if (cursor < text.length) {
    nodes.push(text.slice(cursor))
  }
  return nodes.length > 0 ? nodes : text
}

export function ConfigReader({
  namespace,
  selectedKey,
  reloadToken,
  onBack,
  onEdit,
  onHistory,
  onDelete,
}: ConfigReaderProps) {
  const [detail, setDetail] = useState<ConfigDetail | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [localReload, setLocalReload] = useState(0)
  const [copied, setCopied] = useState(false)
  const [wrapLines, setWrapLines] = useState(false)
  const [findQuery, setFindQuery] = useState('')
  const [activeMatchIdx, setActiveMatchIdx] = useState(0)

  const lineRefs = useRef<Map<number, HTMLDivElement>>(new Map())

  useEffect(() => {
    if (!selectedKey) {
      setDetail(null)
      setError(null)
      setLoading(false)
      return
    }

    let cancelled = false
    setLoading(true)
    setError(null)
    setFindQuery('')
    setActiveMatchIdx(0)

    void chaosConfigCenterApi
      .getConfig(selectedKey)
      .then(res => {
        if (cancelled) return
        setDetail(res)
      })
      .catch(reason => {
        if (cancelled) return
        setDetail(null)
        setError(reason instanceof Error ? reason.message : '读取配置详情失败')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [selectedKey, reloadToken, localReload])

  const format = useMemo(
    () => (detail ? inferConfigFormat(detail.data_id, detail.type) : 'text'),
    [detail]
  )

  const lines = useMemo(() => {
    if (!detail || detail.content === '') return []
    return detail.content.replace(/\r\n/g, '\n').split('\n')
  }, [detail])

  const tokenizedLines = useMemo(
    () => lines.map(line => tokenizeConfigLine(line, format)),
    [format, lines]
  )

  const trimmedQuery = findQuery.trim()
  const matchedLineNumbers = useMemo(() => {
    if (!trimmedQuery) return []
    const needle = trimmedQuery.toLowerCase()
    const hits: number[] = []
    for (let i = 0; i < lines.length; i++) {
      if ((lines[i] ?? '').toLowerCase().includes(needle)) {
        hits.push(i)
      }
    }
    return hits
  }, [lines, trimmedQuery])

  const safeMatchIdx =
    matchedLineNumbers.length > 0 ? activeMatchIdx % matchedLineNumbers.length : 0
  const activeLineIndex =
    matchedLineNumbers.length > 0 ? (matchedLineNumbers[safeMatchIdx] ?? -1) : -1

  useEffect(() => {
    if (activeLineIndex < 0) return
    const node = lineRefs.current.get(activeLineIndex)
    if (node) {
      node.scrollIntoView({ block: 'center', behavior: 'smooth' })
    }
  }, [activeLineIndex])

  const handleCopyContent = async () => {
    if (!detail) return
    try {
      await navigator.clipboard.writeText(detail.content)
      setCopied(true)
      toast.success('配置内容已复制到剪贴板')
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      toast.error('无法写入剪贴板，请手动复制')
    }
  }

  const stepMatch = (delta: number) => {
    if (matchedLineNumbers.length === 0) return
    setActiveMatchIdx(
      current => (current + delta + matchedLineNumbers.length) % matchedLineNumbers.length
    )
  }

  if (!selectedKey) {
    return (
      <section className={styles.reader} aria-label="配置阅读面板">
        <div className={styles.state}>
          <Empty
            icon={<FileCode2 />}
            title="选择一份配置开始阅读"
            description="在左侧点击任意 Data ID，即可带语法高亮与行号查看实时配置正文、检索字段或对比历史版本。"
          />
        </div>
      </section>
    )
  }

  return (
    <section className={styles.reader} aria-label="配置阅读面板" aria-busy={loading}>
      <header className={styles.header}>
        <div className={styles.identity}>
          <div className={styles.breadcrumb}>
            {onBack ? (
              <Button
                className={styles.backButton}
                size="xs"
                variant="ghost"
                onClick={onBack}
                aria-label="返回配置列表"
              >
                <ArrowLeft aria-hidden="true" /> 返回列表
              </Button>
            ) : null}
            <span>{namespace.name}</span>
            <span className={styles.sep} aria-hidden="true">
              /
            </span>
            <span>{selectedKey.group}</span>
          </div>

          <div className={styles.titleRow}>
            <h2 title={selectedKey.data_id}>{selectedKey.data_id}</h2>
            <span className={styles.formatBadge}>{formatLabel(format)}</span>
            <CopyableId value={selectedKey.data_id} label="Data ID" />
          </div>

          {detail?.desc ? <p className={styles.desc}>{detail.desc}</p> : null}
        </div>

        <div className={styles.actions}>
          <Button
            size="sm"
            variant="outline"
            disabled={!detail || loading}
            onClick={() => void handleCopyContent()}
          >
            {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
            {copied ? '已复制' : '复制全文'}
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={!detail || loading}
            onClick={() => onHistory(selectedKey)}
          >
            <History aria-hidden="true" /> 历史
          </Button>
          <Button size="sm" disabled={!detail || loading} onClick={() => onEdit(selectedKey)}>
            <Pencil aria-hidden="true" /> 编辑
          </Button>
          <Button
            size="icon-sm"
            variant="ghost"
            disabled={!detail || loading}
            aria-label={`删除 ${selectedKey.data_id}`}
            onClick={() => {
              if (detail) onDelete(detail)
            }}
          >
            <Trash2 aria-hidden="true" />
          </Button>
        </div>
      </header>

      {loading ? (
        <div className={styles.state}>
          <Spinner /> 正在读取线上配置正文…
        </div>
      ) : error ? (
        <div className={styles.state}>
          <AlertCircle aria-hidden="true" />
          <p>{error}</p>
          <Button variant="outline" onClick={() => setLocalReload(n => n + 1)}>
            重新加载
          </Button>
        </div>
      ) : detail ? (
        <>
          <div className={styles.utilityBar}>
            <div className={styles.metaRibbon}>
              <span className={styles.metaItem}>
                MD5 <strong>{detail.md5 ? detail.md5.slice(0, 12) : '—'}</strong>
              </span>
              <span className={styles.metaItem}>
                <strong>{lines.length}</strong> 行
              </span>
              <span className={styles.metaItem}>
                <strong>{formatByteLength(detail.content)}</strong>
              </span>
            </div>

            <div className={styles.readerControls}>
              <div className={styles.searchWrap}>
                <Input
                  className={styles.searchInput}
                  prefix={<Search aria-hidden="true" />}
                  value={findQuery}
                  onChange={event => {
                    setFindQuery(event.target.value)
                    setActiveMatchIdx(0)
                  }}
                  placeholder="在配置内检索…"
                  aria-label="在当前配置内检索关键字"
                  spellCheck={false}
                />
                {trimmedQuery ? (
                  <>
                    <span className={styles.matchCounter}>
                      {matchedLineNumbers.length > 0
                        ? `${safeMatchIdx + 1}/${matchedLineNumbers.length} 行`
                        : '0 匹配'}
                    </span>
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      aria-label="上一处匹配"
                      disabled={matchedLineNumbers.length === 0}
                      onClick={() => stepMatch(-1)}
                    >
                      <ChevronUp aria-hidden="true" />
                    </Button>
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      aria-label="下一处匹配"
                      disabled={matchedLineNumbers.length === 0}
                      onClick={() => stepMatch(1)}
                    >
                      <ChevronDown aria-hidden="true" />
                    </Button>
                  </>
                ) : null}
              </div>

              <Button
                size="xs"
                variant={wrapLines ? 'default' : 'outline'}
                onClick={() => setWrapLines(current => !current)}
                aria-pressed={wrapLines}
              >
                <WrapText aria-hidden="true" /> {wrapLines ? '已换行' : '不换行'}
              </Button>

              <Button
                size="icon-sm"
                variant="ghost"
                aria-label="刷新配置内容"
                onClick={() => setLocalReload(n => n + 1)}
              >
                <RefreshCw aria-hidden="true" />
              </Button>
            </div>
          </div>

          {lines.length === 0 ? (
            <div className={styles.state}>
              <p>该配置当前为空内容。</p>
              <Button variant="outline" onClick={() => onEdit(selectedKey)}>
                <Pencil aria-hidden="true" /> 编写配置
              </Button>
            </div>
          ) : (
            <div
              className={styles.viewport}
              role="region"
              aria-label={`${detail.data_id} 正文内容`}
            >
              <div className={styles.codeTable} data-wrap={wrapLines}>
                {tokenizedLines.map((tokens, idx) => {
                  const isMatched = trimmedQuery.length > 0 && matchedLineNumbers.includes(idx)
                  const isActiveMatch = idx === activeLineIndex
                  return (
                    <div
                      key={idx}
                      ref={node => {
                        if (node) lineRefs.current.set(idx, node)
                        else lineRefs.current.delete(idx)
                      }}
                      className={styles.codeLine}
                      data-matched={isActiveMatch || isMatched}
                    >
                      <span className={styles.lineNo}>{idx + 1}</span>
                      <span className={styles.lineText}>
                        {tokens.map((tok, tIdx) => {
                          const cls = tokenClassMap[tok.kind]
                          const content = renderHighlightedText(tok.text, trimmedQuery)
                          return cls ? (
                            <span key={tIdx} className={cls}>
                              {content}
                            </span>
                          ) : (
                            <span key={tIdx}>{content}</span>
                          )
                        })}
                        {lines[idx] === '' ? '\u00A0' : null}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </>
      ) : null}
    </section>
  )
}
