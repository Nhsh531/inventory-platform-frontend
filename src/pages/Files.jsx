import React, { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import api, { isAdmin, isAuthenticated } from '../api'
import { PaperClipIcon, ArrowDownTrayIcon, TrashIcon } from '@heroicons/react/24/outline'

export default function Files() {
  const [files, setFiles] = useState([])
  const [file, setFile] = useState(null)
  const [error, setError] = useState('')
  const [busyDelete, setBusyDelete] = useState('')
  const { t, i18n } = useTranslation()
  const locale = useMemo(() => (i18n.language === 'he' ? 'he-IL' : 'en-US'), [i18n.language])

  useEffect(() => {
    if (!isAuthenticated()) return
    fetchList()
  }, [])

  async function fetchList() {
    try {
      const r = await api.get('/files')
      setFiles(r.data)
      setError('')
    } catch (err) {
      setError(err.response?.data?.error || t('files.loadFailed'))
    }
  }

  async function upload(e) {
    e.preventDefault()
    if (!file) return
    const fd = new FormData()
    fd.append('file', file)
    try {
      await api.post('/files/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
      setFile(null)
      fetchList()
    } catch (err) {
      setError(err.response?.data?.error || t('files.uploadFailed'))
    }
  }

  async function remove(name) {
    if (!window.confirm(t('common.confirmDelete'))) return
    setBusyDelete(name)
    try {
      await api.delete(`/files/${encodeURIComponent(name)}`)
      await fetchList()
    } catch (err) {
      setError(err.response?.data?.error || t('files.deleteFailed'))
    } finally {
      setBusyDelete('')
    }
  }

  const apiBase = useMemo(() => {
    if (!api.defaults.baseURL || api.defaults.baseURL === '/') return ''
    return api.defaults.baseURL.replace(/\/$/, '')
  }, [])

  function formatSize(bytes) {
    if (!bytes && bytes !== 0) return '—'
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  function formatDate(ts) {
    if (!ts) return '—'
    return new Date(ts).toLocaleString(locale)
  }

  return (
    <div>
      <h2 className="text-2xl font-semibold mb-4">{t('files.title')}</h2>
      {error && <div className="text-sm text-status-error mb-3">{error}</div>}
      {isAdmin() ? (
        <form onSubmit={upload} className="mb-4 bg-base-surface p-4 rounded-xl border border-dashed border-brand-primary/30 flex items-center gap-3">
          <PaperClipIcon className="w-5 h-5 text-brand-primary" />
          <input type="file" onChange={e => setFile(e.target.files[0])} className="text-sm text-base-textMain file:text-base-textMain file:bg-base-surface file:border file:border-gray-700 file:rounded file:px-3 file:py-1" />
          <button type="submit" className="ml-auto px-4 py-2 bg-brand-primary text-white rounded-full shadow-brand-soft hover:shadow-lg transition">{t('files.upload')}</button>
        </form>
      ) : (
        <div className="mb-4 text-base-textSoft">{t('files.noPermission')}</div>
      )}

      <div className="space-y-2">
        {files.map(f => (
          <div key={f.name} className="bg-base-surface p-3 rounded-xl border border-gray-800 flex flex-col gap-3 hover:bg-gray-800/50 transition">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-brand-primary/20 rounded-full flex items-center justify-center text-brand-primary">
                <PaperClipIcon className="w-5 h-5" />
              </div>
              <div>
                <a className="text-brand-primary font-medium hover:text-brand-teal" href={`${apiBase}${f.url}`} target="_blank" rel="noreferrer">{f.name}</a>
                <div className="text-xs text-base-textSoft">{formatSize(f.size)} · {formatDate(f.uploaded_at)}</div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <a className="text-base-textSoft hover:text-base-textMain flex items-center gap-1" href={`${apiBase}${f.url}`} target="_blank" rel="noreferrer">
                <ArrowDownTrayIcon className="w-4 h-4" /> {t('files.download')}
              </a>
              {isAdmin() && (
                <button type="button" onClick={() => remove(f.name)} disabled={busyDelete === f.name} className="text-status-error flex items-center gap-1 disabled:opacity-50 hover:text-status-error/80">
                  <TrashIcon className="w-4 h-4" /> {busyDelete === f.name ? t('files.deleting') : t('files.delete')}
                </button>
              )}
            </div>
          </div>
        ))}
        {!files.length && <div className="text-base-textSoft text-center py-8">{t('files.empty')}</div>}
      </div>
    </div>
  )
}
