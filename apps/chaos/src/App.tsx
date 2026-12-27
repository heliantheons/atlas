import { BrowserRouter } from 'react-router-dom'
import { AuthGuard, AuthProvider, ErrorBoundary } from '@atlas/shared'
import { AegisLoader } from '@atlas/ui/aegis-loader'
import { AppRoutes } from './routes'

function App() {
  return (
    <BrowserRouter>
      <ErrorBoundary>
        <AuthProvider>
          <AuthGuard loadingFallback={<AegisLoader />}>
            <AppRoutes />
          </AuthGuard>
        </AuthProvider>
      </ErrorBoundary>
    </BrowserRouter>
  )
}

export default App
