import React from 'react'
import ReactDOM from 'react-dom/client'
import { configureAudiences, defaultScopeString } from '@atlas/shared'
import { Provider, Toast } from '@heliannuuthus/ui'
import '@heliannuuthus/ui/styles.css'
import { workbenchTheme } from '@atlas/ui/workbench-theme'
import '@atlas/shared/styles/workbench.scss'
import './tailwind.css'
import App from './App'
import './index.scss'

configureAudiences({ hermes: { scope: defaultScopeString } })

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Provider appearance="light" theme={workbenchTheme}>
      <App />
      <Toast />
    </Provider>
  </React.StrictMode>
)
