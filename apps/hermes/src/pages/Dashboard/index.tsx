import { useMemo } from 'react'
import { Alert, Button, Empty, Skeleton } from '@heliannuuthus/ui'
import { AppWindow, ArrowRight, Plus, Server, Settings, ShieldCheck, Users } from 'lucide-react'
import { useRequest } from 'ahooks'
import { formatDateTime, isExpiringSoon } from '@atlas/shared'
import { CopyableId } from '@atlas/ui/copyable-id'
import { getIdpTypeLabel } from '@/constants/idp'
import { useAppNavigate, useDomainId } from '@/contexts/DomainContext'
import { applicationApi, domainApi, groupApi, relationshipApi, serviceApi } from '@/services'
import type { Application, Group, Relationship, Service } from '@/types'
import styles from './index.module.scss'

type ResourceKind = 'application' | 'service' | 'group' | 'relationship'

interface ActivityRecord {
  id: string
  kind: ResourceKind
  name: string
  time: string
}

const activityLabels: Record<ResourceKind, string> = {
  application: '应用',
  service: '服务',
  group: '用户组',
  relationship: '授权',
}

const activityIcons: Record<ResourceKind, React.ReactNode> = {
  application: <AppWindow />,
  service: <Server />,
  group: <Users />,
  relationship: <ShieldCheck />,
}

function toActivityRecords(
  applications: Application[],
  services: Service[],
  groups: Group[],
  relationships: Relationship[]
) {
  const records: ActivityRecord[] = [
    ...applications.map(item => ({
      id: `app:${item.app_id}`,
      kind: 'application' as const,
      name: item.name || item.app_id,
      time: item.updated_at,
    })),
    ...services.map(item => ({
      id: `service:${item.service_id}`,
      kind: 'service' as const,
      name: item.name || item.service_id,
      time: item.updated_at,
    })),
    ...groups.map(item => ({
      id: `group:${item.group_id}`,
      kind: 'group' as const,
      name: item.name || item.group_id,
      time: item.updated_at,
    })),
    ...relationships.map((item, index) => ({
      id: `relation:${item.service_id}:${item.subject_id}:${item.object_id}:${index}`,
      kind: 'relationship' as const,
      name: `${item.subject_id} → ${item.object_id}`,
      time: item.created_at,
    })),
  ]

  return records
    .filter(record => Boolean(record.time))
    .sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime())
    .slice(0, 6)
}

