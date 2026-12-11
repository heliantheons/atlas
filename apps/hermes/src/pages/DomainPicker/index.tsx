import { useState } from 'react'
import { useRequest } from 'ahooks'
import { ArrowRight, Layers3, Plus } from 'lucide-react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Alert, Button, Empty, Spinner } from '@heliannuuthus/ui'
import { DomainDialog, type DomainDialogState } from '@/components/DomainSwitcher/DomainDialog'
import { domainApi } from '@/services'
import type { Domain } from '@/types'
import styles from './index.module.scss'

const sectionLabels: Record<string, string> = {
  applications: '应用管理',
  services: '服务管理',
  groups: '用户组',
}

export function DomainPicker() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [dialogState, setDialogState] = useState<DomainDialogState>(null)
  const { data: domains = [], loading, error, refresh } = useRequest(domainApi.getList)
  const requestedSection = searchParams.get('next')
  const nextSection = ['applications', 'services', 'groups'].includes(requestedSection ?? '')
    ? (requestedSection as keyof typeof sectionLabels)
    : undefined
  const openDomain = (domain: Domain) => {
    const basePath = `/d/${encodeURIComponent(domain.domain_id)}`
    navigate(nextSection ? `${basePath}/${nextSection}` : basePath)
  }

  return (
    <section className={styles.workspace} aria-labelledby="domains-title">
      <header className={styles.intro}>
        <div>
          <h1 id="domains-title">选择工作域</h1>
          <p>选择一个工作域，管理其中的应用、服务与访问权限。</p>
        </div>
        <Button onClick={() => setDialogState({ mode: 'create' })}>
          <Plus aria-hidden="true" />
          创建工作域
        </Button>
      </header>
      {error ? (
        <Alert
          variant="error"
          title="工作域加载失败"
          description="暂时无法读取工作域，请稍后重试。"
          action={
            <Button variant="outline" onClick={refresh}>
              重试
            </Button>
          }
        />
      ) : loading ? (
        <div className={styles.loading} role="status">
          <Spinner />
          <span>正在加载工作域…</span>
        </div>
      ) : domains.length ? (
        <div className={styles.domainGrid}>
          {domains.map(domain => (
            <button
              key={domain.domain_id}
              type="button"
              className={styles.domainCard}
              onClick={() => openDomain(domain)}
            >
              <span className={styles.domainIcon}>
                <Layers3 aria-hidden="true" />
              </span>
              <span className={styles.domainTitle}>{domain.name || domain.domain_id}</span>
              <code>{domain.domain_id}</code>
              <span className={styles.description}>
                {domain.description || '暂未添加工作域说明'}
              </span>
              <span className={styles.enter}>
                {nextSection ? `前往${sectionLabels[nextSection]}` : '进入工作域'}
                <ArrowRight aria-hidden="true" />
              </span>
            </button>
          ))}
        </div>
      ) : (
        <Empty
          icon={<Layers3 />}
          title="还没有工作域"
          description="创建工作域，将应用、服务和访问权限组织在一起。"
          actions={
            <Button onClick={() => setDialogState({ mode: 'create' })}>
              <Plus />
              创建工作域
            </Button>
          }
        />
      )}
      <DomainDialog
        state={dialogState}
        onOpenChange={open => !open && setDialogState(null)}
        onSaved={domain => {
          refresh()
          openDomain(domain)
        }}
      />
    </section>
  )
}
