import React, { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import api, { getUserFromToken } from '../api'
import { BuildingStorefrontIcon, ClipboardDocumentListIcon, ExclamationTriangleIcon, FunnelIcon, MapIcon, MagnifyingGlassIcon, PlusIcon, XMarkIcon } from '@heroicons/react/24/outline'
import StoreMap from '../components/StoreMap'
import AddressAutocomplete from '../components/AddressAutocomplete'
import SideSheet from '../components/ui/SideSheet'
import DeletePillButton from '../components/ui/DeletePillButton'
import ErrorPanel from '../components/ui/ErrorPanel'
import ConfirmDeleteCard from '../components/ui/ConfirmDeleteCard'
import PrimaryButton from '../components/ui/PrimaryButton'
import SecondaryButton from '../components/ui/SecondaryButton'

function useAuthedUser() {
  const [user, setUser] = useState(() => getUserFromToken())
  useEffect(() => {
    function handleStorage() {
      setUser(getUserFromToken())
    }
    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [])
  return user
}

export default function Stores() {
  const user = useAuthedUser()
  const [stores, setStores] = useState([])
  const [skus, setSkus] = useState([])
  const [selected, setSelected] = useState(null)
  const [log, setLog] = useState([])
  const [loadingLog, setLoadingLog] = useState(false)
  const [storeError, setStoreError] = useState('')
  const [logError, setLogError] = useState('')
  const [search, setSearch] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const { t, i18n } = useTranslation()
  const locale = useMemo(() => (i18n.language === 'he' ? 'he-IL' : 'en-US'), [i18n.language])

  const canCreateStore = user && ['admin', 'manager'].includes(user.role)
  const canLogInventory = user && ['admin', 'manager', 'worker'].includes(user.role)

  const [createForm, setCreateForm] = useState({
    name: '',
    address: '',
    contact_name: '',
    contact_phone: '',
    type: 'flagship',
    region_id: user?.region_id || 1,
    stands_count: 0,
    latitude: null,
    longitude: null
  })
  const [logForm, setLogForm] = useState({ sku_id: '', supplied_qty: '', remaining_qty: '' })
  const [mapFilters, setMapFilters] = useState({ withStockOnly: true, skuId: '' })
  const [mapOpen, setMapOpen] = useState(false)
  const [mapSelectedStore, setMapSelectedStore] = useState(null)
  const [pendingDeleteStore, setPendingDeleteStore] = useState(null)
  const [createError, setCreateError] = useState('')

  const regionLabel = user?.region_id
    ? t('stores.regionLabel', { value: user.region_id })
    : t('stores.allRegions')

  async function loadStores() {
    setStoreError('')
    try {
      const r = await api.get('/stores')
      setStores(r.data)
      if (r.data.length && !selected) {
        loadLog(r.data[0].id)
      }
    } catch (err) {
      setStoreError(err.response?.data?.error || t('stores.errors.load'))
    }
  }

  async function loadSkus() {
    try {
      const r = await api.get('/warehouse/sku-types')
      setSkus(r.data)
    } catch (err) {
      // non-blocking
    }
  }

  async function loadLog(storeId) {
    setLoadingLog(true)
    setLogError('')
    try {
      const r = await api.get(`/stores/${storeId}/inventory`)
      setSelected(r.data.store)
      setMapSelectedStore(r.data.store)
      setLog(r.data.log)
    } catch (err) {
      setLog([])
      setSelected(null)
      setLogError(err.response?.data?.error || t('stores.errors.loadLog'))
    } finally {
      setLoadingLog(false)
    }
  }

  useEffect(() => {
    loadStores()
    loadSkus()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!selected) return
    const fromList = stores.find(s => s.id === selected.id)
    if (fromList) {
      setSelected(prev => ({ ...prev, ...fromList }))
    }
  }, [stores, selected ? selected.id : null])

  useEffect(() => {
    setCreateForm(form => ({ ...form, region_id: user?.region_id || form.region_id }))
  }, [user?.region_id])

  async function handleCreateStore(e) {
    e.preventDefault()
    setStoreError('')
    setCreateError('')
    try {
      await api.post('/stores', {
        ...createForm,
        stands_count: Number(createForm.stands_count) || 0
      })
      setCreateForm({
        name: '',
        address: '',
        contact_name: '',
        contact_phone: '',
        type: 'flagship',
        region_id: user?.region_id || 1,
        stands_count: 0,
        latitude: null,
        longitude: null
      })
      await loadStores()
    } catch (err) {
      const msg = err.response?.data?.error || t('stores.errors.create')
      setCreateError(msg)
    }
  }

  async function handleLogSubmit(e) {
    e.preventDefault()
    if (!selected) return
    if (!logForm.sku_id) {
      setLogError(t('stores.logForm.selectSku'))
      return
    }
    setLogError('')
    try {
      await api.post(`/stores/${selected.id}/inventory`, {
        sku_id: Number(logForm.sku_id),
        supplied_qty: Number(logForm.supplied_qty) || 0,
        remaining_qty: Number(logForm.remaining_qty) || 0
      })
      setLogForm({ sku_id: '', supplied_qty: '', remaining_qty: '' })
      await loadLog(selected.id)
    } catch (err) {
      setLogError(err.response?.data?.error || t('stores.errors.logSave'))
    }
  }

  async function handleConfirmDeleteStore() {
    if (!pendingDeleteStore) return
    setStoreError('')
    try {
      await api.delete(`/stores/${pendingDeleteStore.id}`)
      setPendingDeleteStore(null)
      if (selected?.id === pendingDeleteStore.id) {
        setSelected(null)
        setLog([])
      }
      await loadStores()
    } catch (err) {
      setStoreError(err.response?.data?.error || t('stores.errors.delete'))
      setPendingDeleteStore(null)
    }
  }

  const filteredStores = useMemo(() => {
    if (!search) return stores
    return stores.filter(store =>
      (store.name || '').toLowerCase().includes(search.toLowerCase()) ||
      (store.address || '').toLowerCase().includes(search.toLowerCase())
    )
  }, [stores, search])

  function handleMapFilterChange(key, value) {
    setMapFilters(prev => ({ ...prev, [key]: value }))
  }

  function formatDate(value) {
    if (!value) return '—'
    return new Date(value).toLocaleDateString(locale)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-semibold text-base-textMain">{t('stores.title')}</h2>
          <p className="text-sm text-base-textSoft">{regionLabel}</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <MagnifyingGlassIcon className="w-4 h-4 text-base-textSoft absolute left-2 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder={t('stores.logForm.selectStore')}
              className="pl-7 pr-3 py-2 border border-gray-700 bg-gray-900 text-base-textMain rounded-full text-sm w-56 focus:border-brand-primary focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => setMapOpen(true)}
            className="hidden md:inline-flex items-center gap-1 px-3 py-2 rounded-full border border-gray-700 text-sm text-base-textMain bg-base-surface hover:bg-gray-800"
          >
            <MapIcon className="w-4 h-4 text-brand-primary" />
            {t('stores.map.title')}
          </button>
          {canCreateStore && (
            <PrimaryButton
              onClick={() => setShowCreate(v => !v)}
              className="inline-flex items-center gap-1"
            >
              <PlusIcon className="w-4 h-4" />
              {t('stores.create.button')}
            </PrimaryButton>
          )}
        </div>
      </div>

      {storeError && <div className="text-sm text-status-error mb-1">{storeError}</div>}
      {/* יצירת חנות – בחלון צד */}

      {!canCreateStore && (
        <div className="bg-base-surface p-4 rounded-2xl shadow-sm border border-status-warning/30 text-status-warning">
          {t('stores.noPermission')}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)] items-start">
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
            {filteredStores.map(store => (
              <div
                key={store.id}
                className={`relative bg-base-surface rounded-2xl border flex flex-col gap-2 px-3 py-3 hover:border-brand-primary/50 hover:bg-gray-800 transition cursor-pointer ${
                  selected?.id === store.id ? 'border-brand-primary shadow-sm' : 'border-gray-700'
                }`}
                onClick={() => loadLog(store.id)}
              >
                <div className="flex items-start gap-2">
                  <div className="w-8 h-8 bg-brand-primary/20 rounded-full flex items-center justify-center text-brand-primary mt-0.5">
                    <BuildingStorefrontIcon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-medium text-sm truncate">{store.name}</div>
                      {canCreateStore && (
                        <DeletePillButton
                          label={t('stores.delete.short')}
                          onClick={() => setPendingDeleteStore(store)}
                        />
                      )}
                    </div>
                    <div className="text-[11px] text-base-textSoft truncate">
                      {store.address || t('stores.details.noAddress')}
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between text-[11px] text-base-textSoft mt-0.5">
                  <span className="truncate">
                    {t('stores.details.regionType', {
                      region: store.region_id || '—',
                      type: t(`stores.types.${store.type || 'flagship'}`, { defaultValue: store.type || 'store' }),
                      stands: store.stands_count || 0
                    })}
                  </span>
                  {typeof store.last_remaining_qty === 'number' && (
                    <span className="ml-2 px-2 py-0.5 rounded-full bg-brand-primary/20 text-brand-primary tabular-nums whitespace-nowrap">

              {canCreateStore && (
                <SideSheet
                  open={showCreate}
                  title={t('stores.create.button')}
                  onClose={() => setShowCreate(false)}
                >
                  <form
                    onSubmit={handleCreateStore}
                    className="flex flex-col px-4 py-4 gap-3 max-h-[calc(80vh-56px-56px)] overflow-y-auto"
                  >
                      {createError && (
                        <ErrorPanel>
                          {createError === 'store name exists'
                            ? t('stores.errors.duplicateName')
                            : createError}
                        </ErrorPanel>
                      )}
                      <input
                        className="border border-gray-700 bg-gray-900 text-base-textMain p-2 rounded focus:border-brand-primary focus:outline-none"
                        value={createForm.name}
                        onChange={e => setCreateForm({ ...createForm, name: e.target.value })}
                        placeholder={t('stores.create.name')}
                        required
                      />
                      <AddressAutocomplete
                        value={createForm.address}
                        onChange={addr => setCreateForm({ ...createForm, address: addr })}
                        onPlaceSelected={({ address, lat, lng }) =>
                          setCreateForm(prev => ({ ...prev, address: address || prev.address, latitude: lat, longitude: lng }))
                        }
                        placeholder={t('stores.create.address')}
                        className="border border-gray-700 bg-gray-900 text-base-textMain p-2 rounded focus:border-brand-primary focus:outline-none"
                      />
                      <input
                        className="border border-gray-700 bg-gray-900 text-base-textMain p-2 rounded focus:border-brand-primary focus:outline-none"
                        value={createForm.contact_name}
                        onChange={e => setCreateForm({ ...createForm, contact_name: e.target.value })}
                        placeholder={t('stores.create.contactName')}
                      />
                      <input
                        className="border border-gray-700 bg-gray-900 text-base-textMain p-2 rounded focus:border-brand-primary focus:outline-none"
                        value={createForm.contact_phone}
                        onChange={e => setCreateForm({ ...createForm, contact_phone: e.target.value })}
                        placeholder={t('stores.create.contactPhone')}
                      />
                      <div className="flex gap-2">
                        <select
                          className="border border-gray-700 bg-gray-900 text-base-textMain p-2 rounded flex-1 focus:border-brand-primary focus:outline-none"
                          value={createForm.type}
                          onChange={e => setCreateForm({ ...createForm, type: e.target.value })}
                        >
                          <option value="flagship">{t('stores.types.flagship')}</option>
                          <option value="popup">{t('stores.types.popup')}</option>
                          <option value="kiosk">{t('stores.types.kiosk')}</option>
                        </select>
                        <input
                          type="number"
                          min="0"
                          className="border border-gray-700 bg-gray-900 text-base-textMain p-2 rounded w-28 focus:border-brand-primary focus:outline-none"
                          value={createForm.stands_count}
                          onChange={e => setCreateForm({ ...createForm, stands_count: e.target.value })}
                          placeholder={t('stores.create.stands')}
                        />
                      </div>
                      <div className="flex gap-2 items-center">
                        <label className="flex items-center gap-2 text-sm text-base-textSoft">
                          {t('stores.create.region')}
                          <input
                            type="number"
                            className="border border-gray-700 bg-gray-900 text-base-textMain p-2 rounded w-20 focus:border-brand-primary focus:outline-none"
                            value={createForm.region_id}
                            onChange={e => setCreateForm({ ...createForm, region_id: Number(e.target.value) })}
                          />
                        </label>
                      </div>
                    <div className="flex justify-end gap-2 pt-2 border-t mt-2">
                      <SecondaryButton type="button" onClick={() => setShowCreate(false)}>
                        {t('common.cancel')}
                      </SecondaryButton>
                      <PrimaryButton type="submit">
                        {t('stores.create.button')}
                      </PrimaryButton>
                    </div>
                  </form>
                </SideSheet>
              )}
                      {store.last_remaining_qty}
                    </span>
                  )}
                </div>

                {pendingDeleteStore && pendingDeleteStore.id === store.id && (
                  <div className="absolute inset-0 rounded-2xl bg-base-surface/90 border border-status-error/30 flex items-center justify-center z-10">
                    <ConfirmDeleteCard
                      title={t('stores.delete.title')}
                      description={`${t('stores.delete.message')}`+`\n${store.name}`}
                      primaryLabel={t('stores.delete.confirm')}
                      secondaryLabel={t('common.cancel')}
                      onCancel={e => {
                        e?.stopPropagation?.()
                        setPendingDeleteStore(null)
                      }}
                      onConfirm={e => {
                        e?.stopPropagation?.()
                        handleConfirmDeleteStore()
                      }}
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
          {!filteredStores.length && <div className="text-base-textSoft mt-2">{t('stores.listEmpty')}</div>}
        </div>

        <div className="bg-base-surface rounded shadow p-4 xl:col-span-1 border border-gray-800">
          <div className="flex items-center gap-2 mb-3">
            <ClipboardDocumentListIcon className="w-5 h-5 text-brand-primary" />
            <h3 className="text-lg font-semibold text-base-textMain">{t('stores.inventoryLog')}</h3>
          </div>
          {loadingLog && <div className="text-base-textSoft">{t('common.loading')}</div>}
          {logError && <div className="text-status-error text-sm mb-2">{logError}</div>}
          {selected ? (
            <>
              <div className="mb-4 text-sm text-base-textSoft">
                <div className="font-medium text-base-textMain">{selected.name}</div>
                <div>{selected.address || t('stores.details.noAddress')}</div>
                <div>{t('stores.details.contact', { name: selected.contact_name || 'N/A', phone: selected.contact_phone || 'N/A' })}</div>
                <div>{t('stores.details.regionType', {
                  region: selected.region_id || '—',
                  type: t(`stores.types.${selected.type || 'flagship'}`, { defaultValue: selected.type || 'store' }),
                  stands: selected.stands_count || 0
                })}</div>
              </div>
              {/* Current stock summary derived from log */}
              {log.length > 0 && (
                <div className="mb-4 text-xs text-base-textSoft bg-base-surface/50 border border-gray-800 rounded-lg p-3 max-h-32 overflow-y-auto">
                  <div className="font-semibold mb-1">{t('stores.inventoryLog')} – {t('stores.map.units')}</div>
                  {Array.from(
                    log
                      .reduce((map, entry) => {
                        const key = entry.sku_id
                        const createdAt = new Date(entry.created_at)
                        const current = map.get(key)
                        if (!current || createdAt > new Date(current.created_at)) {
                          map.set(key, entry)
                        }
                        return map
                      }, new Map())
                      .values()
                  ).map(entry => (
                    <div key={entry.id} className="flex justify-between items-center py-0.5">
                      <span className="truncate">
                        {entry.sku_name || `SKU ${entry.sku_id}`}
                      </span>
                      <span className="tabular-nums text-base-textMain">{entry.remaining_qty}</span>
                    </div>
                  ))}
                </div>
              )}

              {canLogInventory ? (
                <form onSubmit={handleLogSubmit} className="grid gap-2 md:grid-cols-4 mb-4">
                  <input className="border border-gray-700 bg-gray-900 text-base-textMain p-2 rounded flex-1 focus:border-brand-primary focus:outline-none" placeholder={t('stores.logForm.sku')} value={logForm.sku_id} onChange={e => setLogForm({ ...logForm, sku_id: e.target.value })} required />
                  <input className="border border-gray-700 bg-gray-900 text-base-textMain p-2 rounded flex-1 focus:border-brand-primary focus:outline-none" placeholder={t('stores.logForm.supplied')} value={logForm.supplied_qty} onChange={e => setLogForm({ ...logForm, supplied_qty: e.target.value })} />
                  <input className="border border-gray-700 bg-gray-900 text-base-textMain p-2 rounded flex-1 focus:border-brand-primary focus:outline-none" placeholder={t('stores.logForm.remaining')} value={logForm.remaining_qty} onChange={e => setLogForm({ ...logForm, remaining_qty: e.target.value })} />
                  <button className="px-4 py-2 bg-brand-primary text-white rounded hover:bg-brand-primary/80" type="submit">{t('stores.logForm.button')}</button>
                </form>
              ) : (
                <div className="text-sm text-base-textSoft mb-3">{t('stores.logForm.viewOnly')}</div>
              )}
              <div className="max-h-80 overflow-y-auto border border-gray-800 rounded">
                <table className="min-w-full text-sm">
                  <thead className="bg-gray-900">
                    <tr>
                      <th className="px-3 py-2 text-left font-medium text-base-textMain">{t('stores.table.sku')}</th>
                      <th className="px-3 py-2 text-left font-medium text-base-textMain">{t('stores.table.supplied')}</th>
                      <th className="px-3 py-2 text-left font-medium text-base-textMain">{t('stores.table.remaining')}</th>
                      <th className="px-3 py-2 text-left font-medium text-base-textMain">{t('stores.table.recorded')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {log.map(entry => (
                      <tr key={entry.id} className="border-t border-gray-800">
                        <td className="px-3 py-2 text-base-textMain">{entry.sku_name || entry.sku_id}</td>
                        <td className="px-3 py-2 text-base-textMain">{entry.supplied_qty}</td>
                        <td className="px-3 py-2 text-base-textMain">{entry.remaining_qty}</td>
                        <td className="px-3 py-2 text-base-textSoft">{new Date(entry.created_at).toLocaleString(locale)}</td>
                      </tr>
                    ))}
                    {!log.length && (
                      <tr>
                        <td colSpan="4" className="px-3 py-3 text-center text-base-textSoft">{t('stores.logForm.noHistory')}</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className="text-sm text-base-textSoft">{t('stores.logForm.selectStore')}</div>
          )}
        </div>
      </div>

      {/* Right slide-over map panel */}
      {mapOpen && (
        <div className="fixed inset-0 z-40 flex justify-end">
          <div
            className="flex-1 bg-black/30"
            onClick={() => setMapOpen(false)}
          />
          <div className="w-full sm:w-[420px] md:w-[480px] h-full bg-base-surface shadow-xl border-l border-gray-800 flex flex-col">
            <div className="px-4 py-3 border-b border-gray-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MapIcon className="w-5 h-5 text-brand-primary" />
                <span className="font-semibold text-base-textMain text-sm">{t('stores.map.title')}</span>
              </div>
              <button
                type="button"
                onClick={() => setMapOpen(false)}
                className="p-1 rounded-full hover:bg-gray-800 text-base-textSoft"
              >
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>
            <div className="px-4 py-3 flex items-center justify-between text-xs gap-2 border-b border-gray-800">
              <label className="flex items-center gap-1 text-base-textSoft">
                <input
                  type="checkbox"
                  className="rounded border-gray-700 bg-gray-900"
                  checked={mapFilters.withStockOnly}
                  onChange={e => handleMapFilterChange('withStockOnly', e.target.checked)}
                />
                {t('stores.map.withStock', 'רק חנויות עם מלאי')}
              </label>
              <div className="flex items-center gap-1">
                <FunnelIcon className="w-4 h-4 text-base-textSoft" />
                <input
                  type="number"
                  min="1"
                  placeholder={t('stores.map.filterSku', 'SKU (רשות)')}
                  value={mapFilters.skuId}
                  onChange={e => handleMapFilterChange('skuId', e.target.value)}
                  className="border rounded px-2 py-1 text-xs w-24"
                />
              </div>
            </div>
            <div className="flex-1 overflow-hidden">
              <StoreMap
                withStockOnly={mapFilters.withStockOnly}
                skuId={mapFilters.skuId}
                onSelectStore={storeId => {
                  loadLog(storeId)
                }}
              />
            </div>
            {mapSelectedStore && (
              <div className="border-t border-gray-800 px-4 py-3 bg-gray-900 text-xs">
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-7 h-7 bg-brand-primary/20 rounded-full flex items-center justify-center text-brand-primary">
                    <BuildingStorefrontIcon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-sm truncate text-base-textMain">{mapSelectedStore.name}</div>
                    <div className="text-[11px] text-base-textSoft truncate">
                      {mapSelectedStore.address || t('stores.details.noAddress')}
                    </div>
                  </div>
                </div>
                <div className="text-[11px] text-base-textSoft flex justify-between items-center">
                  <span className="truncate">
                    {t('stores.details.regionType', {
                      region: mapSelectedStore.region_id || '—',
                      type: t(`stores.types.${mapSelectedStore.type || 'flagship'}`, { defaultValue: mapSelectedStore.type || 'store' }),
                      stands: mapSelectedStore.stands_count || 0
                    })}
                  </span>
                  {typeof mapSelectedStore.last_remaining_qty === 'number' && (
                    <span className="ml-2 px-2 py-0.5 rounded-full bg-brand-primary/20 border border-brand-primary/30 text-brand-primary tabular-nums whitespace-nowrap">
                      {mapSelectedStore.last_remaining_qty}
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
