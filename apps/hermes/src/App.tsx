import { BrowserRouter } from 'react-router-dom'
import { AuthGuard, AuthProvider, ErrorBoundary } from '@atlas/shared'
import { BrandLoader } from '@atlas/ui/brand-loader'
import { AppRoutes } from './routes'

function App() {
  return (
    <BrowserRouter>
      <ErrorBoundary>
        <AuthProvider>
          <AuthGuard loadingFallback={<BrandLoader brand="hermes" />}>
            <AppRoutes />
          </AuthGuard>
        </AuthProvider>
      </ErrorBoundary>
    </BrowserRouter>
  )
}

export default App