export function Dashboard() {
  const domainId = useDomainId()
  const navigate = useAppNavigate()

  const { data, loading, error, refresh } = useRequest(
    async () => {
      const [domain, idpConfigs, servicesPage, applicationsPage] = await Promise.all([
        domainApi.getDetail(domainId!),
        domainApi.getIDPConfigs(domainId!).catch(() => []),
        serviceApi.getList(domainId!, undefined, { size: 100 }),
        applicationApi.getList(domainId!, undefined, { size: 100 }),
      ])
      const servicesData = servicesPage.items
      const applicationsData = applicationsPage.items
      const scopedServiceIds = servicesData.slice(0, 12).map(service => service.service_id)
      const [groupPages, relationshipPages] = await Promise.all([
        Promise.all(
          scopedServiceIds.map(serviceId =>
            groupApi.getList({ service_id: serviceId }, { size: 50 })
          )
        ),
        Promise.all(
          scopedServiceIds.map(serviceId =>
            relationshipApi.getList({ service_id: serviceId }, { size: 50 })
          )
        ),
      ])

      return {
        domain,
        idpConfigs,
        services: servicesData,
        applications: applicationsData,
        groups: groupPages.flatMap(page => page.items),
        relationships: relationshipPages.flatMap(page => page.items),
        hasMoreServices: Boolean(servicesPage.next),
        hasMoreApplications: Boolean(applicationsPage.next),
        hasMoreGroups:
          servicesData.length > scopedServiceIds.length ||
          groupPages.some(page => Boolean(page.next)),
        hasMoreRelationships:
          servicesData.length > scopedServiceIds.length ||
          relationshipPages.some(page => Boolean(page.next)),
      }
    },
    { ready: Boolean(domainId), refreshDeps: [domainId] }
  )

  const viewModel = useMemo(() => {
    const services = data?.services ?? []
    const applications = data?.applications ?? []
    const groups = data?.groups ?? []
    const relationships = data?.relationships ?? []

    return {
      services,
      applications,
      groups,
      relationships,
      expiringRelations: relationships.filter(
        relation => relation.expires_at && isExpiringSoon(relation.expires_at)
      ).length,
      activities: toActivityRecords(applications, services, groups, relationships),
    }
  }, [data])

  const metrics = [
    {
      label: '应用',
      value: `${viewModel.applications.length}${data?.hasMoreApplications ? '+' : ''}`,
      note: '当前工作域的客户端',
      path: 'applications',
    },
    {
      label: '服务',
      value: `${viewModel.services.length}${data?.hasMoreServices ? '+' : ''}`,
      note: '受保护的资源服务',
      path: 'services',
    },
    {
      label: '用户组',
      value: `${viewModel.groups.length}${data?.hasMoreGroups ? '+' : ''}`,
      note: '服务内的用户组织',
      path: 'groups',
    },
    {
      label: '授权关系',
      value: `${viewModel.relationships.length}${data?.hasMoreRelationships ? '+' : ''}`,
      note: `${viewModel.expiringRelations} 条临近到期`,
      path: 'relationships',
    },
  ]

  return (
    <section className={styles.dashboard} aria-labelledby="domain-overview-title">
      <header className={styles.pageHeader}>
        <div>
          <h1 id="domain-overview-title">域概览</h1>
          <p>{data?.domain.name || domainId} · 应用、服务与访问权限</p>
        </div>
        <div className={styles.headerActions}>
          <Button variant="outline" onClick={() => navigate('settings')}>
            <Settings aria-hidden="true" />
            域与身份源
          </Button>
          <Button onClick={() => navigate('applications/create')}>
            <Plus aria-hidden="true" />
            创建应用
          </Button>
        </div>
      </header>
      {error ? (
        <Alert
          variant="error"
          title="运营数据暂不可用"
          description="请检查服务连接后重试。"
          action={
            <Button variant="outline" onClick={refresh}>
              重新加载
            </Button>
          }
        />
      ) : null}
      <section className={styles.domainSummary} aria-label="当前工作域信息">
        <div className={styles.domainMeta}>
          <div className={styles.domainTitleRow}>
            <h2>{data?.domain.name || domainId}</h2>
            <CopyableId value={domainId!} label="域 ID" />
          </div>
          <p>{data?.domain.description || '暂未添加工作域描述。'}</p>
        </div>
        <div className={styles.domainIdps}>
          <span className={styles.domainIdpLabel}>
            已启用身份源（{loading ? '…' : (data?.idpConfigs.length ?? 0)}）
          </span>
          {loading ? (
            <Skeleton className="h-7 w-48" />
          ) : data?.idpConfigs.length ? (
            <ul className={styles.domainIdpList}>
              {data.idpConfigs.map(config => (
                <li key={config.idp_type} title={`${config.idp_type} · ${config.t_app_id}`}>
                  <span>{getIdpTypeLabel(config.idp_type)}</span>
                  <code>{config.idp_type}</code>
                </li>
              ))}
            </ul>
          ) : (
            <span className={styles.domainIdpEmpty}>
              尚未配置身份源，前往「域与身份源」添加后应用才可选用。
            </span>
          )}
        </div>
      </section>
      <div className={styles.metrics} aria-label="资源统计">
        {metrics.map(metric => (
          <button
            key={metric.label}
            type="button"
            className={styles.metric}
            onClick={() => navigate(metric.path)}
          >
            <span>{metric.label}</span>
            <strong>{loading || error ? '—' : metric.value}</strong>
            <small>{metric.note}</small>
            <ArrowRight aria-hidden="true" />
          </button>
        ))}
      </div>
      <div className={styles.resourceGrid}>
        {[
          {
            title: '应用',
            path: 'applications',
            rows: viewModel.applications.map(app => ({ id: app.app_id, name: app.name })),
          },
          {
            title: '服务',
            path: 'services',
            rows: viewModel.services.map(service => ({
              id: service.service_id,
              name: service.name,
            })),
          },
        ].map(group => (
          <section key={group.path} className={styles.panel} aria-label={group.title}>
            <header className={styles.panelHeader}>
              <h2>{group.title}</h2>
              <Button variant="ghost" size="sm" onClick={() => navigate(group.path)}>
                查看全部 <ArrowRight />
              </Button>
            </header>
            {loading ? (
              <div className={styles.loading}>
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            ) : error ? (
              <p className={styles.empty}>数据暂不可用</p>
            ) : group.rows.length ? (
              <div className={styles.resourceRows}>
                {group.rows.slice(0, 5).map(row => (
                  <div key={row.id} className={styles.resourceRow}>
                    <span className={styles.resourceIcon}>
                      {group.path === 'applications' ? <AppWindow /> : <Server />}
                    </span>
                    <div className={styles.resourceIdentity}>
                      <button
                        type="button"
                        className={styles.resourceName}
                        onClick={() => navigate(`${group.path}/${encodeURIComponent(row.id)}`)}
                      >
                        {row.name || row.id}
                      </button>
                      <CopyableId
                        value={row.id}
                        label={group.path === 'applications' ? '应用 ID' : '服务 ID'}
                      />
                    </div>
                    <button
                      type="button"
                      className={styles.resourceArrow}
                      aria-label={`进入 ${row.name || row.id}`}
                      onClick={() => navigate(`${group.path}/${encodeURIComponent(row.id)}`)}
                    >
                      <ArrowRight aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className={styles.empty}>还没有{group.title}</p>
            )}
          </section>
        ))}
      </div>
      <section className={styles.panel} aria-labelledby="activity-title">
        <header className={styles.panelHeader}>
          <h2 id="activity-title">最近更新</h2>
          <span>按资源更新时间汇总</span>
        </header>
        {loading ? (
          <div className={styles.loading}>
            <Skeleton className="h-12 w-full" />
          </div>
        ) : error ? (
          <p className={styles.empty}>数据暂不可用</p>
        ) : viewModel.activities.length ? (
          <div className={styles.activities}>
            {viewModel.activities.map(activity => (
              <div key={activity.id} className={styles.activity}>
                <span className={styles.resourceIcon}>{activityIcons[activity.kind]}</span>
                <span className={styles.activityName}>{activity.name}</span>
                <span className={styles.activityKind}>{activityLabels[activity.kind]}</span>
                <time dateTime={activity.time}>{formatDateTime(activity.time)}</time>
              </div>
            ))}
          </div>
        ) : (
          <Empty title="暂无资源更新" description="创建或更新资源后会显示在这里。" />
        )}
      </section>
    </section>
  )
}
