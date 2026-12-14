import { useState, type ReactNode } from 'react'
import { Link, NavLink, Navigate, Outlet, useParams } from 'react-router-dom'
import { Button, Drawer, cn } from '@heliannuuthus/ui'
import {
  AppWindow,
  Gauge,
  Menu,
  ScrollText,
  Search,
  Server,
  Settings2,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { PRODUCT_BRAND_COLORS } from '@atlas/ui/brand-colors'
import { BrandLogo } from '@atlas/ui/brand-logo'
import { UserMenu } from '@atlas/ui/user-menu'
import { DomainContext } from '@/contexts/DomainContext'
import { DomainSwitcher } from '@/components/DomainSwitcher'
import styles from './index.module.scss'

interface HermesNavItem {
  label: string
  path: string
  icon: ReactNode
  section?: string
  badge?: string
  end?: boolean
}

function buildNav(base: string): HermesNavItem[] {
  return [
    { label: '域概览', path: base, icon: <Gauge />, end: true },
    { label: '应用', path: `${base}/applications`, icon: <AppWindow />, section: '资源管理' },
    { label: '服务', path: `${base}/services`, icon: <Server /> },
    { label: '用户组', path: `${base}/groups`, icon: <Users /> },
    {
      label: '权限关系',
      path: `${base}/relationships`,
      icon: <ShieldCheck />,
      section: '访问控制',
    },
    { label: '域与身份源', path: `${base}/settings`, icon: <Settings2 /> },
    {
      label: '用户查询',
      path: `${base}/users`,
      icon: <Search />,
      section: '查询与审计',
      badge: '规划中',
    },
    { label: '审计信息', path: `${base}/audit`, icon: <ScrollText />, badge: '规划中' },
  ]
}

export function HermesLayout() {
  const { domainId } = useParams<{ domainId: string }>()
  const [mobileOpen, setMobileOpen] = useState(false)

  if (!domainId) return <Navigate to="/" replace />

  const base = `/d/${encodeURIComponent(domainId)}`
  const navItems = buildNav(base)

  const sidebarContent = (
    <>
      <div className={styles.sidebarHead}>
        <Link to="/" className={styles.brand} onClick={() => setMobileOpen(false)}>
          <span className={styles.brandLogo}>
            <BrandLogo brandId="hermes" />
          </span>
          <span className={styles.brandCopy}>
            <strong>Hermes</strong>
            <small>身份与访问</small>
          </span>
        </Link>
      </div>
      <nav className={styles.navigation} aria-label="Hermes 导航">
        {navItems.map(item => (
          <div key={item.path} className={styles.navGroup}>
            {item.section ? <div className={styles.navSection}>{item.section}</div> : null}
            <NavLink
              to={item.path}
              end={item.end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) => cn(styles.navItem, isActive && styles.navItemActive)}
            >
              <span className={styles.navIcon}>{item.icon}</span>
              <span className={styles.navLabel}>{item.label}</span>
              {item.badge ? <span className={styles.navBadge}>{item.badge}</span> : null}
            </NavLink>
          </div>
        ))}
      </nav>
    </>
  )

  return (
    <DomainContext.Provider value={domainId}>
      <div className={styles.shell}>
        <a className={styles.skipLink} href="#hermes-main">
          跳到主要内容
        </a>
        <aside className={styles.sidebar}>{sidebarContent}</aside>
        <header className={styles.header}>
          <div className={styles.headerInner}>
            <Button
              className={styles.mobileTrigger}
              variant="ghost"
              size="icon"
              aria-label="打开导航"
              onClick={() => setMobileOpen(true)}
            >
              <Menu aria-hidden="true" />
            </Button>
            <div className={styles.headerLead}>
              <DomainSwitcher currentDomainId={domainId} />
            </div>
            <div className={styles.headerEnd}>
              <UserMenu brandColor={PRODUCT_BRAND_COLORS.hermes} />
            </div>
          </div>
        </header>
        <Drawer
          open={mobileOpen}
          onOpenChange={setMobileOpen}
          side="left"
          behavior="panel"
          title="Hermes"
          description="身份与访问"
          classes={{ content: styles.mobileDrawer }}
        >
          {mobileOpen ? <div className={styles.mobileNavigation}>{sidebarContent}</div> : null}
        </Drawer>
        <main id="hermes-main" className={styles.main} tabIndex={-1}>
          <Outlet />
        </main>
      </div>
    </DomainContext.Provider>
  )
}

export function HermesEntryLayout() {
  return (
    <div className={cn(styles.shell, styles.entryShell)}>
      <a className={styles.skipLink} href="#hermes-main">
        跳到主要内容
      </a>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <div className={styles.entryLead}>
            <Link to="/" className={cn(styles.brand, styles.entryBrand)}>
              <span className={styles.brandLogo}>
                <BrandLogo brandId="hermes" />
              </span>
              <span className={styles.entryBrandText}>
                <strong>Hermes</strong>
                <span className={styles.divider} aria-hidden="true">
                  /
                </span>
                <small>域管理</small>
              </span>
            </Link>
          </div>
          <div className={styles.headerEnd}>
            <UserMenu brandColor={PRODUCT_BRAND_COLORS.hermes} />
          </div>
        </div>
      </header>
      <main id="hermes-main" className={styles.main} tabIndex={-1}>
        <Outlet />
      </main>
    </div>
  )
}
