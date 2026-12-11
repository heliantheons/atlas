import { Link } from 'react-router-dom'
import { Card } from '@heliannuuthus/ui'
import { BookOpen, Flame, Heart, History, Star, Tags } from 'lucide-react'
import styles from './index.module.scss'

const stats = [
  { label: '菜谱总数', value: 0, icon: BookOpen, tone: 'neutral' as const },
  { label: '收藏总数', value: 0, icon: Heart, tone: 'danger' as const },
  { label: '浏览历史', value: 0, icon: History, tone: 'success' as const },
  { label: '标签数量', value: 0, icon: Tags, tone: 'brand' as const },
]

const modules = [
  {
    name: '菜谱管理',
    desc: '菜谱的创建、编辑、分类管理',
    path: '/recipes',
    icon: BookOpen,
  },
  {
    name: '收藏管理',
    desc: '用户收藏的菜谱管理',
    path: '/favorites',
    icon: Heart,
  },
  {
    name: '浏览历史',
    desc: '用户浏览记录管理',
    path: '/history',
    icon: History,
  },
  {
    name: '标签管理',
    desc: '菜谱标签和用户偏好标签',
    path: '/tags',
    icon: Tags,
  },
  {
    name: '推荐系统',
    desc: '基于 AI 的个性化菜谱推荐',
    path: '/recommend',
    icon: Flame,
  },
  {
    name: '首页内容',
    desc: '轮播图、热门推荐、推荐菜谱',
    path: '/home',
    icon: Star,
  },
]

export function Dashboard() {
  return (
    <div className={styles.container}>
      <h1 className={styles.title}>Zwei 业务概览</h1>

      <div className={styles.statsGrid}>
        {stats.map(stat => {
          const Icon = stat.icon
          return (
            <Card key={stat.label} className={styles.statCard}>
              <div className={styles.statLabel}>{stat.label}</div>
              <div className={styles.statValue} data-tone={stat.tone}>
                <Icon className={styles.statIcon} aria-hidden="true" />
                <span>{stat.value}</span>
              </div>
            </Card>
          )
        })}
      </div>

      <Card header={{ title: '业务模块' }} className={styles.moduleCard}>
        <div className={styles.moduleList}>
          {modules.map(item => {
            const Icon = item.icon
            return (
              <Link key={item.path} to={item.path} className={styles.moduleItem}>
                <Icon className={styles.moduleIcon} aria-hidden="true" />
                <div className={styles.moduleInfo}>
                  <div className={styles.moduleName}>{item.name}</div>
                  <div className={styles.moduleDesc}>{item.desc}</div>
                </div>
              </Link>
            )
          })}
        </div>
      </Card>
    </div>
  )
}
