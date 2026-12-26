import { useState, type ReactNode } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { Button, Drawer, cn } from '@heliannuuthus/ui'
import { FileText, Gauge, Menu, ScrollText, SlidersHorizontal, UploadCloud } from 'lucide-react'
import { PRODUCT_BRAND_COLORS } from '@atlas/ui/brand-colors'
import { BrandLogo } from '@atlas/ui/brand-logo'
import { UserMenu } from '@atlas/ui/user-menu'
import styles from './index.module.scss'

interface ChaosNavItem {
  label: string
  path: string
  icon: ReactNode
  section?: string
  end?: boolean
}

const navItems: ChaosNavItem[] = [
  { label: '运行概览', path: '/dashboard', icon: <Gauge />, section: '运行态', end: true },
  { label: '配置中心', path: '/configs', icon: <SlidersHorizontal />, end: true },
  { label: '日志检索', path: '/logs', icon: <ScrollText />, end: true },
  { label: '邮件模板', path: '/templates', icon: <FileText />, section: '投递资产' },
  { label: '对象上传', path: '/files', icon: <UploadCloud />, end: true },
]

export function ChaosLayout() {
  const [mobileOpen, setMobileOpen] = useState(false)

  const sidebarContent = (
    <>
      <div className={styles.sidebarHead}>
        <Link to="/dashboard" className={styles.brand} onClick={() => setMobileOpen(false)}>
          <span className={styles.brandLogo}>
            <BrandLogo brandId="chaos" />
          </span>
          <span className={styles.brandCopy}>
            <strong>Chaos</strong>
            <small>消息与文件</small>
          </span>
        </Link>
      </div>
      <nav className={styles.navigation} aria-label="Chaos 导航">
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
            </NavLink>
          </div>
        ))}
      </nav>
    </>
  )

  return (
    <div className={styles.shell}>
      <a className={styles.skipLink} href="#chaos-main">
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
          <div className={styles.headerEnd}>
            <UserMenu brandColor={PRODUCT_BRAND_COLORS.chaos} />
          </div>
        </div>
      </header>
      <Drawer
        open={mobileOpen}
        onOpenChange={setMobileOpen}
        side="left"
        behavior="panel"
        title="Chaos"
        description="消息与文件"
        classes={{ content: styles.mobileDrawer }}
      >
        {mobileOpen ? <div className={styles.mobileNavigation}>{sidebarContent}</div> : null}
      </Drawer>
      <main id="chaos-main" className={styles.main} tabIndex={-1}>
        <Outlet />
      </main>
    </div>
  )
}
