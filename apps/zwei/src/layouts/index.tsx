import { useState, type ReactNode } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { Button, Drawer, cn } from '@heliannuuthus/ui'
import { BookOpen, Flame, FolderTree, Gauge, Heart, History, Home, Menu, Tags } from 'lucide-react'
import { PRODUCT_BRAND_COLORS } from '@atlas/ui/brand-colors'
import { BrandLogo } from '@atlas/ui/brand-logo'
import { UserMenu } from '@atlas/ui/user-menu'
import styles from './index.module.scss'

interface ZweiNavItem {
  label: string
  path: string
  icon: ReactNode
  section?: string
  end?: boolean
}

const navItems: ZweiNavItem[] = [
  { label: '业务概览', path: '/', icon: <Gauge />, section: '总览', end: true },
  { label: '菜谱列表', path: '/recipes', icon: <BookOpen />, section: '内容管理', end: true },
  { label: '分类管理', path: '/recipes/categories', icon: <FolderTree />, end: true },
  { label: '收藏管理', path: '/favorites', icon: <Heart />, end: true },
  { label: '浏览历史', path: '/history', icon: <History />, end: true },
  { label: '标签管理', path: '/tags', icon: <Tags />, section: '配置与分发' },
  { label: '推荐系统', path: '/recommend', icon: <Flame />, end: true },
  { label: '首页内容', path: '/home', icon: <Home /> },
]

export function ZweiLayout() {
  const [mobileOpen, setMobileOpen] = useState(false)

  const sidebarContent = (
    <>
      <div className={styles.sidebarHead}>
        <Link to="/" className={styles.brand} onClick={() => setMobileOpen(false)}>
          <span className={styles.brandLogo}>
            <BrandLogo brandId="zwei" />
          </span>
          <span className={styles.brandCopy}>
            <strong>Zwei</strong>
            <small>内容与推荐</small>
          </span>
        </Link>
      </div>
      <nav className={styles.navigation} aria-label="Zwei 导航">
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
      <a className={styles.skipLink} href="#zwei-main">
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
            <UserMenu brandColor={PRODUCT_BRAND_COLORS.zwei} />
          </div>
        </div>
      </header>
      <Drawer
        open={mobileOpen}
        onOpenChange={setMobileOpen}
        side="left"
        behavior="panel"
        title="Zwei"
        description="内容与推荐"
        classes={{ content: styles.mobileDrawer }}
      >
        {mobileOpen ? <div className={styles.mobileNavigation}>{sidebarContent}</div> : null}
      </Drawer>
      <main id="zwei-main" className={styles.main} tabIndex={-1}>
        <Outlet />
      </main>
    </div>
  )
}
