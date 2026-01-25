import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import api, { setTenantContext } from '../api'
import Button from '../components/ui/Button'
import Input from '../components/ui/Input'

export default function Login({ onLogin, requestedPage }) {
  const [email, setEmail] = useState('admin@example.com')
  const [password, setPassword] = useState('password')
  const [err, setErr] = useState(null)
  const [loading, setLoading] = useState(false)
  const { t } = useTranslation()
  
  async function submit(e) {
    e.preventDefault()
    setErr(null)
    setLoading(true)
    try {
      const r = await api.post('/auth/login', { email, password })
      localStorage.setItem('token', r.data.token)
      
      // Extract and store tenant context
      const tokenData = r.data.token.split('.')[1]
      const decoded = JSON.parse(atob(tokenData))
      if (decoded.tenant_id) {
        setTenantContext(decoded.tenant_id)
      }
      
      // Clear persisted returnPage and notify App
      const rp = localStorage.getItem('returnPage') || requestedPage
      localStorage.removeItem('returnPage')
      if (onLogin) onLogin(rp)
    } catch (e) {
      setErr(t('auth.loginFailed'))
    } finally {
      setLoading(false)
    }
  }
  
  return (
    <div className="min-h-screen flex items-center justify-center bg-base-bg px-4">
      <div className="w-full max-w-md">
        <div className="bg-base-surface rounded-3xl border border-gray-800 shadow-brand-soft p-8">
          <div className="text-center mb-8">
            <div className="w-12 h-12 rounded-2xl bg-brand-primary/20 border border-brand-primary/40 shadow-sm flex items-center justify-center text-brand-primary text-lg font-bold mx-auto mb-4">
              KI
            </div>
            <h2 className="text-2xl font-semibold text-base-textMain">{t('auth.loginTitle')}</h2>
            <p className="text-sm text-base-textSoft mt-2">{t('auth.subtitle', { defaultValue: 'Inventory Platform' })}</p>
          </div>
          
          <form onSubmit={submit} className="flex flex-col gap-5">
            <Input
              label={t('auth.email')}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@example.com"
              required
            />
            
            <Input
              label={t('auth.password')}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
            
            {err && (
              <div className="p-3 bg-status-error/10 border border-status-error/30 rounded-lg text-sm text-status-error">
                {err}
              </div>
            )}
            
            <Button
              type="primary"
              size="md"
              className="w-full"
              disabled={loading}
            >
              {loading ? t('common.loading', { defaultValue: 'Loading...' }) : t('auth.button')}
            </Button>
          </form>
          
          <p className="text-xs text-base-textSoft text-center mt-6">
            Demo credentials: admin@example.com / password
          </p>
        </div>
      </div>
    </div>
  )
}
