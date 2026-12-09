import { useState, type ReactNode } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { Button, Drawer, cn } from '@heliannuuthus/ui'
import { ArrowUpRight, ChevronRight, LayoutGrid, Menu } from 'lucide-react'
import { atlasEnvironmentLabel, getAtlasApplicationUrl, type AtlasApplication } from '@atlas/shared'
import { ApplicationSwitcher } from '../ApplicationSwitcher'
import styles from './index.module.scss'

type NavItemBase = { label: string; icon: ReactNode; section?: string }
export type OperationsNavItem = NavItemBase &
  ({ path: string; end?: boolean; href?: never } | { href: string; path?: never; end?: never })

export interface OperationsShellProps {
  application: AtlasApplication
  appName: string
  navItems: OperationsNavItem[]
  context?: ReactNode
  headerActions?: ReactNode
  userMenu?: ReactNode
  outletContext?: unknown
}

export function OperationsShell({
  application,
  appName,
  navItems,
  context,
  headerActions,
  userMenu,
  outletContext,
}: OperationsShellProps) {
  const location = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)
  const activeItem = navItems
    .filter(
      item =>
        item.path &&
        (item.end
          ? location.pathname === item.path
          : location.pathname === item.path || location.pathname.startsWith(`${item.path}/`))
    )
    .sort((left, right) => (right.path?.length ?? 0) - (left.path?.length ?? 0))[0]

  const navigation = (
    <>
      <div className={styles.sidebarHead}>
        <ApplicationSwitcher current={application} />
      </div>
      {context ? <div className={styles.workspaceContext}>{context}</div> : null}
      <nav className={styles.navigation} aria-label={`${appName} 导航`}>
        {navItems.map(item => (
          <div key={item.path ?? item.href} className={styles.navGroup}>
            {item.section ? <div className={styles.navSection}>{item.section}</div> : null}
            {item.href ? (
              <a className={styles.navItem} href={item.href}>
                <span className={styles.navIcon}>{item.icon}</span>
                <span>{item.label}</span>
                <ArrowUpRight className={styles.externalIcon} aria-hidden="true" />
              </a>
            ) : (
              <NavLink
                to={item.path!}
                end={item.end}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) => cn(styles.navItem, isActive && styles.navItemActive)}
              >
                <span className={styles.navIcon}>{item.icon}</span>
                <span>{item.label}</span>
              </NavLink>
            )}
          </div>
        ))}
      </nav>
      <div className={styles.sidebarFoot}>
        <a href={getAtlasApplicationUrl('portal')}>
          <LayoutGrid aria-hidden="true" />
          <span>返回工作台</span>
          <ArrowUpRight aria-hidden="true" />
        </a>
        <span className={styles.environment}>
          <i aria-hidden="true" />
          {atlasEnvironmentLabel}
        </span>
      </div>
    </>
  )

  return (
    <div className={styles.shell}>
      <a className={styles.skipLink} href="#operations-main">
        跳到主要内容
      </a>
      <aside className={styles.sidebar}>{navigation}</aside>
      <header className={styles.header}>
        <Button
          className={styles.mobileTrigger}
          variant="ghost"
          size="icon"
          aria-label="打开导航"
          onClick={() => setMobileOpen(true)}
        >
          <Menu aria-hidden="true" />
        </Button>
        <div className={styles.breadcrumb} aria-label="当前位置">
          <span>{appName}</span>
          {activeItem && activeItem.label !== appName ? (
            <>
              <ChevronRight aria-hidden="true" />
              <strong>{activeItem.label}</strong>
            </>
          ) : null}
        </div>
        <div className={styles.headerEnd}>
          {headerActions}
          {userMenu}
        </div>
      </header>
      <Drawer
        open={mobileOpen}
        onOpenChange={setMobileOpen}
        side="left"
        behavior="panel"
        title="导航"
        description={`${appName} · ${atlasEnvironmentLabel}`}
        classes={{ content: styles.mobileDrawer }}
      >
        <div className={styles.mobileNavigation}>{navigation}</div>
      </Drawer>
      <main id="operations-main" className={styles.main} tabIndex={-1}>
        <Outlet context={outletContext} />
      </main>
    </div>
  )
}
