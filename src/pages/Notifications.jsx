import React, { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import api, { getUserFromToken, isAuthenticated } from '../api'
import { BellAlertIcon, CheckCircleIcon, ClockIcon } from '@heroicons/react/24/outline'

export default function Notifications() {
  const [items, setItems] = useState([])
  const [assignees, setAssignees] = useState([])
  const [form, setForm] = useState({ user_id: '', title: '', message: '', due_date: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [quickStatus, setQuickStatus] = useState('')
  const [quickBusy, setQuickBusy] = useState('')
  const user = useMemo(() => getUserFromToken(), [])
  const canAssign = user && ['admin', 'manager'].includes(user.role)
  const { t, i18n } = useTranslation()
  const locale = useMemo(() => (i18n.language === 'he' ? 'he-IL' : 'en-US'), [i18n.language])
  const quickShortcuts = useMemo(() => ([
    { key: 'lowStock', roles: ['worker'], dueDays: 0 },
    { key: 'visit', roles: ['worker'], dueDays: 1 },
    { key: 'delivery', roles: ['worker'], dueDays: 0 }
  ]), [])

  useEffect(() => {
    loadNotifications()
    if (canAssign) loadAssignees()
  }, [canAssign])

  async function loadNotifications() {
    if (!isAuthenticated()) return
    setLoading(true)
    setError('')
    try {
      const res = await api.get('/notifications')
      setItems(res.data)
    } catch (err) {
      setError(err.response?.data?.error || t('notifications.loadFailed'))
    } finally {
      setLoading(false)
    }
  }

  async function loadAssignees() {
    try {
      const res = await api.get('/auth/users')
      setAssignees(res.data)
    } catch (err) {
      // ignore — managers without permission already handled
    }
  }

  async function handleCreate(e) {
    e.preventDefault()
    if (!form.user_id || !form.title) {
      setError(t('notifications.chooseAssignee'))
      return
    }
    setSaving(true)
    setError('')
    try {
      await api.post('/notifications', {
        user_id: Number(form.user_id),
        title: form.title,
        message: form.message,
        due_date: form.due_date || null
      })
      setForm({ user_id: '', title: '', message: '', due_date: '' })
      await loadNotifications()
    } catch (err) {
      setError(err.response?.data?.error || t('notifications.createFailed'))
    } finally {
      setSaving(false)
    }
  }

  async function triggerShortcut(shortcut) {
    setQuickBusy(shortcut.key)
    setQuickStatus('')
    setError('')
    try {
      const dueDate = shortcut.dueDays
        ? new Date(Date.now() + shortcut.dueDays * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
        : null
      const res = await api.post('/notifications/broadcast', {
        title: t(`notifications.shortcuts.items.${shortcut.key}.title`),
        message: t(`notifications.shortcuts.items.${shortcut.key}.message`),
        due_date: dueDate,
        roles: shortcut.roles
      })
      setQuickStatus(t('notifications.shortcuts.sent', { count: res.data?.created || 0 }))
      await loadNotifications()
    } catch (err) {
      setError(err.response?.data?.error || t('notifications.errors.broadcast'))
    } finally {
      setQuickBusy('')
    }
  }

  async function updateStatus(item, nextStatus) {
    try {
      await api.patch(`/notifications/${item.id}`, { status: nextStatus })
      await loadNotifications()
    } catch (err) {
      setError(err.response?.data?.error || t('notifications.updateFailed'))
    }
  }

  function statusBadge(status) {
    const base = 'px-2 py-0.5 rounded-full text-xs font-semibold'
    switch (status) {
      case 'done':
        return <span className={`${base} bg-status-success/20 text-status-success`}>{t('notifications.status.done')}</span>
      case 'open':
      default:
        return <span className={`${base} bg-status-warning/20 text-status-warning`}>{t('notifications.status.open')}</span>
    }
  }

  function formatDate(value) {
    if (!value) return '—'
    const d = new Date(value)
    if (Number.isNaN(d.getTime())) return value
    return d.toLocaleDateString(locale, { month: 'short', day: 'numeric' })
  }

  if (!isAuthenticated()) {
    return <div className="bg-base-surface p-6 rounded-xl border border-gray-800">{t('common.accessDeniedLogin')}</div>
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-semibold flex items-center gap-2">
          <BellAlertIcon className="w-6 h-6 text-brand-primary" /> {t('notifications.title')}
        </h2>
        <button onClick={loadNotifications} className="text-sm text-brand-primary hover:text-brand-teal">{t('notifications.refresh')}</button>
      </div>
      {error && <div className="text-sm text-status-error">{error}</div>}

      {canAssign && (
        <div className="bg-brand-primary/10 text-base-textMain p-4 rounded-xl border border-brand-primary/20 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="font-semibold">{t('notifications.shortcuts.title')}</span>
            {quickStatus && <span className="text-xs text-status-success">{quickStatus}</span>}
          </div>
          <div className="grid gap-2 md:grid-cols-3">
            {quickShortcuts.map(shortcut => (
              <button
                key={shortcut.key}
                type="button"
                onClick={() => triggerShortcut(shortcut)}
                disabled={!!quickBusy}
                className={`text-left bg-brand-primary/20 hover:bg-brand-primary/30 rounded-lg p-3 transition text-base-textMain ${quickBusy ? 'opacity-60 cursor-not-allowed' : ''}`}
              >
                <div className="font-semibold">{t(`notifications.shortcuts.items.${shortcut.key}.label`)}</div>
                <p className="text-xs text-base-textSoft mt-1">{t(`notifications.shortcuts.items.${shortcut.key}.message`)}</p>
              </button>
            ))}
          </div>
        </div>
      )}

      {canAssign && (
        <form onSubmit={handleCreate} className="bg-base-surface p-4 rounded shadow grid gap-3 md:grid-cols-4 border border-gray-800">
          <select className="border border-gray-700 bg-gray-900 text-base-textMain p-2 rounded focus:border-brand-primary focus:outline-none" value={form.user_id} onChange={e => setForm({ ...form, user_id: e.target.value })} required>
            <option value="">{t('notifications.assignPlaceholder')}</option>
            {assignees.map(u => (
              <option key={u.id} value={u.id}>{u.name || u.email} · {t(`roles.${u.role}`, { defaultValue: u.role })}</option>
            ))}
          </select>
          <input className="border border-gray-700 bg-gray-900 text-base-textMain p-2 rounded focus:border-brand-primary focus:outline-none" placeholder={t('notifications.titlePlaceholder')} value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required />
          <input className="border border-gray-700 bg-gray-900 text-base-textMain p-2 rounded focus:border-brand-primary focus:outline-none" placeholder={t('notifications.messagePlaceholder')} value={form.message} onChange={e => setForm({ ...form, message: e.target.value })} />
          <div className="flex gap-2">
            <input type="date" className="border border-gray-700 bg-gray-900 text-base-textMain p-2 rounded flex-1 focus:border-brand-primary focus:outline-none" value={form.due_date} onChange={e => setForm({ ...form, due_date: e.target.value })} placeholder={t('notifications.dueDate')} />
            <button type="submit" disabled={saving} className="px-4 py-2 bg-brand-primary text-white rounded shadow disabled:opacity-50 hover:bg-brand-primary/80">{saving ? t('notifications.saving') : t('notifications.button')}</button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {loading && <div className="text-base-textSoft">{t('common.loading')}</div>}
        {!loading && items.length === 0 && <div className="text-base-textSoft">{t('notifications.empty')}</div>}
        {items.map(item => (
          <div key={item.id} className="bg-base-surface p-4 rounded shadow flex flex-col gap-2 border border-brand-primary/30">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {statusBadge(item.status)}
                <div className="font-semibold text-lg text-base-textMain">{item.title}</div>
              </div>
              <div className="flex items-center gap-1 text-sm text-base-textSoft">
                {item.status === 'done' ? <CheckCircleIcon className="w-4 h-4 text-status-success" /> : <ClockIcon className="w-4 h-4 text-status-warning" />}
                <span>{formatDate(item.due_date)}</span>
              </div>
            </div>
            {item.message && <p className="text-base-textSoft text-sm">{item.message}</p>}
            <div className="text-xs text-base-textSoft">{t('notifications.assignedTo', { name: item.assignee_name || '—', role: t(`roles.${item.assignee_role}`, { defaultValue: item.assignee_role || 'n/a' }) })}</div>
            <div className="flex gap-3 text-sm">
              {item.status !== 'done' && item.user_id === user?.id && (
                <button onClick={() => updateStatus(item, 'done')} className="text-status-success hover:text-status-success/80">{t('notifications.markDone')}</button>
              )}
              {item.status === 'done' && canAssign && (
                <button onClick={() => updateStatus(item, 'open')} className="text-brand-primary hover:text-brand-primary/80">{t('notifications.reopen')}</button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
