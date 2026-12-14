import { useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Button, Card, Input, Table, Tabs, Tag } from '@heliannuuthus/ui'
import { Pencil, Plus, Search, Trash2 } from 'lucide-react'
import styles from './index.module.scss'

interface Banner {
  id: string
  title: string
  image: string
  link: string
  order: number
  status: 'active' | 'inactive'
  createdAt: string
}

interface HomeRecipe {
  id: string
  recipeId: string
  recipeTitle: string
  type: 'recommend' | 'hot'
  order: number
  createdAt: string
}

const mockBanners: Banner[] = [
  {
    id: '1',
    title: '冬季暖身菜谱推荐',
    image: 'https://via.placeholder.com/300x120',
    link: '/recipes/1',
    order: 1,
    status: 'active',
    createdAt: '2024-01-15',
  },
  {
    id: '2',
    title: '快手家常菜合集',
    image: 'https://via.placeholder.com/300x120',
    link: '/recipes/2',
    order: 2,
    status: 'active',
    createdAt: '2024-01-14',
  },
]

const mockRecommendRecipes: HomeRecipe[] = [
  {
    id: '1',
    recipeId: '1',
    recipeTitle: '宫保鸡丁',
    type: 'recommend',
    order: 1,
    createdAt: '2024-01-15',
  },
  {
    id: '2',
    recipeId: '2',
    recipeTitle: '番茄鸡蛋面',
    type: 'recommend',
    order: 2,
    createdAt: '2024-01-15',
  },
  {
    id: '3',
    recipeId: '3',
    recipeTitle: '红烧肉',
    type: 'recommend',
    order: 3,
    createdAt: '2024-01-15',
  },
]

const mockHotRecipes: HomeRecipe[] = [
  {
    id: '1',
    recipeId: '2',
    recipeTitle: '番茄鸡蛋面',
    type: 'hot',
    order: 1,
    createdAt: '2024-01-15',
  },
  {
    id: '2',
    recipeId: '1',
    recipeTitle: '宫保鸡丁',
    type: 'hot',
    order: 2,
    createdAt: '2024-01-15',
  },
  {
    id: '3',
    recipeId: '3',
    recipeTitle: '红烧肉',
    type: 'hot',
    order: 3,
    createdAt: '2024-01-15',
  },
]

const resolveTabFromPath = (pathname: string) => {
  const segment = pathname.split('/')[2]
  if (segment === 'banners' || segment === 'recommend' || segment === 'hot') return segment
  return 'banners'
}

export function Home() {
  const location = useLocation()
  const [activeTab, setActiveTab] = useState<string>(() => resolveTabFromPath(location.pathname))
  const [keyword, setKeyword] = useState('')

  const bannerColumns: Table.Column<Banner>[] = useMemo(
    () => [
      { key: 'id', header: 'ID', accessor: 'id', width: 80 },
      { key: 'title', header: '标题', accessor: 'title', width: 160 },
      {
        key: 'image',
        header: '图片',
        accessor: 'image',
        width: 140,
        render: (_, row) => (
          <img src={row.image} alt={row.title} className={styles.bannerPreview} />
        ),
      },
      { key: 'link', header: '链接', accessor: 'link', width: 150 },
      { key: 'order', header: '排序', accessor: 'order', width: 80 },
      {
        key: 'status',
        header: '状态',
        accessor: 'status',
        width: 100,
        render: (_, row) => (
          <Tag type={row.status === 'active' ? 'success' : 'default'}>
            {row.status === 'active' ? '启用' : '禁用'}
          </Tag>
        ),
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

  const recipeColumns: Table.Column<HomeRecipe>[] = useMemo(
    () => [
      { key: 'id', header: 'ID', accessor: 'id', width: 80 },
      { key: 'recipeId', header: '菜谱ID', accessor: 'recipeId', width: 100 },
      { key: 'recipeTitle', header: '菜谱名称', accessor: 'recipeTitle', width: 160 },
      { key: 'order', header: '排序', accessor: 'order', width: 80 },
      { key: 'createdAt', header: '添加时间', accessor: 'createdAt', width: 120 },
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

  const term = keyword.trim().toLowerCase()
  const filteredBanners = term
    ? mockBanners.filter(item => item.title.toLowerCase().includes(term))
    : mockBanners
  const filteredRecommend = term
    ? mockRecommendRecipes.filter(item => item.recipeTitle.toLowerCase().includes(term))
    : mockRecommendRecipes
  const filteredHot = term
    ? mockHotRecipes.filter(item => item.recipeTitle.toLowerCase().includes(term))
    : mockHotRecipes

  const tabItems = [
    {
      value: 'banners',
      label: '轮播图',
      content: (
        <div className={styles.tabPanel}>
          <div className={styles.toolbar}>
            <Input
              className={styles.searchInput}
              prefix={<Search aria-hidden="true" />}
              placeholder="搜索轮播图"
              value={keyword}
              onChange={event => setKeyword(event.target.value)}
            />
            <Button>
              <Plus aria-hidden="true" /> 新建轮播图
            </Button>
          </div>
          <Table
            columns={bannerColumns}
            data={filteredBanners}
            rowKey="id"
            pagination={{ summary: total => `共 ${total} 条` }}
          />
        </div>
      ),
    },
    {
      value: 'recommend',
      label: '推荐菜谱',
      content: (
        <div className={styles.tabPanel}>
          <div className={styles.toolbar}>
            <Input
              className={styles.searchInput}
              prefix={<Search aria-hidden="true" />}
              placeholder="搜索菜谱"
              value={keyword}
              onChange={event => setKeyword(event.target.value)}
            />
            <Button>
              <Plus aria-hidden="true" /> 添加推荐
            </Button>
          </div>
          <Table
            columns={recipeColumns}
            data={filteredRecommend}
            rowKey="id"
            pagination={{ summary: total => `共 ${total} 条` }}
          />
        </div>
      ),
    },
    {
      value: 'hot',
      label: '热门菜谱',
      content: (
        <div className={styles.tabPanel}>
          <div className={styles.toolbar}>
            <Input
              className={styles.searchInput}
              prefix={<Search aria-hidden="true" />}
              placeholder="搜索菜谱"
              value={keyword}
              onChange={event => setKeyword(event.target.value)}
            />
            <Button>
              <Plus aria-hidden="true" /> 添加热门
            </Button>
          </div>
          <Table
            columns={recipeColumns}
            data={filteredHot}
            rowKey="id"
            pagination={{ summary: total => `共 ${total} 条` }}
          />
        </div>
      ),
    },
  ]

  return (
    <div className={styles.container}>
      <Card>
        <h2 className={styles.title}>首页内容管理</h2>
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
