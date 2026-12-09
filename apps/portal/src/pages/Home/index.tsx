import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { Button } from '@heliannuuthus/ui'
import { ArrowRight, ArrowUpRight, Clock3, Search } from 'lucide-react'
import { useAtlasAuth } from '@atlas/shared'
import type { PortalOutletContext } from '@/layouts'
import { atlasApps, getRecentLaunches, getTargetByKey, recordLaunchTarget } from '@/config/apps'
import styles from './index.module.scss'

const shortcuts = [
  { key: 'hermes:applications', label: '管理应用', hint: '登录策略与服务授权' },
  { key: 'hermes:services', label: '配置服务', hint: '资源、凭证与访问关系' },
  { key: 'chaos:templates', label: '编辑邮件模板', hint: '内容编排与预览' },
  { key: 'zwei:recipes', label: '管理菜谱', hint: '内容维护与发布' },
]

export function Home() {
  const { openLauncher } = useOutletContext<PortalOutletContext>()
  const { user } = useAtlasAuth()
  const [recent] = useState(getRecentLaunches)
  const recentTargets = recent.flatMap(item => {
    const target = getTargetByKey(item.key)
    return target ? [{ ...target, visitedAt: item.visitedAt }] : []
  })

  return (
    <div className={styles.page}>
      <header className={styles.pageHeader}>
        <div>
          <div className={styles.eyebrow}>你的工作空间</div>
          <h1>{user?.nickname ? `${user.nickname}，欢迎回来` : '欢迎回来'}</h1>
          <p>继续最近的工作，或前往一个管理功能。</p>
        </div>
        <Button variant="outline" onClick={openLauncher}>
          <Search aria-hidden="true" /> 查找功能
        </Button>
      </header>

      <section className={styles.shortcuts} aria-labelledby="shortcuts-title">
        <div className={styles.sectionHeader}>
          <h2 id="shortcuts-title">快捷操作</h2>
          <span>从任务开始</span>
        </div>
        <div className={styles.shortcutGrid}>
          {shortcuts.map(shortcut => {
            const target = getTargetByKey(shortcut.key)!
            return (
              <a
                key={shortcut.key}
                href={target.href}
                className={styles.shortcut}
                onClick={() => recordLaunchTarget(target)}
              >
                <span className={styles.shortcutIcon}>{target.icon}</span>
                <strong>{shortcut.label}</strong>
                <span>{shortcut.hint}</span>
                <ArrowUpRight aria-hidden="true" />
              </a>
            )
          })}
        </div>
      </section>

      <div className={styles.columns}>
        <section className={styles.panel} aria-labelledby="recent-title">
          <div className={styles.panelHeader}>
            <h2 id="recent-title">最近访问</h2>
            <span>当前浏览器</span>
          </div>
          {recentTargets.length ? (
            <div className={styles.recentList}>
              {recentTargets.map(target => (
                <a key={target.key} href={target.href} onClick={() => recordLaunchTarget(target)}>
                  <span className={styles.recentIcon}>
                    {target.icon ?? <Clock3 aria-hidden="true" />}
                  </span>
                  <span className={styles.recentCopy}>
                    <strong>{target.name}</strong>
                    <small>{target.appName}</small>
                  </span>
                  <span className={styles.recentTime}>
                    {new Date(target.visitedAt).toLocaleDateString('zh-CN', {
                      month: 'short',
                      day: 'numeric',
                    })}
                  </span>
                  <ArrowUpRight aria-hidden="true" />
                </a>
              ))}
            </div>
          ) : (
            <div className={styles.emptyRecent}>
              <span className={styles.emptyIcon}>
                <Clock3 aria-hidden="true" />
              </span>
              <h3>从第一项工作开始</h3>
              <p>访问过的管理功能会保存在这里，方便下次继续。</p>
              <Button variant="ghost" size="sm" onClick={openLauncher}>
                查找功能 <ArrowRight aria-hidden="true" />
              </Button>
            </div>
          )}
        </section>

        <section className={styles.panel} aria-labelledby="spaces-title">
          <div className={styles.panelHeader}>
            <h2 id="spaces-title">工作空间</h2>
            <span>{atlasApps.length} 个</span>
          </div>
          <div className={styles.spaces}>
            {atlasApps.map(app => {
              const target = getTargetByKey(`${app.id}:home`)!
              return (
                <a key={app.id} href={target.href} onClick={() => recordLaunchTarget(target)}>
                  <span className={styles.spaceLogo}>
                    <img src={app.logo} alt="" aria-hidden="true" />
                  </span>
                  <span>
                    <strong>{app.category}</strong>
                    <small>
                      {app.name} · {app.capabilities.length} 个功能
                    </small>
                  </span>
                  <ArrowRight aria-hidden="true" />
                </a>
              )
            })}
          </div>
        </section>
      </div>
    </div>
  )
}
