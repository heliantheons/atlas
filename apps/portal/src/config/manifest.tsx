import type { ReactNode } from 'react'
import {
  AppWindow,
  BookOpen,
  Building2,
  CloudUpload,
  FileText,
  Flame,
  Heart,
  ScrollText,
  Server,
  SlidersHorizontal,
  Tags,
  Users,
} from 'lucide-react'
import { getAtlasApplicationUrl, getBrandLogoUrl, type AtlasApplication } from '@atlas/shared'
import { PRODUCT_BRAND_COLORS } from '@atlas/ui/brand-colors'

export interface AtlasCapability {
  id: string
  name: string
  path: string
  icon: ReactNode
  keywords?: string[]
}

export interface AtlasAppManifest {
  id: Exclude<AtlasApplication, 'portal'>
  name: string
  category: string
  description: string
  logo: string
  origin: string
  homePath: string
  color: string
  tint: string
  capabilities: AtlasCapability[]
}

export interface AtlasLaunchTarget {
  key: string
  appId: string
  appName: string
  name: string
  description: string
  href: string
  color: string
  tint: string
  icon?: ReactNode
  keywords: string[]
}

export const atlasApps: AtlasAppManifest[] = [
  {
    id: 'hermes',
    name: 'Hermes',
    category: '身份与访问',
    description: '管理工作域、应用、服务与访问关系',
    logo: getBrandLogoUrl('hermes')!,
    origin: new URL(getAtlasApplicationUrl('hermes')).origin,
    homePath: '/',
    color: PRODUCT_BRAND_COLORS.hermes,
    tint: '#fff1e8',
    capabilities: [
      {
        id: 'domains',
        name: '选择工作域',
        path: '/',
        icon: <Building2 />,
        keywords: ['domain', '域'],
      },
      {
        id: 'applications',
        name: '应用管理',
        path: '/?next=applications',
        icon: <AppWindow />,
        keywords: ['app', 'oauth', 'oidc'],
      },
      {
        id: 'services',
        name: '服务管理',
        path: '/?next=services',
        icon: <Server />,
        keywords: ['service', 'challenge'],
      },
      {
        id: 'groups',
        name: '用户组管理',
        path: '/?next=groups',
        icon: <Users />,
        keywords: ['group'],
      },
    ],
  },
  {
    id: 'chaos',
    name: 'Chaos',
    category: '消息与文件',
    description: '管理配置中心、检索运行日志、维护邮件模板与对象直传',
    logo: getBrandLogoUrl('chaos')!,
    origin: new URL(getAtlasApplicationUrl('chaos')).origin,
    homePath: '/dashboard',
    color: PRODUCT_BRAND_COLORS.chaos,
    tint: '#f0f2f5',
    capabilities: [
      {
        id: 'configs',
        name: '配置中心',
        path: '/configs',
        icon: <SlidersHorizontal />,
        keywords: ['config', 'nacos', 'rnacos', 'namespace', '配置', '命名空间'],
      },
      {
        id: 'logs',
        name: '日志检索',
        path: '/logs',
        icon: <ScrollText />,
        keywords: ['log', 'trace', 'sse'],
      },
      {
        id: 'templates',
        name: '邮件模板',
        path: '/templates',
        icon: <FileText />,
        keywords: ['mail', 'template'],
      },
      {
        id: 'files',
        name: '对象上传',
        path: '/files',
        icon: <CloudUpload />,
        keywords: ['upload', 'presign', 'file'],
      },
    ],
  },
  {
    id: 'zwei',
    name: 'Zwei',
    category: '内容与推荐',
    description: '运营菜谱目录、内容标签与个性化推荐',
    logo: getBrandLogoUrl('zwei')!,
    origin: new URL(getAtlasApplicationUrl('zwei')).origin,
    homePath: '/',
    color: PRODUCT_BRAND_COLORS.zwei,
    tint: '#fff0ee',
    capabilities: [
      {
        id: 'recipes',
        name: '菜谱管理',
        path: '/recipes',
        icon: <BookOpen />,
        keywords: ['recipe'],
      },
      {
        id: 'tags',
        name: '标签管理',
        path: '/tags',
        icon: <Tags />,
        keywords: ['tag', '菜系', '口味'],
      },
      {
        id: 'recommend',
        name: '推荐系统',
        path: '/recommend',
        icon: <Flame />,
        keywords: ['recommend'],
      },
      {
        id: 'favorites',
        name: '收藏管理',
        path: '/favorites',
        icon: <Heart />,
        keywords: ['favorite'],
      },
    ],
  },
]

export const launchTargets: AtlasLaunchTarget[] = atlasApps.flatMap(app => [
  {
    key: `${app.id}:home`,
    appId: app.id,
    appName: app.name,
    name: app.name,
    description: app.description,
    href: `${app.origin}${app.homePath}`,
    color: app.color,
    tint: app.tint,
    keywords: [app.name, app.category, app.description],
  },
  ...app.capabilities.map(capability => ({
    key: `${app.id}:${capability.id}`,
    appId: app.id,
    appName: app.name,
    name: capability.name,
    description: `${app.name} · ${app.description}`,
    href: `${app.origin}${capability.path}`,
    color: app.color,
    tint: app.tint,
    icon: capability.icon,
    keywords: [app.name, app.category, capability.name, ...(capability.keywords ?? [])],
  })),
])

export function openLaunchTarget(target: AtlasLaunchTarget) {
  window.location.assign(target.href)
}

export function getTargetByKey(key: string) {
  return launchTargets.find(target => target.key === key)
}
