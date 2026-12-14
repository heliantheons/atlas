import { Command } from '@heliannuuthus/ui'
import { BrandLogo } from '@atlas/ui/brand-logo'
import { launchTargets, openLaunchTarget } from '@/config/manifest'
import styles from './index.module.scss'

export interface AppLauncherProps {
  open: boolean
  onClose: () => void
}

const serviceTargets = launchTargets.filter(target => target.key.endsWith(':home'))
const capabilityTargets = launchTargets.filter(target => !target.key.endsWith(':home'))

export function AppLauncher({ open, onClose }: AppLauncherProps) {
  return (
    <Command
      label="搜索管理功能"
      loop
      className={styles.command}
      dialog={{
        open,
        onOpenChange: value => !value && onClose(),
        title: '搜索管理功能',
        description: '查找服务看板或具体操作入口。',
        classes: { content: styles.dialog },
      }}
      input={{ placeholder: '搜索应用、日志、模板、菜谱…', 'aria-label': '搜索管理功能' }}
      empty="没有找到匹配的功能，试试其他关键词。"
      groups={[
        {
          heading: '服务看板',
          options: serviceTargets.map(target => ({
            value: target.key,
            label: target.name,
            keywords: [target.name, target.appName, ...target.keywords],
            icon: <BrandLogo brandId={target.appId} className={styles.brandIcon} />,
            onSelect: () => openLaunchTarget(target),
          })),
        },
        {
          heading: '功能入口',
          options: capabilityTargets.map(target => ({
            value: target.key,
            label: `${target.name} · ${target.appName}`,
            keywords: [target.name, target.appName, ...target.keywords],
            icon: target.icon,
            onSelect: () => openLaunchTarget(target),
          })),
        },
      ]}
    />
  )
}
