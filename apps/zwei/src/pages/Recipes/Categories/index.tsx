import { useMemo, useState } from 'react'
import { Button, Card, Input, Table, Tag } from '@heliannuuthus/ui'
import { Pencil, Plus, Search, Trash2 } from 'lucide-react'
import styles from './index.module.scss'

interface Category {
  id: string
  name: string
  description: string
  recipeCount: number
  order: number
  createdAt: string
}

const mockCategories: Category[] = [
  {
    id: '1',
    name: '川菜',
    description: '四川菜系，以麻辣著称',
    recipeCount: 156,
    order: 1,
    createdAt: '2024-01-10',
  },
  {
    id: '2',
    name: '粤菜',
    description: '广东菜系，清淡鲜美',
    recipeCount: 98,
    order: 2,
    createdAt: '2024-01-10',
  },
  {
    id: '3',
    name: '面食',
    description: '各类面条、包子、饺子等',
    recipeCount: 87,
    order: 3,
    createdAt: '2024-01-10',
  },
  {
    id: '4',
    name: '家常菜',
    description: '日常家庭烹饪菜品',
    recipeCount: 234,
    order: 4,
    createdAt: '2024-01-10',
  },
  {
    id: '5',
    name: '西餐',
    description: '西方料理',
    recipeCount: 65,
    order: 5,
    createdAt: '2024-01-10',
  },
]

export function Categories() {
  const [keyword, setKeyword] = useState('')

  const filteredCategories = useMemo(() => {
    const term = keyword.trim().toLowerCase()
    if (!term) return mockCategories
    return mockCategories.filter(
      item =>
        item.name.toLowerCase().includes(term) || item.description.toLowerCase().includes(term)
    )
  }, [keyword])

  const columns: Table.Column<Category>[] = [
    { key: 'id', header: 'ID', accessor: 'id', width: 80 },
    { key: 'name', header: '分类名称', accessor: 'name', width: 150 },
    { key: 'description', header: '描述', accessor: 'description', width: 220 },
    {
      key: 'recipeCount',
      header: '菜谱数量',
      accessor: 'recipeCount',
      width: 120,
      render: (_, row) => <Tag type="info">{row.recipeCount}</Tag>,
      sortable: (a, b) => a.recipeCount - b.recipeCount,
    },
    { key: 'order', header: '排序', accessor: 'order', width: 80 },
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
  ]

  return (
    <div className={styles.container}>
      <Card>
        <div className={styles.header}>
          <h2>分类管理</h2>
          <div className={styles.controls}>
            <Input
              className={styles.searchInput}
              prefix={<Search aria-hidden="true" />}
              placeholder="搜索分类"
              value={keyword}
              onChange={event => setKeyword(event.target.value)}
            />
            <Button>
              <Plus aria-hidden="true" /> 新建分类
            </Button>
          </div>
        </div>
        <Table
          columns={columns}
          data={filteredCategories}
          rowKey="id"
          pagination={{
            summary: total => `共 ${total} 条`,
          }}
        />
      </Card>
    </div>
  )
}
