import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './index.css'
import './i18n'

console.log('[MAIN] Mounting React app...')
const rootElement = document.getElementById('root')
console.log('[MAIN] Root element:', rootElement)

createRoot(rootElement).render(<App />)
console.log('[MAIN] App rendered')
