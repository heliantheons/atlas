import { useMemo, useState } from 'react'
import { Card, Input, Table, Tag } from '@heliannuuthus/ui'
import { Search } from 'lucide-react'
import styles from './index.module.scss'

interface Favorite {
  id: string
  userId: string
  userName: string
  recipeId: string
  recipeTitle: string
  recipeCategory: string
  createdAt: string
}

const mockFavorites: Favorite[] = [
  {
    id: '1',
    userId: 'user001',
    userName: '张三',
    recipeId: '1',
    recipeTitle: '宫保鸡丁',
    recipeCategory: '川菜',
    createdAt: '2024-01-20 14:30:00',
  },
  {
    id: '2',
    userId: 'user002',
    userName: '李四',
    recipeId: '2',
    recipeTitle: '番茄鸡蛋面',
    recipeCategory: '面食',
    createdAt: '2024-01-19 10:15:00',
  },
  {
    id: '3',
    userId: 'user003',
    userName: '王五',
    recipeId: '3',
    recipeTitle: '红烧肉',
    recipeCategory: '家常菜',
    createdAt: '2024-01-19 09:20:00',
  },
  {
    id: '4',
    userId: 'user001',
    userName: '张三',
    recipeId: '5',
    recipeTitle: '日式寿司',
    recipeCategory: '日料',
    createdAt: '2024-01-18 18:45:00',
  },
  {
    id: '5',
    userId: 'user004',
    userName: '赵六',
    recipeId: '2',
    recipeTitle: '番茄鸡蛋面',
    recipeCategory: '面食',
    createdAt: '2024-01-18 11:00:00',
  },
]

export function Favorites() {
  const [keyword, setKeyword] = useState('')

  const filteredFavorites = useMemo(() => {
    const term = keyword.trim().toLowerCase()
    if (!term) return mockFavorites
    return mockFavorites.filter(
      item =>
        item.userName.toLowerCase().includes(term) ||
        item.userId.toLowerCase().includes(term) ||
        item.recipeTitle.toLowerCase().includes(term)
    )
  }, [keyword])

  const columns: Table.Column<Favorite>[] = [
    { key: 'id', header: 'ID', accessor: 'id', width: 80 },
    { key: 'userId', header: '用户ID', accessor: 'userId', width: 100 },
    { key: 'userName', header: '用户名', accessor: 'userName', width: 120 },
    { key: 'recipeId', header: '菜谱ID', accessor: 'recipeId', width: 100 },
    { key: 'recipeTitle', header: '菜谱名称', accessor: 'recipeTitle', width: 150 },
    {
      key: 'recipeCategory',
      header: '分类',
      accessor: 'recipeCategory',
      width: 100,
      render: (_, row) => <Tag>{row.recipeCategory}</Tag>,
    },
    { key: 'createdAt', header: '收藏时间', accessor: 'createdAt', width: 180 },
  ]

  return (
    <div className={styles.container}>
      <Card>
        <div className={styles.header}>
          <h2>收藏管理</h2>
          <Input
            className={styles.searchInput}
            prefix={<Search aria-hidden="true" />}
            placeholder="搜索用户或菜谱"
            value={keyword}
            onChange={event => setKeyword(event.target.value)}
          />
        </div>
        <Table
          columns={columns}
          data={filteredFavorites}
          rowKey="id"
          pagination={{
            summary: total => `共 ${total} 条`,
          }}
        />
      </Card>
    </div>
  )
}
