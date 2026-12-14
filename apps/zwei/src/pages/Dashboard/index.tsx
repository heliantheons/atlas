import { Link } from 'react-router-dom'
import { Alert } from '@heliannuuthus/ui'
import { ArrowRight, BookOpen, Flame, Heart, History, Star, Tags } from 'lucide-react'
import styles from './index.module.scss'

const stats = [
  { label: '菜谱样本', value: 5, note: '4 已发布 · 1 草稿', path: '/recipes' },
  { label: '收藏记录', value: 5, note: '示例数据', path: '/favorites' },
  { label: '浏览历史', value: 5, note: '示例数据', path: '/history' },
  { label: '标签条目', value: 20, note: '菜系 / 口味 / 场景 / 禁忌', path: '/tags' },
]

const modules = [
  {
    name: '菜谱管理',
    desc: '菜谱的创建、编辑与分类维护',
    path: '/recipes',
    icon: BookOpen,
  },
  {
    name: '收藏管理',
    desc: '查看用户收藏的菜谱记录',
    path: '/favorites',
    icon: Heart,
  },
  {
    name: '浏览历史',
    desc: '查看用户菜谱访问与停留时长',
    path: '/history',
    icon: History,
  },
  {
    name: '标签管理',
    desc: '菜系、口味、场景与禁忌标签体系',
    path: '/tags',
    icon: Tags,
  },
  {
    name: '推荐系统',
    desc: '查看个性化菜谱推荐得分与理由',
    path: '/recommend',
    icon: Flame,
  },
  {
    name: '首页内容',
    desc: '编排轮播图、推荐菜谱与热门榜单',
    path: '/home',
    icon: Star,
  },
]

export function Dashboard() {
  return (
    <section className={styles.container} aria-labelledby="zwei-overview-title">
      <header className={styles.pageHeader}>
        <div>
          <h1 id="zwei-overview-title">业务概览</h1>
          <p>运营菜谱目录、分类标签、首页内容与个性化推荐。</p>
        </div>
      </header>

      <Alert
        variant="info"
        title="示例数据预览模式"
        description="Zwei 管理界面已对齐统一工作台，当前展示本地示例数据，待 Ambrosia 管理接口就绪后接入实时数据源。"
      />

      <div className={styles.metrics} aria-label="内容资产统计">
        {stats.map(stat => (
          <Link key={stat.label} to={stat.path} className={styles.metric}>
            <span>{stat.label}</span>
            <strong>{stat.value}</strong>
            <small>{stat.note}</small>
            <ArrowRight aria-hidden="true" />
          </Link>
        ))}
      </div>

      <section className={styles.panel} aria-labelledby="zwei-modules-title">
        <div className={styles.panelHeader}>
          <h2 id="zwei-modules-title">业务模块</h2>
          <span>{modules.length} 个工作区</span>
        </div>
        <div className={styles.moduleList}>
          {modules.map(item => {
            const Icon = item.icon
            return (
              <Link key={item.path} to={item.path} className={styles.moduleItem}>
                <span className={styles.moduleIcon}>
                  <Icon aria-hidden="true" />
                </span>
                <span className={styles.moduleInfo}>
                  <strong>{item.name}</strong>
                  <small>{item.desc}</small>
                </span>
                <ArrowRight className={styles.moduleArrow} aria-hidden="true" />
              </Link>
            )
          })}
        </div>
      </section>
    </section>
  )
}
