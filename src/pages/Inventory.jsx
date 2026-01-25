import React, { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import api from '../api'
import Card from '../components/ui/Card'
import Button from '../components/ui/Button'
import Input from '../components/ui/Input'
import { CubeIcon, PaperAirplaneIcon } from '@heroicons/react/24/outline'

export default function Inventory() {
  const [inv, setInv] = useState([])
  const [status, setStatus] = useState('loading') // loading | ready | error | auth
  const [error, setError] = useState('')
  const [requestingSku, setRequestingSku] = useState(null)
  const [requestQty, setRequestQty] = useState('')
  const [requestDate, setRequestDate] = useState('')
  const [requestMsg, setRequestMsg] = useState('')
  const [requestMsgType, setRequestMsgType] = useState('info')
  const { t, i18n } = useTranslation()
  const locale = useMemo(() => (i18n.language === 'he' ? 'he-IL' : 'en-US'), [i18n.language])

  const formatDate = iso => (iso ? new Date(iso).toLocaleString(locale) : '—')

  const loadInventory = () => {
    setStatus('loading')
    api.get('/warehouse/inventory')
      .then(r => {
        setInv(r.data)
        setStatus('ready')
      })
      .catch(err => {
        if (err?.response?.status === 401) {
          setStatus('auth')
          return
        }
        setError(err?.message || t('inventory.loadFailed'))
        setStatus('error')
      })
  }

  useEffect(() => {
    loadInventory()
  }, [])

  const openRequest = skuId => {
    setRequestingSku(skuId)
    setRequestQty('')
    setRequestDate('')
    setRequestMsg('')
    setRequestMsgType('info')
  }

  const submitRequest = async () => {
    if (!requestQty) {
      setRequestMsgType('error')
      setRequestMsg(t('inventory.requestMissingQty'))
      return
    }
    try {
      await api.post(`/warehouse/inventory/${requestingSku}/request`, {
        quantity: Number(requestQty),
        target_date: requestDate || null
      })
      setRequestMsgType('success')
      setRequestMsg(t('inventory.requestSuccess'))
      setTimeout(() => {
        setRequestingSku(null)
        setRequestMsg('')
      }, 1500)
    } catch (err) {
      if (err?.response?.status === 401) {
        setRequestMsgType('error')
        setRequestMsg(t('inventory.requestUnauthorized'))
        return
      }
      setRequestMsgType('error')
      setRequestMsg(t('inventory.requestFailed'))
    }
  }

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-semibold text-base-textMain">{t('inventory.title')}</h2>
      <Card variant="elevated">
        {status === 'loading' && <div className="text-base-textSoft animate-pulse">{t('inventory.loading')}</div>}
        {status === 'auth' && (
          <div className="p-4 bg-status-error/10 border border-status-error/30 text-status-error rounded-lg text-sm">{t('inventory.auth')}</div>
        )}
        {status === 'error' && (
          <div className="p-4 bg-status-error/10 border border-status-error/30 text-status-error rounded-lg text-sm">{error}</div>
        )}
        {status === 'ready' && inv.length === 0 && (
          <div className="text-base-textSoft py-8 text-center">{t('inventory.empty')}</div>
        )}
        {status === 'ready' && inv.length > 0 && (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-base-textSoft border-b border-gray-800">
                  <th className="py-3 pr-3 font-semibold">{t('inventory.skuName')}</th>
                  <th className="py-3 px-3 font-semibold">{t('inventory.category')}</th>
                  <th className="py-3 px-3 font-semibold text-right">{t('inventory.cartonsLabel')}</th>
                  <th className="py-3 px-3 font-semibold text-right">{t('inventory.unitsPerCarton')}</th>
                  <th className="py-3 px-3 font-semibold text-right">{t('inventory.totalUnitsLabel')}</th>
                  <th className="py-3 pl-3 font-semibold text-right">{t('inventory.actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800">
                {inv.map(i => {
                  const totalUnits = (i.cartons || 0) * (i.units_per_carton || 0)
                  return (
                    <tr key={i.sku_id} className="hover:bg-gray-800/50 transition-colors">
                      <td className="py-3 pr-3">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 bg-brand-primary/20 rounded-full flex items-center justify-center text-brand-primary">
                            <CubeIcon className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="font-medium text-base-textMain">{i.sku_name || `SKU ${i.sku_id}`}</div>
                            <div className="text-[11px] text-base-textSoft">{t('inventory.updated', { value: formatDate(i.updated_at) })}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-base-textSoft">
                        {i.sku_category || t('inventory.categoryFallback')}
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums text-base-textMain">
                        {i.cartons ?? 0}
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums text-base-textMain">
                        {i.units_per_carton ?? 0}
                      </td>
                      <td className="py-3 px-3 text-right font-semibold tabular-nums text-brand-primary">
                        {totalUnits}
                      </td>
                      <td className="py-3 pl-3 text-right">
                        <button
                          className="inline-flex items-center gap-1 text-brand-primary hover:text-brand-teal text-xs font-medium transition-colors"
                          onClick={() => openRequest(i.sku_id)}
                        >
                          <PaperAirplaneIcon className="w-3 h-3" /> {t('inventory.request')}
                        </button>
                        {requestingSku === i.sku_id && (
                          <div className="mt-3 text-left">
                            <div className="bg-brand-primary/10 border border-brand-primary/20 rounded-lg p-3 flex flex-col gap-3">
                              <div className="flex gap-2 flex-col sm:flex-row">
                                <Input
                                  type="number"
                                  min="1"
                                  placeholder={t('inventory.requestQtyPlaceholder')}
                                  value={requestQty}
                                  onChange={(e) => setRequestQty(e.target.value)}
                                  className="flex-1 text-xs"
                                />
                                <Input
                                  type="date"
                                  value={requestDate}
                                  onChange={(e) => setRequestDate(e.target.value)}
                                  className="flex-1 text-xs"
                                />
                              </div>
                              <div className="flex gap-2 justify-end">
                                <Button
                                  type="ghost"
                                  size="sm"
                                  onClick={() => setRequestingSku(null)}
                                >
                                  {t('inventory.requestCancel')}
                                </Button>
                                <Button
                                  type="primary"
                                  size="sm"
                                  onClick={submitRequest}
                                >
                                  {t('inventory.requestSend')}
                                </Button>
                              </div>
                              {requestMsg && (
                                <div className={`text-xs p-2 rounded ${
                                  requestMsgType === 'success'
                                    ? 'bg-status-success/20 text-status-success border border-status-success/30'
                                    : requestMsgType === 'error'
                                    ? 'bg-status-error/20 text-status-error border border-status-error/30'
                                    : 'bg-status-info/20 text-status-info border border-status-info/30'
                                }`}>
                                  {requestMsg}
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}
