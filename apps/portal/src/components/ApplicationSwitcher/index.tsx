import { useEffect } from 'react'
import { Check, ChevronsUpDown } from 'lucide-react'
import { DropdownMenu, type DropdownMenuEntry } from '@heliannuuthus/ui'
import { getAtlasApplicationUrl, type AtlasApplication } from '@atlas/shared'
import { BrandLogo, preloadBrandLogos } from '@atlas/ui/brand-logo'
import styles from './index.module.scss'

const applications: {
  id: AtlasApplication
  logoId: string
  name: string
  description: string
}[] = [
  { id: 'portal', logoId: 'atlas', name: '工作台', description: '服务看板' },
  { id: 'hermes', logoId: 'hermes', name: '身份与访问', description: 'Hermes' },
  { id: 'chaos', logoId: 'chaos', name: '消息与文件', description: 'Chaos' },
  { id: 'zwei', logoId: 'zwei', name: '内容与推荐', description: 'Zwei' },
]

const applicationLogoIds = applications.map(application => application.logoId)

export function ApplicationSwitcher() {
  useEffect(() => {
    preloadBrandLogos(applicationLogoIds)
  }, [])

  const active = applications[0]
  const items: DropdownMenuEntry[] = [
    { type: 'label', label: '进入服务' },
    ...applications.map(application => ({
      href: getAtlasApplicationUrl(application.id),
      label: (
        <span className={styles.option}>
          <span className={styles.optionLogo}>
            <BrandLogo brandId={application.logoId} />
          </span>
          <span className={styles.optionCopy}>
            <strong>{application.name}</strong>
            <small>{application.description}</small>
          </span>
          {application.id === active.id ? (
            <Check className={styles.checkIcon} aria-hidden="true" />
          ) : null}
        </span>
      ),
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
          className={styles.trigger}
          aria-label={`当前：${active.name}，切换服务`}
        >
          <span className={styles.triggerLogo}>
            <BrandLogo brandId={active.logoId} />
          </span>
          <span className={styles.compactLabel}>
            <strong>Atlas</strong>
            <span className={styles.divider} aria-hidden="true">
              /
            </span>
            <small>{active.name}</small>
          </span>
          <ChevronsUpDown className={styles.triggerChevron} aria-hidden="true" />
        </button>
      }
    />
  )
}
