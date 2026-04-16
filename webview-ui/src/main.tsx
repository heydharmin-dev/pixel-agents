import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { setAuthToken } from './wsApi.ts'

// Auto-connect with stored token
const savedToken = localStorage.getItem('pixel-agents-token')
if (savedToken) {
  setAuthToken(savedToken)
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
