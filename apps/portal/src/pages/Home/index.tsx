import { useOutletContext } from 'react-router-dom'
import { Button } from '@heliannuuthus/ui'
import { ArrowRight, Search } from 'lucide-react'
import { useAtlasAuth } from '@atlas/shared'
import { BrandLogo } from '@atlas/ui/brand-logo'
import { atlasApps, getTargetByKey } from '@/config/manifest'
import type { PortalOutletContext } from '@/layouts'
import styles from './index.module.scss'

export function Home() {
  const { openLauncher } = useOutletContext<PortalOutletContext>()
  const { user } = useAtlasAuth()

  return (
    <div className={styles.page}>
      <header className={styles.pageHeader}>
        <div>
          <div className={styles.eyebrow}>服务看板</div>
          <h1>{user?.nickname ? `${user.nickname}，欢迎回来` : '欢迎回来'}</h1>
          <p>选择需要进入的服务工作区。</p>
        </div>
        <Button variant="outline" onClick={openLauncher}>
          <Search aria-hidden="true" /> 查找功能
        </Button>
      </header>

      <section className={styles.boardGrid} aria-label="服务看板列表">
        {atlasApps.map(app => {
          const homeTarget = getTargetByKey(`${app.id}:home`)!
          return (
            <article key={app.id} className={styles.board}>
              <a href={homeTarget.href} className={styles.boardMain}>
                <div className={styles.boardHead}>
                  <span className={styles.boardLogo}>
                    <BrandLogo brandId={app.id} src={app.logo} />
                  </span>
                  <div className={styles.boardTitle}>
                    <h2>{app.category}</h2>
                    <span>{app.name}</span>
                  </div>
                </div>

                <p className={styles.boardDesc}>{app.description}</p>

                <ul className={styles.capabilityList} aria-label={`${app.name} 包含能力`}>
                  {app.capabilities.map(capability => (
                    <li key={capability.id}>{capability.name}</li>
                  ))}
                </ul>

                <div className={styles.boardFoot}>
                  <span>进入 {app.name} 看板</span>
                  <ArrowRight aria-hidden="true" />
                </div>
              </a>
            </article>
          )
        })}
      </section>
    </div>
  )
}
