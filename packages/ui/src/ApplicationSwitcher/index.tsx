import { Check, ChevronsUpDown, LayoutGrid } from 'lucide-react'
import { DropdownMenu, type DropdownMenuEntry } from '@heliannuuthus/ui'
import { getAtlasApplicationUrl, getBrandLogoUrl, type AtlasApplication } from '@atlas/shared'
import styles from './index.module.scss'

const applications: { id: AtlasApplication; name: string; description: string }[] = [
  { id: 'portal', name: '工作台', description: '常用操作与最近访问' },
  { id: 'hermes', name: '身份与访问', description: 'Hermes' },
  { id: 'chaos', name: '消息与文件', description: 'Chaos' },
  { id: 'zwei', name: '内容与推荐', description: 'Zwei' },
]

export function ApplicationSwitcher({
  current,
  compact = false,
}: {
  current: AtlasApplication
  compact?: boolean
}) {
  const active = applications.find(application => application.id === current)!
  const items: DropdownMenuEntry[] = [
    { type: 'label', label: '切换工作空间' },
    ...applications.map(application => ({
      href: getAtlasApplicationUrl(application.id),
      label: (
        <span className={styles.option}>
          <span>
            <strong>{application.name}</strong>
            <small>{application.description}</small>
          </span>
          {application.id === current ? <Check aria-hidden="true" /> : null}
        </span>
      ),
      icon: application.id === 'portal' ? <LayoutGrid aria-hidden="true" /> : undefined,
    })),
  ]

  return (
    <DropdownMenu
      align="start"
      items={items}
      classes={{ content: styles.popup }}
      trigger={
        <button
          type="button"
          className={compact ? `${styles.trigger} ${styles.compact}` : styles.trigger}
          aria-label={`当前：${active.name}，切换工作空间`}
        >
          <img src={getBrandLogoUrl('atlas')} alt="" aria-hidden="true" />
          {compact ? (
            <span className={styles.compactLabel}>
              <strong>Atlas</strong>
              <span className={styles.divider} aria-hidden="true">
                /
              </span>
              <small>{active.name}</small>
            </span>
          ) : (
            <span>
              <strong>Atlas</strong>
              <small>{active.name}</small>
            </span>
          )}
          <ChevronsUpDown aria-hidden="true" />
        </button>
      }
    />
  )
}
