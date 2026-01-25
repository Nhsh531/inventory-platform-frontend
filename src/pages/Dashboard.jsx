import React from 'react'
import { useTranslation } from 'react-i18next'
import api, { getUserFromToken, getTenantId } from '../api'
import Card from '../components/ui/Card'
import Badge from '../components/ui/Badge'

function buildMiniBarSeries(ordersByDay) {
  if (!Array.isArray(ordersByDay) || !ordersByDay.length) return []
  const max = Math.max(...ordersByDay.map(d => d.count || 0), 1)
  return ordersByDay.map(entry => {
    const value = entry.count || 0
    const height = Math.max((value / max) * 100, 8)
    const date = new Date(entry.date)
    const label = `${date.getDate().toString().padStart(2, '0')}.${(date.getMonth() + 1)
      .toString()
      .padStart(2, '0')}`
    return { ...entry, height, label }
  })
}

function buildStatusSegments(ordersByStatus) {
  if (!ordersByStatus) return []
  const entries = Object.entries(ordersByStatus)
  const total = entries.reduce((acc, [, v]) => acc + (v || 0), 0) || 1
  let accPct = 0
  return entries.map(([status, value]) => {
    const pct = ((value || 0) / total) * 100
    const start = accPct
    accPct += pct
    return { status, value: value || 0, pct, start }
  })
}

