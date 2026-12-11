import { BookOpen, Flame, FolderTree, Gauge, Heart, History, Home, Tags } from 'lucide-react'
import { OperationsShell, type OperationsNavItem } from '@atlas/ui/operations-shell'
import { UserMenu } from '@atlas/ui/user-menu'

const navItems: OperationsNavItem[] = [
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
  return (
    <OperationsShell
      application="zwei"
      appName="内容与推荐"
      navItems={navItems}
      userMenu={<UserMenu compact />}
    />
  )
}
