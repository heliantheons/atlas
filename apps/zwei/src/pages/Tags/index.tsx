import { useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Button, Card, Input, Table, Tabs } from '@heliannuuthus/ui'
import { Pencil, Plus, Search, Trash2 } from 'lucide-react'
import styles from './index.module.scss'

interface TagItem {
  id: string
  name: string
  type: string
  usageCount: number
  createdAt: string
}

const mockTags: Record<string, TagItem[]> = {
  cuisine: [
    { id: '1', name: '川菜', type: 'cuisine', usageCount: 156, createdAt: '2024-01-10' },
    { id: '2', name: '粤菜', type: 'cuisine', usageCount: 98, createdAt: '2024-01-10' },
    { id: '3', name: '湘菜', type: 'cuisine', usageCount: 87, createdAt: '2024-01-10' },
    { id: '4', name: '鲁菜', type: 'cuisine', usageCount: 65, createdAt: '2024-01-10' },
    { id: '5', name: '苏菜', type: 'cuisine', usageCount: 54, createdAt: '2024-01-10' },
  ],
  flavor: [
    { id: '1', name: '麻辣', type: 'flavor', usageCount: 234, createdAt: '2024-01-10' },
    { id: '2', name: '酸甜', type: 'flavor', usageCount: 189, createdAt: '2024-01-10' },
    { id: '3', name: '清淡', type: 'flavor', usageCount: 167, createdAt: '2024-01-10' },
    { id: '4', name: '香辣', type: 'flavor', usageCount: 145, createdAt: '2024-01-10' },
    { id: '5', name: '咸鲜', type: 'flavor', usageCount: 132, createdAt: '2024-01-10' },
  ],
  scene: [
    { id: '1', name: '早餐', type: 'scene', usageCount: 312, createdAt: '2024-01-10' },
    { id: '2', name: '午餐', type: 'scene', usageCount: 298, createdAt: '2024-01-10' },
    { id: '3', name: '晚餐', type: 'scene', usageCount: 287, createdAt: '2024-01-10' },
    { id: '4', name: '夜宵', type: 'scene', usageCount: 156, createdAt: '2024-01-10' },
    { id: '5', name: '下午茶', type: 'scene', usageCount: 98, createdAt: '2024-01-10' },
  ],
  taboo: [
    { id: '1', name: '素食', type: 'taboo', usageCount: 0, createdAt: '2024-01-10' },
    { id: '2', name: '无麸质', type: 'taboo', usageCount: 0, createdAt: '2024-01-10' },
    { id: '3', name: '无乳制品', type: 'taboo', usageCount: 0, createdAt: '2024-01-10' },
    { id: '4', name: '无坚果', type: 'taboo', usageCount: 0, createdAt: '2024-01-10' },
    { id: '5', name: '低糖', type: 'taboo', usageCount: 0, createdAt: '2024-01-10' },
  ],
}

const TAB_CONFIG = [
  { value: 'cuisine', label: '菜系标签', searchPlaceholder: '搜索标签', createLabel: '新建标签' },
  { value: 'flavor', label: '口味标签', searchPlaceholder: '搜索标签', createLabel: '新建标签' },
  { value: 'scene', label: '场景标签', searchPlaceholder: '搜索标签', createLabel: '新建标签' },
  { value: 'taboo', label: '禁忌选项', searchPlaceholder: '搜索选项', createLabel: '新建选项' },
] as const

const resolveTabFromPath = (pathname: string) => {
  const segment = pathname.split('/')[2]
  if (segment && segment in mockTags) return segment
  return 'cuisine'
}

export function Tags() {
  const location = useLocation()
  const [activeTab, setActiveTab] = useState<string>(() => resolveTabFromPath(location.pathname))
  const [keyword, setKeyword] = useState('')

  const columns: Table.Column<TagItem>[] = useMemo(
    () => [
      { key: 'id', header: 'ID', accessor: 'id', width: 80 },
      { key: 'name', header: '标签名称', accessor: 'name', width: 150 },
      {
        key: 'usageCount',
        header: '使用次数',
        accessor: 'usageCount',
        width: 120,
        sortable: (a, b) => a.usageCount - b.usageCount,
      },
      { key: 'createdAt', header: '创建时间', accessor: 'createdAt', width: 120 },
      {
        key: 'action',
        header: '操作',
        width: 150,
        render: () => (
          <div className={styles.rowActions}>
            <Button variant="ghost" size="sm">
              <Pencil aria-hidden="true" /> 编辑
            </Button>
            <Button variant="ghost" size="sm" className={styles.dangerBtn}>
              <Trash2 aria-hidden="true" /> 删除
            </Button>
          </div>
        ),
      },
    ],
    []
  )

  const tabItems = TAB_CONFIG.map(tab => {
    const term = keyword.trim().toLowerCase()
    const rows = (mockTags[tab.value] ?? []).filter(item =>
      term ? item.name.toLowerCase().includes(term) : true
    )

    return {
      value: tab.value,
      label: tab.label,
      content: (
        <div className={styles.tabPanel}>
          <div className={styles.toolbar}>
            <Input
              className={styles.searchInput}
              prefix={<Search aria-hidden="true" />}
              placeholder={tab.searchPlaceholder}
              value={keyword}
              onChange={event => setKeyword(event.target.value)}
            />
            <Button>
              <Plus aria-hidden="true" /> {tab.createLabel}
            </Button>
          </div>
          <Table
            columns={columns}
            data={rows}
            rowKey="id"
            pagination={{ summary: total => `共 ${total} 条` }}
          />
        </div>
      ),
    }
  })

  return (
    <div className={styles.container}>
      <Card>
        <h2 className={styles.title}>标签管理</h2>
        <Tabs
          value={activeTab}
          items={tabItems}
          onChange={value => {
            if (value) {
              setActiveTab(value)
              setKeyword('')
            }
          }}
        />
      </Card>
    </div>
  )
}
