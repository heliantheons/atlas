import { useMemo, useState } from 'react'
import { Card, DateRangePicker, Input, type PickerRangeValue, Table, Tag } from '@heliannuuthus/ui'
import { Search } from 'lucide-react'
import styles from './index.module.scss'

interface HistoryItem {
  id: string
  userId: string
  userName: string
  recipeId: string
  recipeTitle: string
  recipeCategory: string
  viewTime: string
  duration: number
}

const mockHistory: HistoryItem[] = [
  {
    id: '1',
    userId: 'user001',
    userName: '张三',
    recipeId: '1',
    recipeTitle: '宫保鸡丁',
    recipeCategory: '川菜',
    viewTime: '2024-01-20 15:30:00',
    duration: 180,
  },
  {
    id: '2',
    userId: 'user002',
    userName: '李四',
    recipeId: '2',
    recipeTitle: '番茄鸡蛋面',
    recipeCategory: '面食',
    viewTime: '2024-01-20 14:20:00',
    duration: 120,
  },
  {
    id: '3',
    userId: 'user003',
    userName: '王五',
    recipeId: '3',
    recipeTitle: '红烧肉',
    recipeCategory: '家常菜',
    viewTime: '2024-01-20 13:15:00',
    duration: 240,
  },
  {
    id: '4',
    userId: 'user001',
    userName: '张三',
    recipeId: '5',
    recipeTitle: '日式寿司',
    recipeCategory: '日料',
    viewTime: '2024-01-19 16:45:00',
    duration: 300,
  },
  {
    id: '5',
    userId: 'user004',
    userName: '赵六',
    recipeId: '2',
    recipeTitle: '番茄鸡蛋面',
    recipeCategory: '面食',
    viewTime: '2024-01-19 11:00:00',
    duration: 90,
  },
]

const parseTimestamp = (value: string) => new Date(value.replace(' ', 'T')).getTime()

export function History() {
  const [keyword, setKeyword] = useState('')
  const [dateRange, setDateRange] = useState<PickerRangeValue<Date> | undefined>(undefined)

  const filteredHistory = useMemo(() => {
    const term = keyword.trim().toLowerCase()
    const [start, end] = dateRange ?? [undefined, undefined]
    const startMs = start
      ? new Date(start.getFullYear(), start.getMonth(), start.getDate()).getTime()
      : null
    const endMs = end
      ? new Date(end.getFullYear(), end.getMonth(), end.getDate(), 23, 59, 59, 999).getTime()
      : null

    return mockHistory.filter(item => {
      const ts = parseTimestamp(item.viewTime)
      if (startMs !== null && ts < startMs) return false
      if (endMs !== null && ts > endMs) return false
      if (!term) return true
      return (
        item.userName.toLowerCase().includes(term) ||
        item.userId.toLowerCase().includes(term) ||
        item.recipeTitle.toLowerCase().includes(term)
      )
    })
  }, [keyword, dateRange])

  const columns: Table.Column<HistoryItem>[] = [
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
    {
      key: 'viewTime',
      header: '浏览时间',
      accessor: 'viewTime',
      width: 180,
      sortable: (a, b) => parseTimestamp(a.viewTime) - parseTimestamp(b.viewTime),
    },
    {
      key: 'duration',
      header: '停留时长',
      accessor: 'duration',
      width: 120,
      render: (_, row) => `${Math.floor(row.duration / 60)} 分 ${row.duration % 60} 秒`,
      sortable: (a, b) => a.duration - b.duration,
    },
  ]

  return (
    <div className={styles.container}>
      <Card>
        <div className={styles.header}>
          <h2>浏览历史</h2>
          <div className={styles.controls}>
            <DateRangePicker value={dateRange} onChange={setDateRange} placeholder="选择日期范围" />
            <Input
              className={styles.searchInput}
              prefix={<Search aria-hidden="true" />}
              placeholder="搜索用户或菜谱"
              value={keyword}
              onChange={event => setKeyword(event.target.value)}
            />
          </div>
        </div>
        <Table
          columns={columns}
          data={filteredHistory}
          rowKey="id"
          pagination={{
            summary: total => `共 ${total} 条`,
          }}
        />
      </Card>
    </div>
  )
}