export default function Dashboard() {
  const [overview, setOverview] = React.useState(null)
  const [analytics, setAnalytics] = React.useState(null)
  const [error, setError] = React.useState(null)
  const [loading, setLoading] = React.useState(true)
  const user = getUserFromToken()
  const tenantId = getTenantId()
  const { t } = useTranslation()

  React.useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        setLoading(true)
        const [overviewRes, analyticsRes] = await Promise.all([
          api.get('/admin/overview'),
          api.get('/orders/analytics/summary')
        ])
        if (!cancelled) {
          setOverview(overviewRes.data)
          setAnalytics(analyticsRes.data)
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.error || err.message || t('dashboard.errors.load'))
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [])

  if (loading) return <div className="text-sm text-base-textSoft">{t('dashboard.loading')}</div>
  if (error) return <div className="p-4 bg-status-error/10 border border-status-error/30 text-status-error rounded-lg text-sm">{t('dashboard.errors.generic', { error })}</div>
  if (!overview) return null

  const series = buildMiniBarSeries(analytics?.ordersByDay || [])
  const segments = buildStatusSegments(analytics?.ordersByStatus || {})

  return (
    <div className="space-y-6">
      {/* Tenant & User Info Section */}
      <Card variant="flat" className="bg-gradient-to-r from-brand-primary/10 to-brand-teal/10 border-brand-primary/30">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm uppercase tracking-wide text-base-textSoft mb-2">{t('dashboard.tenantInfo', { defaultValue: 'Tenant Information' })}</h3>
            <div className="flex items-center gap-4">
              <div>
                <p className="text-xs text-base-textSoft">{t('dashboard.user', { defaultValue: 'User' })}</p>
                <p className="text-lg font-semibold text-base-textMain">{user?.name || 'N/A'}</p>
              </div>
              <div className="h-8 w-px bg-gray-700" />
              <div>
                <p className="text-xs text-base-textSoft">{t('dashboard.tenant', { defaultValue: 'Tenant ID' })}</p>
                <p className="text-lg font-semibold text-base-textMain">{tenantId || 'N/A'}</p>
              </div>
              <div className="h-8 w-px bg-gray-700" />
              <Badge variant={user?.role === 'admin' ? 'brand' : 'muted'}>
                {t(`roles.${user?.role}`, { defaultValue: user?.role })}
              </Badge>
            </div>
          </div>
        </div>
      </Card>

      {/* Metrics Cards */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
        <Card variant="elevated" className="bg-gradient-to-br from-brand-primary/5 to-brand-primary/10 border-brand-primary/20">
          <div className="flex flex-col justify-between h-full">
            <div>
              <div className="text-xs uppercase tracking-wide text-base-textSoft mb-2">{t('dashboard.cards.stores.activeTitle')}</div>
              <div className="text-3xl font-semibold text-brand-primary mb-2">{overview.stores}</div>
            </div>
            <div className="text-[11px] text-base-textSoft">{t('dashboard.cards.stores.subtitle')}</div>
          </div>
        </Card>

        <Card variant="elevated" className="bg-gradient-to-br from-status-success/5 to-status-success/10 border-status-success/20">
          <div className="flex flex-col justify-between h-full">
            <div>
              <div className="text-xs uppercase tracking-wide text-base-textSoft mb-2">{t('dashboard.cards.skus.title')}</div>
              <div className="text-3xl font-semibold text-status-success mb-2">{overview.skus}</div>
            </div>
            <div className="h-1.5 rounded-full bg-gray-700 overflow-hidden">
              <div className="h-full bg-gradient-to-r from-status-success to-brand-teal" style={{ width: '65%' }} />
            </div>
          </div>
        </Card>

        <Card variant="elevated" className="bg-gradient-to-br from-brand-teal/5 to-brand-teal/10 border-brand-teal/20">
          <div className="flex items-center justify-between h-full">
            <div className="flex-1">
              <div className="text-xs uppercase tracking-wide text-base-textSoft mb-2">{t('dashboard.cards.notifications.title')}</div>
              <div className="flex items-baseline gap-4">
                <div>
                  <div className="text-[11px] text-base-textSoft">{t('dashboard.cards.notifications.openLabel')}</div>
                  <div className="text-2xl font-semibold text-status-warning">{overview.notifications?.open ?? 0}</div>
                </div>
                <div>
                  <div className="text-[11px] text-base-textSoft">{t('dashboard.cards.notifications.doneLabel')}</div>
                  <div className="text-2xl font-semibold text-status-success">{overview.notifications?.done ?? 0}</div>
                </div>
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Charts Section */}
      <div className="grid gap-4 grid-cols-1 lg:grid-cols-3 items-start">
        <Card variant="elevated" className="lg:col-span-2">
          <div className="mb-4">
            <div className="text-xs uppercase tracking-wide text-base-textSoft mb-1">{t('dashboard.charts.byDay.title')}</div>
            <div className="text-sm text-base-textSoft">{t('dashboard.charts.byDay.subtitle')}</div>
          </div>
          {series.length === 0 ? (
            <div className="text-xs text-base-textSoft py-8 text-center">{t('dashboard.charts.byDay.empty')}</div>
          ) : (
            <div className="h-32 flex items-end gap-2">
              {series.map(point => (
                <div key={point.date} className="flex-1 flex flex-col items-center gap-1">
                  <div
                    className="w-full rounded-t-md bg-gradient-to-t from-brand-primary to-brand-primary/60 shadow-brand-soft"
                    style={{ height: `${point.height}%` }}
                  />
                  <div className="text-[10px] text-base-textSoft leading-none">{point.label}</div>
                  <div className="text-[10px] text-base-textMain leading-none font-semibold">{point.count}</div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card variant="elevated">
          <div className="mb-4">
            <div className="text-xs uppercase tracking-wide text-base-textSoft mb-1">{t('dashboard.charts.status.title')}</div>
            <div className="text-sm text-base-textSoft">{t('dashboard.charts.status.subtitle')}</div>
          </div>
          {segments.length === 0 ? (
            <div className="text-xs text-base-textSoft py-8 text-center">{t('dashboard.charts.status.empty')}</div>
          ) : (
            <>
              <div className="h-2 w-full rounded-full bg-gray-800 overflow-hidden mb-3">
                <div className="flex h-full w-full">
                  {segments.map(seg => {
                    let colorMap = { 'ordered': 'bg-status-warning', 'pending': 'bg-status-warning', 'completed': 'bg-status-success', 'done': 'bg-status-success', 'cancelled': 'bg-status-error' }
                    let color = colorMap[seg.status] || 'bg-brand-primary'
                    return (
                      <div
                        key={seg.status}
                        className={`${color}`}
                        style={{ width: `${seg.pct}%` }}
                      />
                    )
                  })}
                </div>
              </div>
              <div className="space-y-2 text-[11px] text-base-textSoft">
                {segments.map(seg => {
                  let colorDot = { 'cancelled': 'bg-status-error', 'completed': 'bg-status-success', 'done': 'bg-status-success', 'pending': 'bg-status-warning', 'ordered': 'bg-status-warning' }[seg.status] || 'bg-brand-primary'
                  return (
                    <div key={seg.status} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${colorDot}`} />
                        <span className="capitalize">{seg.status}</span>
                      </div>
                      <span className="tabular-nums text-base-textMain font-semibold">{seg.value}</span>
                    </div>
                  )
                })}
              </div>
            </>
          )}
        </Card>
      </div>
    </div>
  )
}
