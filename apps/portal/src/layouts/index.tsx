import { useCallback, useEffect, useState } from 'react'
import { Outlet } from 'react-router-dom'
import { Button, Kbd } from '@heliannuuthus/ui'
import { Search } from 'lucide-react'
import { UserMenu } from '@atlas/ui/user-menu'
import { AppLauncher } from '@/components/AppLauncher'
import { ApplicationSwitcher } from '@/components/ApplicationSwitcher'
import styles from './index.module.scss'

export interface PortalOutletContext {
  openLauncher: () => void
}

export function PortalLayout() {
  const [launcherOpen, setLauncherOpen] = useState(false)

  const openLauncher = useCallback(() => {
    setLauncherOpen(true)
  }, [])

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
    <div className={styles.shell}>
      <a className={styles.skipLink} href="#portal-main">
        跳到主要内容
      </a>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <ApplicationSwitcher />
          <div className={styles.headerEnd}>
            <Button
              variant="ghost"
              className={styles.searchTrigger}
              onClick={openLauncher}
              aria-label="搜索管理功能"
            >
              <Search aria-hidden="true" />
              <span className={styles.searchLabel}>搜索功能</span>
              <Kbd className={styles.searchKbd}>⌘ K</Kbd>
            </Button>
            <UserMenu />
          </div>
        </div>
      </header>
      <main id="portal-main" className={styles.main} tabIndex={-1}>
        <Outlet context={{ openLauncher } satisfies PortalOutletContext} />
      </main>
      <AppLauncher open={launcherOpen} onClose={() => setLauncherOpen(false)} />
    </div>
  )
}
