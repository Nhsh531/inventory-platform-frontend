import React, { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import api from '../api'
import Card from '../components/ui/Card'
import Button from '../components/ui/Button'
import Badge from '../components/ui/Badge'
import { ClipboardDocumentListIcon } from '@heroicons/react/24/outline'

const statusOptions = ['pending', 'ordered', 'partial', 'fulfilled']
const statusVariants = { pending: 'warning', ordered: 'info', partial: 'warning', fulfilled: 'success' }

export default function Orders() {
  const [orders, setOrders] = useState([])
  const [error, setError] = useState('')
  const [printing, setPrinting] = useState(false)
  const { t, i18n } = useTranslation()
  const locale = useMemo(() => (i18n.language === 'he' ? 'he-IL' : 'en-US'), [i18n.language])

  const loadOrders = () => {
    api.get('/orders')
      .then(r => {
        setOrders(r.data)
        setError('')
      })
      .catch(err => {
        if (err?.response?.status === 401 || err?.response?.status === 403) {
          setError(t('orders.noPermissionView'))
        } else {
          setError(t('orders.loadFailed'))
        }
      })
  }

  useEffect(() => { loadOrders() }, [])

  const updateStatus = async (id, status) => {
    try {
      await api.patch(`/orders/${id}`, { status })
      setOrders(prev => prev.map(o => (o.id === id ? { ...o, status } : o)))
    } catch (err) {
      if (err?.response?.status === 401 || err?.response?.status === 403) {
        setError(t('orders.noPermissionUpdate'))
      } else {
        setError(t('orders.loadFailed'))
      }
    }
  }

  const handlePrintSummary = async () => {
    try {
      setPrinting(true)
      const res = await api.get('/orders/print-summary')
      const rows = Array.isArray(res.data) ? res.data : []
      const now = new Date()
      const dateStr = now.toLocaleDateString(locale)
      const timeStr = now.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })

      const title = t('orders.print.title')
      const win = window.open('', '_blank')
      if (!win) return

      const html = `<!doctype html>
<html lang="${i18n.language}">
<head>
  <meta charset="utf-8" />
  <title>${title}</title>
  <style>
    body { font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; margin: 24px; background: #020617; color: #f8fafc; }
    h1 { font-size: 20px; margin-bottom: 4px; color: #3b82f6; }
    .meta { font-size: 11px; color: #94a3b8; margin-bottom: 16px; }
    table { border-collapse: collapse; width: 100%; font-size: 13px; }
    th, td { border: 1px solid #334155; padding: 6px 8px; text-align: left; }
    th { background: #0b1120; font-weight: 600; }
    tr:nth-child(even) td { background: #0f172a; }
    .total-row td { font-weight: 600; background: #1e293b; }
    @media print { body { margin: 8mm 10mm; } }
  </style>
</head>
<body dir="${i18n.language === 'he' ? 'rtl' : 'ltr'}">
  <h1>${title}</h1>
  <div class="meta">${dateStr} ${timeStr}</div>
  ${rows.length === 0
    ? '<div style="font-size:12px;color:#94a3b8;">No orders to print.</div>'
    : `<table>
        <thead>
          <tr>
            <th>SKU</th>
            <th>Product</th>
            <th>Qty</th>
          </tr>
        </thead>
        <tbody>
          ${rows
            .map(r => `<tr><td>${r.sku_id}</td><td>${r.sku_name || ''}</td><td>${r.total_quantity}</td></tr>`)
            .join('')}
        </tbody>
      </table>`}
  <script>window.onload = function(){ window.print(); };</script>
</body>
</html>`

      win.document.write(html)
      win.document.close()
    } catch (err) {
      if (err?.response?.status === 401 || err?.response?.status === 403) {
        setError(t('orders.noPermissionView'))
      } else {
        setError(t('orders.loadFailed'))
      }
    } finally {
      setPrinting(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h2 className="text-2xl font-semibold text-base-textMain">{t('orders.title')}</h2>
        <Button
          type="primary"
          size="md"
          onClick={handlePrintSummary}
          disabled={printing}
          className="inline-flex items-center gap-2"
        >
          <ClipboardDocumentListIcon className="w-4 h-4" />
          {printing ? t('orders.print.loading') : t('orders.print.button')}
        </Button>
      </div>
      <Card variant="elevated">
        {error && <div className="mb-4 p-3 bg-status-error/10 border border-status-error/30 text-status-error rounded-lg text-sm">{error}</div>}
        {orders.length === 0 && <div className="text-base-textSoft py-8 text-center">{t('orders.empty')}</div>}
        <ul className="space-y-3">
          {orders.map(o => (
            <li key={o.id} className="p-4 border border-gray-800 rounded-lg flex flex-col gap-3 hover:bg-gray-800/30 transition">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-brand-primary/20 rounded-full flex items-center justify-center text-brand-primary">
                  <ClipboardDocumentListIcon className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <div className="font-semibold text-base-textMain">{t('orders.orderLabel', { id: o.id })}</div>
                  <div className="text-sm text-base-textSoft">{t('orders.due', { date: o.target_date ? new Date(o.target_date).toLocaleDateString(locale) : t('orders.noDue') })}</div>
                </div>
                <select
                  className="bg-base-surface border border-gray-700 rounded px-2 py-1 text-sm text-base-textMain focus:outline-brand-primary"
                  value={o.status || 'pending'}
                  onChange={e => updateStatus(o.id, e.target.value)}
                >
                  {statusOptions.map(status => <option key={status} value={status}>{t(`orders.status.${status}`)}</option>)}
                </select>
                <Badge variant={statusVariants[o.status] || 'muted'}>
                  {t(`orders.status.${o.status}`, { defaultValue: o.status })}
                </Badge>
              </div>
              <div className="text-sm text-base-textSoft">
                {o.items && o.items.length > 0 ? (
                  <ul className="list-disc ml-6">
                    {o.items.map(item => (
                      <li key={`${o.id}-${item.sku_id}-${item.id || item.quantity}`}>
                        {t('orders.item', { sku: item.sku_id, qty: item.quantity })}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <span>{t('orders.noItems')}</span>
                )}
              </div>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  )
}
