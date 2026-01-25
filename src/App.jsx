import React from 'react'
import { useTranslation } from 'react-i18next'
import Inventory from './pages/Inventory'
import Dashboard from './pages/Dashboard'
import Orders from './pages/Orders'
import SkuTypes from './pages/SkuTypes'
import Files from './pages/Files'
import Stores from './pages/Stores'
import Notifications from './pages/Notifications'
import Login from './pages/Login'
import Register from './pages/Register'
import Users from './pages/Users'
import About from './pages/About'
import BarcodeScanner from './pages/BarcodeScanner'
import { isAdmin, isManager } from './api'
import Header from './components/Header'
import Card from './components/Card'

const ThemeContext = React.createContext({ theme: 'light', toggleTheme: () => {} })

const PUBLIC_PAGES = new Set(['login', 'register'])

export default function App() {
  const [page, setPage] = React.useState(() => (localStorage.getItem('token') ? 'dashboard' : 'login'))
  const [logged, setLogged] = React.useState(!!localStorage.getItem('token'))
  const [returnPage, setReturnPage] = React.useState(localStorage.getItem('returnPage'))
  const [theme, setTheme] = React.useState(() => localStorage.getItem('theme') || 'light')
  const { t } = useTranslation()

  React.useEffect(() => {
    console.log('App mounted, logged:', logged, 'page:', page, 'theme:', theme)
  }, [])

  React.useEffect(() => {
    if (!logged && !PUBLIC_PAGES.has(page)) {
      localStorage.setItem('returnPage', page)
      setReturnPage(page)
      setPage('login')
    }
  }, [logged, page])

  function handleNavigate(nextPage) {
    if (!logged && !PUBLIC_PAGES.has(nextPage)) {
      localStorage.setItem('returnPage', nextPage)
      setReturnPage(nextPage)
      setPage('login')
      return
    }
    setPage(nextPage)
  }

  function handleLogin(rp) {
    setLogged(true)
    const target = rp || returnPage || 'inventory'
    setReturnPage(null)
    localStorage.removeItem('returnPage')
    setPage(target)
  }

  function handleLogout() {
    localStorage.removeItem('token')
    localStorage.removeItem('returnPage')
    setLogged(false)
    setReturnPage(null)
    setPage('login')
  }

  React.useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    localStorage.setItem('theme', theme)
  }, [theme])

  function toggleTheme() {
    setTheme(prev => (prev === 'dark' ? 'light' : 'dark'))
  }

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      <div style={{ backgroundColor: theme === 'dark' ? '#000000' : '#f3f4f6', minHeight: '100vh' }}>
        <div style={{ color: 'red', padding: '20px', fontSize: '20px', fontWeight: 'bold' }}>
          {page === 'login' ? 'LOGIN PAGE' : `PAGE: ${page}`}
        </div>
        <Header
          page={page}
          setPage={handleNavigate}
          logged={logged}
          onLoginClick={() => handleNavigate('login')}
          onLogoutClick={handleLogout}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
        <main className="p-6">
          <div className="max-w-6xl mx-auto px-2 sm:px-0">
            {page === 'inventory' && logged && <Card className="mt-6"><Inventory /></Card>}
            {page === 'dashboard' && logged && <Card className="mt-6"><Dashboard /></Card>}
            {page === 'orders' && logged && <Card className="mt-6"><Orders /></Card>}
            {page === 'sku' && logged && <Card className="mt-6"><SkuTypes /></Card>}
            {page === 'barcode-scanner' && logged && <Card className="mt-6"><BarcodeScanner /></Card>}
            {page === 'files' && logged && <Card className="mt-6"><Files /></Card>}
            {page === 'stores' && logged && <Card className="mt-6"><Stores /></Card>}
            {page === 'notifications' && logged && <Card className="mt-6"><Notifications /></Card>}
            {page === 'about' && <About onBack={() => handleNavigate('dashboard')} />}
            {page === 'register' && <Card className="mt-6"><Register /></Card>}
            {page === 'users' && logged && (isAdmin() || isManager()) && <Card className="mt-6"><Users /></Card>}
            {page === 'users' && logged && !(isAdmin() || isManager()) && (
              <Card className="mt-6">{t('common.accessDeniedAdminManager')}</Card>
            )}
            {page === 'login' && <Card className="mt-6"><Login onLogin={handleLogin} requestedPage={returnPage} /></Card>}
          </div>
        </main>
      </div>
    </ThemeContext.Provider>
  )
}

export { ThemeContext }
