import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import api, { setTenantContext } from '../api'
import Button from '../components/ui/Button'
import Input from '../components/ui/Input'
import Badge from '../components/ui/Badge'

export default function Register() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [msg, setMsg] = useState(null)
  const [msgType, setMsgType] = useState(null)
  const [loading, setLoading] = useState(false)
  const { t } = useTranslation()
  
  async function submit(e) {
    e.preventDefault()
    setMsg(null)
    setLoading(true)
    try {
      const r = await api.post('/auth/register', { name, email, password })
      setMsgType('success')
      setMsg(t('auth.registerSuccess'))
      
      // Extract and store tenant context if returned
      if (r.data.token) {
        localStorage.setItem('token', r.data.token)
        const tokenData = r.data.token.split('.')[1]
        const decoded = JSON.parse(atob(tokenData))
        if (decoded.tenant_id) {
          setTenantContext(decoded.tenant_id)
        }
        // Redirect to login after successful registration
        setTimeout(() => window.location.reload(), 2000)
      }
    } catch (e) {
      setMsgType('error')
      setMsg(t('auth.registerError'))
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
            <h2 className="text-2xl font-semibold text-base-textMain">{t('auth.registerTitle')}</h2>
            <p className="text-sm text-base-textSoft mt-2">{t('auth.registerSubtitle', { defaultValue: 'Create your account' })}</p>
          </div>
          
          <form onSubmit={submit} className="flex flex-col gap-5">
            <Input
              label={t('auth.name')}
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t('auth.namePlaceholder', { defaultValue: 'Your name' })}
              required
            />
            
            <Input
              label={t('auth.email')}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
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
            
            {msg && (
              <div className={`p-3 rounded-lg text-sm border ${
                msgType === 'success'
                  ? 'bg-status-success/10 border-status-success/30 text-status-success'
                  : 'bg-status-error/10 border-status-error/30 text-status-error'
              }`}>
                {msg}
              </div>
            )}
            
            <Button
              type="primary"
              size="md"
              className="w-full"
              disabled={loading}
            >
              {loading ? t('common.loading', { defaultValue: 'Loading...' }) : t('auth.registerButton')}
            </Button>
          </form>
          
          <p className="text-xs text-base-textSoft text-center mt-6">
            {t('auth.registerDisclaimer', { defaultValue: 'After registration, you will be redirected to login' })}
          </p>
        </div>
      </div>
    </div>
  )
}
