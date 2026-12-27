import { lazy, Suspense } from 'react'
import { Routes, Route } from 'react-router-dom'
import { BrandLoader } from '@atlas/ui/brand-loader'
import { List } from './List'
import { Create } from './Create'
import { Detail } from './Detail'
import { Edit } from './Edit'

const RelationshipManagement = lazy(() =>
  import('@/pages/RelationshipManagement').then(module => ({
    default: module.RelationshipManagement,
  }))
)

export function ServiceManagement() {
  return (
    <Routes>
      <Route index element={<List />} />
      <Route path="create" element={<Create />} />
      <Route path=":serviceId" element={<Detail />} />
      <Route path=":serviceId/edit" element={<Edit />} />
      <Route
        path=":serviceId/relationships/*"
        element={
          <Suspense
            fallback={
              <div className="flex min-h-56 items-center justify-center">
                <BrandLoader brand="hermes" size="sm" ariaLabel="正在加载关系管理" />
              </div>
            }
          >
            <RelationshipManagement />
          </Suspense>
        }
      />
    </Routes>
  )
}
