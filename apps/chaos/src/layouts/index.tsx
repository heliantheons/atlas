import { FileText, Gauge, ScrollText, UploadCloud } from 'lucide-react'
import { OperationsShell, type OperationsNavItem } from '@atlas/ui/operations-shell'
import { UserMenu } from '@atlas/ui/user-menu'

const navItems: OperationsNavItem[] = [
  { label: '运行概览', path: '/dashboard', icon: <Gauge />, section: '运行态', end: true },
  { label: '日志检索', path: '/logs', icon: <ScrollText />, end: true },
  { label: '邮件模板', path: '/templates', icon: <FileText />, section: '投递资产' },
  { label: '对象上传', path: '/files', icon: <UploadCloud />, end: true },
]

export function ChaosLayout() {
  return (
    <OperationsShell
      application="chaos"
      appName="消息与文件"
      navItems={navItems}
      userMenu={<UserMenu compact />}
    />
  )
}
