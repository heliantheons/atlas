import { useState } from 'react'
import { useRequest } from 'ahooks'
import {
  ArrowRight,
  Layers3,
  LoaderCircle,
  Pencil,
  Plus,
  Settings,
  ShieldCheck,
  Trash2,
} from 'lucide-react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Alert, Button, Dialog, DropdownMenu, Empty, toast } from '@heliannuuthus/ui'
import { BrandLoader } from '@atlas/ui/brand-loader'
import { CopyableId } from '@atlas/ui/copyable-id'
import { DomainDialog, type DomainDialogState } from '@/components/DomainSwitcher/DomainDialog'
import { getIdpTypeLabel } from '@/constants/idp'
import { domainApi } from '@/services'
import type { Domain, DomainIDPConfig } from '@/types'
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
  const [pendingDelete, setPendingDelete] = useState<Domain | null>(null)
  const [deleting, setDeleting] = useState(false)
  const { data, loading, error, refresh } = useRequest(async () => {
    const list = await domainApi.getList()
    const idpResults = await Promise.allSettled(
      list.map(domain => domainApi.getIDPConfigs(domain.domain_id))
    )
    const idpsByDomain: Record<string, DomainIDPConfig[]> = {}
    list.forEach((domain, index) => {
      const settled = idpResults[index]
      idpsByDomain[domain.domain_id] = settled?.status === 'fulfilled' ? settled.value : []
    })
    return { domains: list, idpsByDomain }
  })
  const domains = data?.domains ?? []
  const idpsByDomain = data?.idpsByDomain ?? {}
  const requestedSection = searchParams.get('next')
  const nextSection = ['applications', 'services', 'groups'].includes(requestedSection ?? '')
    ? (requestedSection as keyof typeof sectionLabels)
    : undefined

  const openDomain = (domain: Domain) => {
    const basePath = `/d/${encodeURIComponent(domain.domain_id)}`
    navigate(nextSection ? `${basePath}/${nextSection}` : basePath)
  }

  const deleteDomain = async () => {
    if (!pendingDelete || deleting) return
    setDeleting(true)
    try {
      await domainApi.delete(pendingDelete.domain_id)
      toast.success('工作域已删除')
      setPendingDelete(null)
      refresh()
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : '删除工作域失败')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <section className={styles.workspace} aria-labelledby="domains-title">
      <header className={styles.intro}>
        <div>
          <h1 id="domains-title">域管理</h1>
          <p>选择工作域进入控制台，或通过单个工作域右上角的设置图标维护域配置。</p>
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
        <div className={styles.loading}>
          <BrandLoader brand="hermes" size="sm" label="正在加载工作域…" />
        </div>
      ) : domains.length ? (
        <div className={styles.domainGrid}>
          {domains.map(domain => (
            <article key={domain.domain_id} className={styles.domainCard}>
              <div className={styles.cardTop}>
                <span className={styles.domainIcon}>
                  <Layers3 aria-hidden="true" />
                </span>
                <DropdownMenu
                  align="end"
                  trigger={
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      className={styles.manageTrigger}
                      aria-label={`管理工作域 ${domain.name || domain.domain_id}`}
                    >
                      <Settings aria-hidden="true" />
                    </Button>
                  }
                  items={[
                    {
                      label: '编辑基本信息',
                      icon: <Pencil aria-hidden="true" />,
                      onSelect: () => setDialogState({ mode: 'edit', domain }),
                    },
                    {
                      label: '域与身份源设置',
                      icon: <ShieldCheck aria-hidden="true" />,
                      onSelect: () =>
                        navigate(`/d/${encodeURIComponent(domain.domain_id)}/settings`),
                    },
                    { type: 'separator' },
                    {
                      label: '删除工作域',
                      icon: <Trash2 aria-hidden="true" />,
                      destructive: true,
                      onSelect: () => setPendingDelete(domain),
                    },
                  ]}
                />
              </div>
              <div className={styles.cardBody}>
                <div className={styles.identityRow}>
                  <button
                    type="button"
                    className={styles.domainTitle}
                    onClick={() => openDomain(domain)}
                  >
                    {domain.name || domain.domain_id}
                  </button>
                  <CopyableId value={domain.domain_id} label="域 ID" />
                </div>
                <p className={styles.description}>{domain.description || '暂未添加工作域说明'}</p>
                <div className={styles.idpSection} aria-label="已配置身份源">
                  <span className={styles.idpLabel}>已配置身份源</span>
                  {(idpsByDomain[domain.domain_id] ?? []).length > 0 ? (
                    <ul className={styles.idpList}>
                      {(idpsByDomain[domain.domain_id] ?? []).map(config => (
                        <li key={config.idp_type}>{getIdpTypeLabel(config.idp_type)}</li>
                      ))}
                    </ul>
                  ) : (
                    <span className={styles.idpEmpty}>暂未配置</span>
                  )}
                </div>
                <button type="button" className={styles.enter} onClick={() => openDomain(domain)}>
                  {nextSection ? `前往${sectionLabels[nextSection]}` : '进入工作域'}
                  <ArrowRight aria-hidden="true" />
                </button>
              </div>
            </article>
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
        onSaved={(domain, mode) => {
          refresh()
          if (mode === 'create') openDomain(domain)
        }}
      />

      <Dialog
        open={pendingDelete !== null}
        onOpenChange={open => !open && !deleting && setPendingDelete(null)}
        closable={!deleting}
        title="删除工作域"
        description={`确定删除“${pendingDelete?.name || pendingDelete?.domain_id || ''}”？域内应用、服务和配置将一并删除，此操作无法撤销。`}
        footer={
          <>
            <Button
              type="button"
              variant="outline"
              disabled={deleting}
              onClick={() => setPendingDelete(null)}
            >
              取消
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={deleting}
              onClick={() => void deleteDomain()}
            >
              {deleting ? <LoaderCircle className={styles.spinner} aria-hidden="true" /> : null}
              删除工作域
            </Button>
          </>
        }
      />
    </section>
  )
}
