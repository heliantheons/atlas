import { Navigate, Route, Routes } from 'react-router-dom'
import { List } from './List'
import { Detail } from './Detail'

export function ApplicationManagement() {
  return (
    <Routes>
      <Route index element={<List />} />
      <Route path="create" element={<Navigate to=".." replace />} />
      <Route path=":appId" element={<Detail />} />
      <Route path=":appId/edit" element={<Navigate to=".." relative="path" replace />} />
    </Routes>
  )
}
