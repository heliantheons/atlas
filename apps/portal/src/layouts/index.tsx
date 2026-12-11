import { useCallback, useEffect, useState } from 'react'
import { Button, Kbd } from '@heliannuuthus/ui'
import { Search } from 'lucide-react'
import { OperationsShell } from '@atlas/ui/operations-shell'
import { UserMenu } from '@atlas/ui/user-menu'
import { AppLauncher } from '@/components/AppLauncher'
import styles from './index.module.scss'

export interface PortalOutletContext {
  openLauncher: () => void
}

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
