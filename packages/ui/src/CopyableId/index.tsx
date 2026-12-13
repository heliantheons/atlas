import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { Check, Copy } from 'lucide-react'
import { Tooltip, cn, toast } from '@heliannuuthus/ui'
import styles from './index.module.scss'

export interface CopyableIdProps {
  value: string
  label?: string
  prefix?: string
  size?: 'sm' | 'md'
  className?: string
}

export function CopyableId({
  value,
  label = 'ID',
  prefix,
  size = 'sm',
  className,
}: CopyableIdProps) {
  const [copied, setCopied] = useState(false)
  const timerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    }
  }, [])

  const handleCopy = async (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault()
    event.stopPropagation()
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      toast.success(`${label}已复制`)
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
      timerRef.current = window.setTimeout(() => setCopied(false), 1600)
    } catch {
      toast.error(`复制${label}失败，请手动复制`)
    }
  }

  return (
    <span className={cn(styles.root, size === 'md' && styles.md, className)}>
      {prefix ? <span className={styles.prefix}>{prefix}</span> : null}
      <code className={styles.code} translate="no" title={value}>
        {value}
      </code>
      <Tooltip content={copied ? '已复制' : `复制${label}`}>
        <button
          type="button"
          className={cn(styles.copyBtn, copied && styles.copied)}
          aria-label={`复制${label}：${value}`}
          onClick={event => void handleCopy(event)}
        >
          {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
        </button>
      </Tooltip>
    </span>
  )
}
