import { useMemo, useState } from 'react'
import { useRequest } from 'ahooks'
import { Check, ChevronsUpDown, LayoutGrid, Layers3, Settings } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Button, Popover, Spinner, Tooltip, toast } from '@heliannuuthus/ui'
import { domainApi } from '@/services'
import type { Domain } from '@/types'
import styles from './index.module.scss'

interface DomainSwitcherProps {
  currentDomainId: string
}

export function DomainSwitcher({ currentDomainId }: DomainSwitcherProps) {
  const location = useLocation()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const { data: domains = [], loading } = useRequest(domainApi.getList, {
    onError: error => toast.error(error.message || '域列表加载失败'),
  })

  const currentDomain = useMemo(
    () => domains.find(domain => domain.domain_id === currentDomainId),
    [currentDomainId, domains]
  )

  const getDomainPath = (domainId: string) => {
    const currentPrefix = `/d/${encodeURIComponent(currentDomainId)}`
    const suffix = location.pathname.startsWith(currentPrefix)
      ? location.pathname.slice(currentPrefix.length)
      : ''
    return `/d/${encodeURIComponent(domainId)}${suffix}${location.search}`
  }

  const switchDomain = (domain: Domain) => {
    navigate(getDomainPath(domain.domain_id))
    setOpen(false)
  }

  const openDomainSettings = (domain: Domain) => {
    setOpen(false)
    navigate(`/d/${encodeURIComponent(domain.domain_id)}/settings`)
  }

  const openDomainManagement = () => {
    setOpen(false)
    navigate('/')
  }

  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      align="start"
      classes={{ content: styles.menu }}
      trigger={
        <Button
          type="button"
          variant="ghost"
          className={styles.trigger}
          aria-label={`当前工作域：${currentDomain?.name ?? currentDomainId}，切换工作域`}
        >
          <Layers3 className={styles.triggerIcon} aria-hidden="true" />
          <span className={styles.triggerName}>{currentDomain?.name ?? currentDomainId}</span>
          <ChevronsUpDown className={styles.chevron} aria-hidden="true" />
        </Button>
      }
      content={
        <div className={styles.panel}>
          <div className={styles.sectionLabel}>
            {loading ? '正在加载工作域…' : `切换工作域 · ${domains.length}`}
          </div>

          {loading ? (
            <div className={styles.stateRow}>
              <Spinner size="sm" aria-hidden="true" />
              <span>正在加载工作域…</span>
            </div>
          ) : domains.length === 0 ? (
            <div className={styles.stateRow}>暂无可用工作域</div>
          ) : (
            <div className={styles.list} role="list">
              {domains.map(domain => {
                const isCurrent = domain.domain_id === currentDomainId
                const label = domain.name || domain.domain_id
                return (
                  <div
                    key={domain.domain_id}
                    className={styles.domainRow}
                    data-current={isCurrent}
                    role="listitem"
                  >
                    <button
                      type="button"
                      className={styles.domainSelect}
                      onClick={() => switchDomain(domain)}
                    >
                      <Layers3 className={styles.optionIcon} aria-hidden="true" />
                      <span className={styles.optionCopy}>
                        <span className={styles.optionName}>{label}</span>
                        <code className={styles.optionId}>{domain.domain_id}</code>
                      </span>
                      {isCurrent ? (
                        <Check className={styles.currentIcon} aria-hidden="true" />
                      ) : null}
                    </button>
                    <Tooltip content={`管理 ${label}`}>
                      <button
                        type="button"
                        className={styles.gearButton}
                        aria-label={`管理工作域 ${label}`}
                        onClick={() => openDomainSettings(domain)}
                      >
                        <Settings aria-hidden="true" />
                      </button>
                    </Tooltip>
                  </div>
                )
              })}
            </div>
          )}

          <div className={styles.separator} role="separator" />
          <button type="button" className={styles.footerAction} onClick={openDomainManagement}>
            <LayoutGrid aria-hidden="true" />
            <span>域管理</span>
          </button>
        </div>
      }
    />
  )
}
