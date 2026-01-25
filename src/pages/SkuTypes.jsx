import React, { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import api, { isAdmin } from '../api'
import { PhotoIcon } from '@heroicons/react/24/outline'
import SideSheet from '../components/ui/SideSheet'
import ErrorPanel from '../components/ui/ErrorPanel'
import ConfirmDeleteCard from '../components/ui/ConfirmDeleteCard'
import PrimaryButton from '../components/ui/PrimaryButton'
import SecondaryButton from '../components/ui/SecondaryButton'

export default function SkuTypes() {
  const [items, setItems] = useState([])
  const [name, setName] = useState('')
  const [barcode, setBarcode] = useState('')
  const [image, setImage] = useState(null)
  const [editing, setEditing] = useState(null)
  const [editName, setEditName] = useState('')
  const [editBarcode, setEditBarcode] = useState('')
  const [pendingDelete, setPendingDelete] = useState(null)
  const [editImage, setEditImage] = useState(null)
  const [previewItem, setPreviewItem] = useState(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [createError, setCreateError] = useState('')
  const { t } = useTranslation()
  useEffect(() => { fetchList() }, [])
  function fetchList() {
    api.get('/warehouse/sku-types').then(r => setItems(r.data)).catch(() => setItems([]))
  }
  async function create(e) {
    e.preventDefault()
    if (!name) return
    setCreateError('')
    let image_url = null
    if (image) {
      const fd = new FormData()
      fd.append('file', image)
      const up = await api.post('/files/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } }).catch(() => null)
      if (up && up.data && up.data.file) image_url = `/uploads/${up.data.file}`
    }
    try {
      await api.post('/warehouse/sku-types', { name, image_url, barcode_value: barcode || null })
      setName('')
      setBarcode('')
      setImage(null)
      setCreateOpen(false)
      fetchList()
    } catch (err) {
      const msg = err.response?.data?.error || t('sku.errors.create')
      setCreateError(msg)
    }
  }

  async function startEdit(item) {
    setEditing(item.id)
    setEditName(item.name || '')
    setEditBarcode(item.barcode_value || '')
    setEditImage(null)
  }

  async function saveEdit(id) {
    const payload = { name: editName, barcode_value: editBarcode || null }
    let image_url = null
    if (editImage) {
      const fd = new FormData()
      fd.append('file', editImage)
      const up = await api
        .post('/files/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
        .catch(() => null)
      if (up && up.data && up.data.file) image_url = `/uploads/${up.data.file}`
    }
    if (image_url) payload.image_url = image_url

    if (!editImage && editName === '') {
      // nothing changed
    }

    await api.put(`/warehouse/sku-types/${id}`, payload).catch(() => {})
    setEditing(null)
    setEditName('')
    setEditBarcode('')
    setEditImage(null)
    fetchList()
  }

  async function removeConfirmed(id) {
    await api.delete(`/warehouse/sku-types/${id}`).catch(() => {})
    setPendingDelete(null)
    fetchList()
  }
  return (
    <div className="relative">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-2xl font-semibold text-base-textMain">{t('sku.title')}</h2>
        {isAdmin() && (
          <PrimaryButton onClick={() => setCreateOpen(true)}>
            {t('sku.buttons.create')}
          </PrimaryButton>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.length === 0 && <div className="text-base-textSoft">{t('sku.noTypes')}</div>}
        {items.map(i => (
          <div
            key={i.id}
            className="p-4 rounded-2xl shadow-sm border flex flex-col gap-3 hover:border-brand-primary/50 hover:shadow-md transition bg-base-surface border-gray-800"
          >
            <div className="flex items-start gap-4">
              <button
                type="button"
                className="w-28 h-28 bg-gray-900 rounded-2xl flex items-center justify-center text-base-textSoft overflow-hidden group shadow-inner relative"
                onClick={() => i.image_url && setPreviewItem(i)}
              >
                {i.image_url ? (
                  <img
                    src={i.image_url}
                    alt={i.name || 'thumb'}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-200"
                  />
                ) : (
                  <PhotoIcon className="w-9 h-9" />
                )}
                {i.image_url && editing === i.id && (
                  <button
                    type="button"
                    onClick={e => {
                      e.stopPropagation()
                      setEditImage(null)
                      // clear image_url on save
                      setItems(prev => prev.map(x => (x.id === i.id ? { ...x, image_url: null } : x)))
                    }}
                    className="absolute top-1 right-1 bg-black/60 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs"
                  >
                    ×
                  </button>
                )}
              </button>
              <div className="flex-1">
                {editing === i.id ? (
                  <>
                    <input
                      value={editName}
                      onChange={e => setEditName(e.target.value)}
                      className="border border-gray-700 bg-gray-900 text-base-textMain p-1 rounded w-full mb-2 focus:border-brand-primary focus:outline-none"
                    />
                    <input
                      type="text"
                      value={editBarcode}
                      onChange={e => setEditBarcode(e.target.value.replace(/\D/g, ''))}
                      className="border border-gray-700 bg-gray-900 text-base-textMain p-1 rounded w-full mb-2 focus:border-brand-primary focus:outline-none font-mono text-xs"
                      placeholder={t('sku.barcodePlaceholder')}
                    />
                    <div className="flex items-center gap-2 text-xs text-base-textSoft mt-1">
                      <input
                        type="file"
                        onChange={e => setEditImage(e.target.files[0])}
                        className="text-xs"
                      />
                      {editImage && <span className="truncate">{editImage.name}</span>}
                    </div>
                  </>
                ) : (
                  <div>
                    <div className="font-medium text-sm mb-1 break-words">{i.name}</div>
                    {i.barcode_value && (
                      <div className="text-xs text-base-textSoft font-mono mb-1">{i.barcode_value}</div>
                    )}
                  </div>
                )}
              </div>
            </div>
            <div className="flex gap-2 justify-end">
              {editing === i.id ? (
                <>
                  <button onClick={() => saveEdit(i.id)} className="px-3 py-1 bg-status-success text-white rounded-full hover:bg-status-success/80">{t('sku.buttons.save')}</button>
                  <button onClick={() => setEditing(null)} className="px-3 py-1 bg-gray-700 text-base-textMain rounded-full hover:bg-gray-600">{t('sku.buttons.cancel')}</button>
                </>
              ) : (
                <>
                  {isAdmin() && <button onClick={() => startEdit(i)} className="px-3 py-1 bg-status-warning text-gray-900 rounded-full hover:bg-status-warning/80">{t('sku.buttons.edit')}</button>}
                  {isAdmin() && (
                    <button
                      type="button"
                      onClick={() => setPendingDelete(i)}
                      className="px-3 py-1 bg-status-error text-white rounded-full hover:bg-status-error/80"
                    >
                      {t('sku.buttons.delete')}
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        ))}
      </div>

      {pendingDelete && (
        <div className="fixed inset-0 z-30 pointer-events-none">
          <div className="absolute inset-0" onClick={() => setPendingDelete(null)} />
          <div className="absolute inset-0 flex items-start justify-center sm:justify-end mt-24 mr-6">
            <ConfirmDeleteCard
              title={t('sku.deleteConfirm')}
              description={pendingDelete.name ? pendingDelete.name : `SKU #${pendingDelete.id}`}
              primaryLabel={t('sku.buttons.delete')}
              secondaryLabel={t('sku.buttons.cancel')}
              onCancel={() => setPendingDelete(null)}
              onConfirm={() => removeConfirmed(pendingDelete.id)}
            />
          </div>
        </div>
      )}

      {createOpen && isAdmin() && (
        <SideSheet
          open={createOpen}
          title={t('sku.title')}
          onClose={() => setCreateOpen(false)}
        >
          <form onSubmit={create} className="flex flex-col px-4 py-4 gap-4 max-h-[calc(80vh-56px-56px)] overflow-y-auto">
              {createError && (
                <ErrorPanel>
                  {createError === 'sku name exists'
                    ? t('sku.errors.duplicateName')
                    : createError}
                </ErrorPanel>
              )}
              <div className="space-y-2">
                <label className="text-xs text-base-textSoft">{t('sku.newPlaceholder')}</label>
                <input
                  className="border border-gray-700 bg-gray-900 text-base-textMain p-2 rounded w-full focus:border-brand-primary focus:outline-none"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder={t('sku.newPlaceholder')}
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs text-base-textSoft">{t('files.upload')}</label>
                <input
                  type="file"
                  onChange={e => setImage(e.target.files[0])}
                  className="text-xs"
                />
                {image && (
                  <div className="flex items-center gap-3 text-xs text-base-textSoft mt-2">
                    <div className="w-16 h-16 rounded-xl border border-dashed border-brand-primary/30 overflow-hidden bg-brand-primary/10 flex items-center justify-center">
                      <img src={URL.createObjectURL(image)} alt="preview" className="w-full h-full object-cover" />
                    </div>
                    <span className="truncate">{image.name}</span>
                  </div>
                )}
              </div>
              <div className="space-y-2">
                <label className="text-xs text-base-textSoft">{t('sku.barcode')}</label>
                <input
                  type="text"
                  className="border border-gray-700 bg-gray-900 text-base-textMain p-2 rounded w-full focus:border-brand-primary focus:outline-none font-mono"
                  value={barcode}
                  onChange={e => setBarcode(e.target.value.replace(/\D/g, ''))}
                  placeholder={t('sku.barcodePlaceholder')}
                />
                {barcode && (
                  <div className="text-xs text-base-textSoft">
                    {barcode.length} {t('sku.barcodeDigits')}
                  </div>
                )}
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t mt-2">
                <SecondaryButton type="button" onClick={() => setCreateOpen(false)}>
                  {t('sku.buttons.cancel')}
                </SecondaryButton>
                <PrimaryButton type="submit">
                  {t('sku.buttons.create')}
                </PrimaryButton>
              </div>
            </form>
        </SideSheet>
      )}

      {previewItem && previewItem.image_url && (
        <div className="fixed inset-0 z-40 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/50" onClick={() => setPreviewItem(null)} />
          <div className="relative bg-base-surface rounded-3xl shadow-2xl max-w-5xl w-full mx-4 overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-800">
              <div className="font-semibold text-base-textMain truncate">{previewItem.name || `SKU #${previewItem.id}`}</div>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="text-base-textSoft hover:text-base-textMain text-lg leading-none"
              >
                ×
              </button>
            </div>
            <div className="bg-black flex items-center justify-center">
              <img
                src={previewItem.image_url}
                alt={previewItem.name || 'preview'}
                className="max-h-[85vh] max-w-full object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
