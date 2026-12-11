import { Command } from '@heliannuuthus/ui'
import { launchTargets, openLaunchTarget } from '@/config/apps'
import styles from './index.module.scss'

interface AppLauncherProps {
  open: boolean
  onClose: () => void
}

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
        description: '查找工作空间或具体操作入口。',
        classes: { content: styles.dialog },
      }}
      input={{ placeholder: '搜索应用、模板、菜谱…', 'aria-label': '搜索管理功能' }}
      empty="没有找到匹配的功能，试试其他关键词。"
      groups={[
        {
          heading: '管理功能',
          options: launchTargets.map(target => ({
            value: target.key,
            label:
              target.name === target.appName ? target.name : `${target.name} · ${target.appName}`,
            keywords: [target.name, target.appName, ...target.keywords],
            icon: target.icon,
            onSelect: () => openLaunchTarget(target),
          })),
        },
      ]}
    />
  )
}
