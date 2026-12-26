import { useMemo } from 'react'
import { computeLineDiff } from './diff'
import styles from './DiffViewer.module.scss'

interface DiffViewerProps {
  before: string
  after: string
  beforeLabel?: string
  afterLabel?: string
  emptyMessage?: string
  maxHeight?: string
}

export function DiffViewer({
  before,
  after,
  beforeLabel = '当前线上',
  afterLabel = '待发布变更',
  emptyMessage = '内容与当前版本完全一致，无行级差异。',
  maxHeight,
}: DiffViewerProps) {
  const diff = useMemo(() => computeLineDiff(before, after), [before, after])

  return (
    <div className={styles.wrapper}>
      <div className={styles.header}>
        <div className={styles.labels}>
          <span className={styles.beforeLabel}>{beforeLabel}</span>
          <span className={styles.arrow} aria-hidden="true">
            →
          </span>
          <span className={styles.afterLabel}>{afterLabel}</span>
        </div>
        <div className={styles.stats} aria-label="变更行数统计">
          <span className={styles.statAdd}>+{diff.added}</span>
          <span className={styles.statRemove}>−{diff.removed}</span>
        </div>
      </div>

      {!diff.hasChanges ? (
        <div className={styles.empty}>{emptyMessage}</div>
      ) : (
        <div className={styles.viewport} style={maxHeight ? { maxHeight } : undefined}>
          {diff.lines.map((line, idx) => (
            <div
              key={`${idx}-${line.oldLine ?? 'n'}-${line.newLine ?? 'n'}`}
              className={styles.line}
              data-kind={line.kind}
            >
              <span className={styles.lineNo}>{line.oldLine ?? ''}</span>
              <span className={styles.lineNo}>{line.newLine ?? ''}</span>
              <span className={styles.sign} aria-hidden="true">
                {line.kind === 'add' ? '+' : line.kind === 'remove' ? '−' : ' '}
              </span>
              <span className={styles.code}>{line.text === '' ? '\u00A0' : line.text}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
