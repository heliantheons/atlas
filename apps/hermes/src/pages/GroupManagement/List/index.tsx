import { useRequest } from 'ahooks'
import { Eye, Pencil, Plus, Users } from 'lucide-react'
import { Alert, Button, Card, Empty, Spinner, Table } from '@heliannuuthus/ui'
import { CopyableId } from '@atlas/ui/copyable-id'
import { useAppNavigate, useDomainId } from '@/contexts/DomainContext'
import { groupApi, serviceApi } from '@/services'
import type { Group } from '@/types'
import { collectCursorPages, collectScopedCursorPages } from '@/utils/pagination'
import styles from './index.module.scss'

export function List() {
  const navigate = useAppNavigate()
  const domainId = useDomainId()
  const { data, loading, error, refresh } = useRequest(
    async () => {
      const services = await collectCursorPages(token =>
        serviceApi.getList(domainId!, undefined, { token, size: 100 })
      )
      return collectScopedCursorPages(
        services.map(service => service.service_id),
        (serviceId, token) => groupApi.getList({ service_id: serviceId }, { token, size: 100 })
      )
    },
    { ready: Boolean(domainId), refreshDeps: [domainId] }
  )
  const groups = data ?? []
  const columns: Table.Column<Group>[] = [
    {
      key: 'group',
      header: '用户组',
      render: (_value, group) => (
        <div className="grid gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium">{group.name || group.group_id}</span>
            <CopyableId value={group.group_id} label="组 ID" />
            <CopyableId value={group.service_id} label="服务 ID" prefix="服务" />
          </div>
          <span className="text-xs text-muted-foreground">{group.description || '暂无描述'}</span>
        </div>
      ),
    },
    {
      key: 'action',
      header: '操作',
      width: 170,
      render: (_value, group) => (
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" onClick={() => navigate(`/groups/${group.group_id}`)}>
            <Eye />
            查看
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate(`/groups/${group.group_id}/edit`)}
          >
            <Pencil />
            编辑
          </Button>
        </div>
      ),
    },
  ]
  const create = (
    <Button onClick={() => navigate('/groups/create')}>
      <Plus />
      创建组
    </Button>
  )
  return (
    <div className={styles.container}>
      <Card
        header={{
          title: '组',
          description: '组用于聚合用户或身份，并作为关系中的主体或对象。',
          action: create,
        }}
      >
        {error ? (
          <Alert
            variant="warning"
            className="mb-4"
            title="用户组暂时无法加载"
            description="请确认 Hermes 管理接口可用后重试。"
            action={
              <Button variant="outline" size="sm" onClick={refresh}>
                重新加载
              </Button>
            }
          />
        ) : null}
        {loading ? (
          <div className="flex min-h-40 items-center justify-center">
            <Spinner />
          </div>
        ) : groups.length ? (
          <Table columns={columns} data={groups} rowKey="group_id" pagination={false} />
        ) : (
          <Empty title="暂无组数据" icon={<Users className="size-8" />} actions={create} />
        )}
      </Card>
    </div>
  )
}
