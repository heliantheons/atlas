import { Navigate, useParams } from 'react-router-dom'
import {
  AppWindow,
  Gauge,
  ScrollText,
  Search,
  Server,
  Settings2,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { OperationsShell, type OperationsNavItem } from '@atlas/ui/operations-shell'
import { UserMenu } from '@atlas/ui/user-menu'
import { DomainContext } from '@/contexts/DomainContext'
import { DomainSwitcher } from '@/components/DomainSwitcher'

function buildNav(base: string): OperationsNavItem[] {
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
    { label: '用户查询', path: `${base}/users`, icon: <Search />, section: '查询与审计' },
    { label: '审计信息', path: `${base}/audit`, icon: <ScrollText /> },
  ]
}

export function HermesLayout() {
  const { domainId } = useParams<{ domainId: string }>()
  if (!domainId) return <Navigate to="/" replace />
  const base = `/d/${encodeURIComponent(domainId)}`
  return (
    <DomainContext.Provider value={domainId}>
      <OperationsShell
        application="hermes"
        appName="身份与访问"
        navItems={buildNav(base)}
        context={<DomainSwitcher currentDomainId={domainId} />}
        userMenu={<UserMenu compact />}
      />
    </DomainContext.Provider>
  )
}

export function HermesEntryLayout() {
  return (
    <OperationsShell
      application="hermes"
      appName="身份与访问"
      navItems={[{ label: '工作域', path: '/', icon: <Gauge />, end: true }]}
      userMenu={<UserMenu compact />}
    />
  )
}
