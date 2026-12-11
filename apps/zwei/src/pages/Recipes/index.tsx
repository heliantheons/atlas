import { useMemo, useState, type Key } from 'react'
import { Button, Card, Input, Select, Table, Tag, type TagType } from '@heliannuuthus/ui'
import { Pencil, Plus, Search, Trash2 } from 'lucide-react'
import styles from './index.module.scss'

interface Recipe {
  id: string
  title: string
  category: string
  cuisine: string
  difficulty: string
  cookingTime: number
  servings: number
  views: number
  favorites: number
  status: 'published' | 'draft'
  createdAt: string
}

const mockRecipes: Recipe[] = [
  {
    id: '1',
    title: '宫保鸡丁',
    category: '川菜',
    cuisine: '中式',
    difficulty: '中等',
    cookingTime: 30,
    servings: 4,
    views: 1250,
    favorites: 89,
    status: 'published',
    createdAt: '2024-01-15',
  },
  {
    id: '2',
    title: '番茄鸡蛋面',
    category: '面食',
    cuisine: '中式',
    difficulty: '简单',
    cookingTime: 15,
    servings: 2,
    views: 3200,
    favorites: 256,
    status: 'published',
    createdAt: '2024-01-14',
  },
  {
    id: '3',
    title: '红烧肉',
    category: '家常菜',
    cuisine: '中式',
    difficulty: '中等',
    cookingTime: 60,
    servings: 4,
    views: 2100,
    favorites: 178,
    status: 'published',
    createdAt: '2024-01-13',
  },
  {
    id: '4',
    title: '意式番茄意面',
    category: '西餐',
    cuisine: '意式',
    difficulty: '简单',
    cookingTime: 20,
    servings: 2,
    views: 890,
    favorites: 45,
    status: 'draft',
    createdAt: '2024-01-12',
  },
  {
    id: '5',
    title: '日式寿司',
    category: '日料',
    cuisine: '日式',
    difficulty: '困难',
    cookingTime: 45,
    servings: 6,
    views: 1560,
    favorites: 112,
    status: 'published',
    createdAt: '2024-01-11',
  },
]

const categoryOptions = [
  { label: '川菜', value: '川菜' },
  { label: '面食', value: '面食' },
  { label: '家常菜', value: '家常菜' },
  { label: '西餐', value: '西餐' },
  { label: '日料', value: '日料' },
]

const difficultyTagType: Record<string, TagType> = {
  简单: 'success',
  中等: 'warning',
  困难: 'error',
}

export function Recipes() {
  const [selectedRowKeys, setSelectedRowKeys] = useState<Key[]>([])
  const [keyword, setKeyword] = useState('')
  const [category, setCategory] = useState<string | null>(null)

  const filteredRecipes = useMemo(() => {
    const term = keyword.trim().toLowerCase()
    return mockRecipes.filter(recipe => {
      if (category && recipe.category !== category) return false
      if (!term) return true
      return (
        recipe.title.toLowerCase().includes(term) ||
        recipe.category.toLowerCase().includes(term) ||
        recipe.cuisine.toLowerCase().includes(term)
      )
    })
  }, [keyword, category])

  const columns: Table.Column<Recipe>[] = [
    { key: 'id', header: 'ID', accessor: 'id', width: 80 },
    { key: 'title', header: '菜谱名称', accessor: 'title', width: 150 },
    { key: 'category', header: '分类', accessor: 'category', width: 100 },
    { key: 'cuisine', header: '菜系', accessor: 'cuisine', width: 100 },
    {
      key: 'difficulty',
      header: '难度',
      accessor: 'difficulty',
      width: 100,
      render: (_, row) => (
        <Tag type={difficultyTagType[row.difficulty] ?? 'default'}>{row.difficulty}</Tag>
      ),
    },
    {
      key: 'cookingTime',
      header: '烹饪时间',
      accessor: 'cookingTime',
      width: 100,
      render: (_, row) => `${row.cookingTime} 分钟`,
    },
    {
      key: 'servings',
      header: '份量',
      accessor: 'servings',
      width: 90,
      render: (_, row) => `${row.servings} 人份`,
    },
    {
      key: 'views',
      header: '浏览量',
      accessor: 'views',
      width: 100,
      sortable: (a, b) => a.views - b.views,
    },
    {
      key: 'favorites',
      header: '收藏数',
      accessor: 'favorites',
      width: 100,
      sortable: (a, b) => a.favorites - b.favorites,
    },
    {
      key: 'status',
      header: '状态',
      accessor: 'status',
      width: 100,
      render: (_, row) => (
        <Tag type={row.status === 'published' ? 'success' : 'default'}>
          {row.status === 'published' ? '已发布' : '草稿'}
        </Tag>
      ),
    },
    { key: 'createdAt', header: '创建时间', accessor: 'createdAt', width: 120 },
    {
      key: 'action',
      header: '操作',
      width: 150,
      fixed: 'end',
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
          <h2>菜谱管理</h2>
          <div className={styles.controls}>
            <Input
              className={styles.searchInput}
              prefix={<Search aria-hidden="true" />}
              placeholder="搜索菜谱名称"
              value={keyword}
              onChange={event => setKeyword(event.target.value)}
            />
            <div className={styles.selectWrap}>
              <Select
                placeholder="选择分类"
                options={categoryOptions}
                value={category}
                onChange={setCategory}
                clearable
              />
            </div>
            <Button>
              <Plus aria-hidden="true" /> 新建菜谱
            </Button>
          </div>
        </div>
        <Table
          columns={columns}
          data={filteredRecipes}
          rowKey="id"
          selection={{
            value: selectedRowKeys,
            onChange: keys => setSelectedRowKeys(keys),
          }}
          pagination={{
            summary: total => `共 ${total} 条`,
          }}
        />
      </Card>
    </div>
  )
}
