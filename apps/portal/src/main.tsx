import React from 'react'
import ReactDOM from 'react-dom/client'
import { Provider, Toast } from '@heliannuuthus/ui'
import { workbenchTheme } from '@atlas/ui/workbench-theme'
import '@atlas/shared/styles/workbench.scss'
import App from './App'
import '@heliannuuthus/ui/styles.css'
import './index.scss'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Provider appearance="light" theme={workbenchTheme}>
      <App />
      <Toast />
    </Provider>
  </React.StrictMode>
)
