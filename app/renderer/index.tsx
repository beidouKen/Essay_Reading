import React from 'react'
import ReactDOM from 'react-dom/client'
import { App } from './app/App'
import './app/shared/api'
import { revokePatchedWorkerUrl } from './features/pdf/pdfWorker'

window.addEventListener('beforeunload', () => {
  revokePatchedWorkerUrl()
})

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
