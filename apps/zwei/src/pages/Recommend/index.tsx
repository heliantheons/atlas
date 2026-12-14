import { useMemo, useState } from 'react'
import { Button, Card, Input, Select, Table, Tag, type TagType } from '@heliannuuthus/ui'
import { Eye, Search } from 'lucide-react'
import styles from './index.module.scss'

interface RecommendLog {
  id: string
  userId: string
  userName: string
  recipeId: string
  recipeTitle: string
  score: number
  reason: string
  createdAt: string
}

const mockRecommendLogs: RecommendLog[] = [
  {
    id: '1',
    userId: 'user001',
    userName: '张三',
    recipeId: '1',
    recipeTitle: '宫保鸡丁',
    score: 0.95,
    reason: '基于用户历史偏好和当前场景推荐',
    createdAt: '2024-01-20 15:30:00',
  },
  {
    id: '2',
    userId: 'user002',
    userName: '李四',
    recipeId: '2',
    recipeTitle: '番茄鸡蛋面',
    score: 0.88,
    reason: '符合用户口味偏好（清淡）',
    createdAt: '2024-01-20 14:20:00',
  },
  {
    id: '3',
    userId: 'user003',
    userName: '王五',
    recipeId: '3',
    recipeTitle: '红烧肉',
    score: 0.92,
    reason: '基于相似用户行为推荐',
    createdAt: '2024-01-20 13:15:00',
  },
  {
    id: '4',
    userId: 'user001',
    userName: '张三',
    recipeId: '5',
    recipeTitle: '日式寿司',
    score: 0.76,
    reason: '探索性推荐，扩展用户兴趣',
    createdAt: '2024-01-19 16:45:00',
  },
]

const scoreRangeOptions = [
  { label: '高分推荐 (≥0.9)', value: 'high' },
  { label: '中等推荐 (0.8-0.9)', value: 'medium' },
  { label: '低分推荐 (<0.8)', value: 'low' },
]

export function Recommend() {
  const [keyword, setKeyword] = useState('')
  const [scoreRange, setScoreRange] = useState<string | null>(null)

  const filteredLogs = useMemo(() => {
    const term = keyword.trim().toLowerCase()
    return mockRecommendLogs.filter(item => {
      if (scoreRange === 'high' && item.score < 0.9) return false
      if (scoreRange === 'medium' && (item.score < 0.8 || item.score >= 0.9)) return false
      if (scoreRange === 'low' && item.score >= 0.8) return false
      if (!term) return true
      return (
        item.userName.toLowerCase().includes(term) ||
        item.userId.toLowerCase().includes(term) ||
        item.recipeTitle.toLowerCase().includes(term)
      )
    })
  }, [keyword, scoreRange])

  const columns: Table.Column<RecommendLog>[] = [
    { key: 'id', header: 'ID', accessor: 'id', width: 80 },
    { key: 'userId', header: '用户ID', accessor: 'userId', width: 100 },
    { key: 'userName', header: '用户名', accessor: 'userName', width: 120 },
    { key: 'recipeId', header: '菜谱ID', accessor: 'recipeId', width: 100 },
    { key: 'recipeTitle', header: '菜谱名称', accessor: 'recipeTitle', width: 150 },
    {
      key: 'score',
      header: '推荐分数',
      accessor: 'score',
      width: 120,
      render: (_, row) => {
        const type: TagType =
          row.score >= 0.9 ? 'success' : row.score >= 0.8 ? 'warning' : 'default'
        return <Tag type={type}>{row.score.toFixed(2)}</Tag>
      },
      sortable: (a, b) => a.score - b.score,
    },
    { key: 'reason', header: '推荐理由', accessor: 'reason', width: 250 },
    { key: 'createdAt', header: '推荐时间', accessor: 'createdAt', width: 180 },
    {
      key: 'action',
      header: '操作',
      width: 110,
      render: () => (
        <Button variant="ghost" size="sm">
          <Eye aria-hidden="true" /> 查看详情
        </Button>
      ),
    },
  ]

  return (
    <div className={styles.container}>
      <Card>
        <div className={styles.header}>
          <h2>推荐系统</h2>
          <div className={styles.controls}>
            <Input
              className={styles.searchInput}
              prefix={<Search aria-hidden="true" />}
              placeholder="搜索用户或菜谱"
              value={keyword}
              onChange={event => setKeyword(event.target.value)}
            />
            <div className={styles.selectWrap}>
              <Select
                placeholder="选择分数范围"
                options={scoreRangeOptions}
                value={scoreRange}
                onChange={setScoreRange}
                clearable
              />
            </div>
          </div>
        </div>
        <Table
          columns={columns}
          data={filteredLogs}
          rowKey="id"
          pagination={{
            summary: total => `共 ${total} 条`,
          }}
        />
      </Card>
    </div>
  )
}
