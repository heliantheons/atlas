import { useCallback, useEffect, useState } from 'react'
import { Button, Kbd } from '@heliannuuthus/ui'
import { AppWindow, BookOpen, FileText, House, Search, Users } from 'lucide-react'
import { getAtlasApplicationUrl } from '@atlas/shared'
import { OperationsShell, type OperationsNavItem } from '@atlas/ui/operations-shell'
import { UserMenu } from '@atlas/ui/user-menu'
import { AppLauncher } from '@/components/AppLauncher'
import styles from './index.module.scss'

export interface PortalOutletContext {
  openLauncher: () => void
}

const navItems: OperationsNavItem[] = [
  { label: '工作台', path: '/', icon: <House />, end: true },
  {
    label: '应用管理',
    href: getAtlasApplicationUrl('hermes', '/?next=applications'),
    icon: <AppWindow />,
    section: '管理功能',
  },
  { label: '身份与权限', href: getAtlasApplicationUrl('hermes'), icon: <Users /> },
  { label: '消息与文件', href: getAtlasApplicationUrl('chaos', '/templates'), icon: <FileText /> },
  { label: '内容与推荐', href: getAtlasApplicationUrl('zwei', '/recipes'), icon: <BookOpen /> },
]

export function PortalLayout() {
  const [launcherOpen, setLauncherOpen] = useState(false)
  const openLauncher = useCallback(() => setLauncherOpen(true), [])

  useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        openLauncher()
      }
    }
    document.addEventListener('keydown', listener)
    return () => document.removeEventListener('keydown', listener)
  }, [openLauncher])

  return (
    <>
      <OperationsShell
        application="portal"
        appName="工作台"
        navItems={navItems}
        outletContext={{ openLauncher } satisfies PortalOutletContext}
        headerActions={
          <Button
            variant="ghost"
            className={styles.searchTrigger}
            onClick={openLauncher}
            aria-label="搜索管理功能"
          >
            <Search aria-hidden="true" />
            <span>搜索功能</span>
            <Kbd>⌘ K</Kbd>
          </Button>
        }
        userMenu={<UserMenu compact />}
      />
      <AppLauncher open={launcherOpen} onClose={() => setLauncherOpen(false)} />
    </>
  )
}
