import React, { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import api, { getUserFromToken, isAdmin, isManager } from '../api'
import SideSheet from '../components/ui/SideSheet'
import ErrorPanel from '../components/ui/ErrorPanel'
import PrimaryButton from '../components/ui/PrimaryButton'
import SecondaryButton from '../components/ui/SecondaryButton'
import ConfirmDeleteCard from '../components/ui/ConfirmDeleteCard'

const roleOptions = ['admin', 'manager', 'worker']

export default function Users() {
  const [users, setUsers] = useState([])
  const [editDrafts, setEditDrafts] = useState({})
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')
  const [loading, setLoading] = useState(false)
  const [savingId, setSavingId] = useState(null)
  const [pendingDeleteUser, setPendingDeleteUser] = useState(null)
  const [creating, setCreating] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const [createError, setCreateError] = useState('')
  const { t } = useTranslation()
  const viewer = getUserFromToken()
  const adminUser = isAdmin()
  const managerUser = isManager()
  const canManageUsers = adminUser || managerUser
  const viewerRegionId = viewer?.region_id ?? null
  const viewerRegionValue = viewerRegionId == null ? '' : String(viewerRegionId)
  const managerMissingRegion = managerUser && viewerRegionId == null

  const makeInitialCreateForm = () => ({
    name: '',
    email: '',
    password: '',
    role: 'worker',
    region_id: adminUser ? '' : viewerRegionValue
  })

  const [createForm, setCreateForm] = useState(makeInitialCreateForm)

  useEffect(() => {
    if (managerUser) {
      setCreateForm(prev => {
        if (prev.role === 'worker' && prev.region_id === viewerRegionValue) return prev
        return { ...prev, role: 'worker', region_id: viewerRegionValue }
      })
    }
  }, [managerUser, viewerRegionValue])

  async function loadUsers() {
    if (!canManageUsers) return
    setLoading(true)
    setError('')
    try {
      const r = await api.get('/auth/users')
      setUsers(r.data)
      const drafts = {}
      r.data.forEach(u => {
        drafts[u.id] = {
          name: u.name || '',
          role: u.role || 'worker',
          region_id: u.region_id ?? '',
          password: ''
        }
      })
      setEditDrafts(drafts)
    } catch (err) {
      setError(err.response?.data?.error || t('users.errors.load'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadUsers()
  }, [canManageUsers])

  function updateDraft(id, field, value) {
    setEditDrafts(d => ({
      ...d,
      [id]: {
        ...d[id],
        [field]: value
      }
    }))
  }

  async function handleSave(id) {
    if (!adminUser) return
    const draft = editDrafts[id]
    if (!draft) return
    const original = users.find(u => u.id === id)
    const payload = {}
    if (draft.name !== original.name) payload.name = draft.name
    if (draft.role !== original.role) payload.role = draft.role
    const regionValue = draft.region_id === '' ? null : Number(draft.region_id)
    if (regionValue !== original.region_id) payload.region_id = regionValue
    if (draft.password) payload.password = draft.password
    if (Object.keys(payload).length === 0) {
      setStatus(t('users.status.noChanges'))
      return
    }
    setSavingId(id)
    setError('')
    setStatus('')
    try {
      await api.patch(`/auth/users/${id}`, payload)
      setStatus(t('users.status.updated'))
      updateDraft(id, 'password', '')
      await loadUsers()
    } catch (err) {
      setError(err.response?.data?.error || t('users.errors.update'))
    } finally {
      setSavingId(null)
    }
  }

  async function handleDelete(id) {
    if (!adminUser) return
    setSavingId(id)
    setError('')
    setStatus('')
    try {
      await api.delete(`/auth/users/${id}`)
      setStatus(t('users.status.deleted'))
      setPendingDeleteUser(null)
      await loadUsers()
    } catch (err) {
      setError(err.response?.data?.error || t('users.errors.delete'))
    } finally {
      setSavingId(null)
    }
  }

  async function handleCreate(e) {
    e.preventDefault()
    if (!canManageUsers) return
    if (managerMissingRegion) {
      setError(t('users.managerNeedsRegion'))
      return
    }
    setCreating(true)
    setError('')
    setCreateError('')
    setStatus('')
    try {
      const payload = {
        name: createForm.name,
        email: createForm.email,
        password: createForm.password,
        role: adminUser ? createForm.role : 'worker',
        region_id: adminUser
          ? (createForm.region_id === '' ? null : Number(createForm.region_id))
          : viewerRegionId
      }
      await api.post('/auth/users', payload)
      setStatus(t('users.status.created'))
      setCreateForm(makeInitialCreateForm())
      await loadUsers()
    } catch (err) {
      const msg = err.response?.data?.error || t('users.errors.create')
      setCreateError(msg)
    } finally {
      setCreating(false)
    }
  }

  if (!canManageUsers) return <div className="bg-base-surface p-6 rounded shadow border border-gray-800">{t('common.accessDeniedAdminManager')}</div>

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h2 className="text-2xl font-semibold text-base-textMain">{t('users.title')}</h2>
          {loading && <span className="text-sm text-base-textSoft">{t('common.loading')}</span>}
        </div>
        <PrimaryButton
          type="button"
          onClick={() => setCreateOpen(true)}
        >
          {t('users.create.button')}
        </PrimaryButton>
      </div>
      {managerUser && <div className="text-sm text-base-textSoft">{t('users.managerNotice')}</div>}
      {managerMissingRegion && <div className="text-sm text-status-warning">{t('users.managerNeedsRegion')}</div>}
      {error && <div className="text-sm text-status-error">{error}</div>}
      {status && <div className="text-sm text-status-success">{status}</div>}

      <div className="bg-base-surface rounded-xl border border-gray-800 overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="bg-base-surface border-b border-gray-800">
            <tr>
              <th className="px-3 py-2 text-left text-base-textMain">{t('users.table.name')}</th>
              <th className="px-3 py-2 text-left text-base-textMain">{t('users.table.email')}</th>
              <th className="px-3 py-2 text-left text-base-textMain">{t('users.table.role')}</th>
              <th className="px-3 py-2 text-left text-base-textMain">{t('users.table.region')}</th>
              <th className="px-3 py-2 text-left text-base-textMain">{t('users.table.password')}</th>
              <th className="px-3 py-2 text-left text-base-textMain">{t('users.table.actions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-800">
            {users.map(user => {
              const draft = editDrafts[user.id] || { name: '', role: 'worker', region_id: '', password: '' }
              return (
                <tr key={user.id} className="hover:bg-gray-800/50 transition-colors">
                  <td className="px-3 py-2">
                    {adminUser ? (
                      <input className="border border-gray-700 bg-gray-900 text-base-textMain p-2 rounded w-full focus:border-brand-primary focus:outline-none" value={draft.name} onChange={e => updateDraft(user.id, 'name', e.target.value)} />
                    ) : (
                      <span className="text-base-textMain">{user.name || '—'}</span>
                    )}
                  </td>
                  <td className="px-3 py-2 text-base-textSoft">{user.email}</td>
                  <td className="px-3 py-2">
                    {adminUser ? (
                      <select className="border border-gray-700 bg-gray-900 text-base-textMain p-2 rounded w-full focus:border-brand-primary focus:outline-none" value={draft.role} onChange={e => updateDraft(user.id, 'role', e.target.value)}>
                        {roleOptions.map(role => <option key={role} value={role}>{t(`roles.${role}`)}</option>)}
                      </select>
                    ) : (
                      <span className="text-base-textMain capitalize">{t(`roles.${user.role}`, { defaultValue: user.role })}</span>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    {adminUser ? (
                      <input type="number" className="border border-gray-700 bg-gray-900 text-base-textMain p-2 rounded w-full focus:border-brand-primary focus:outline-none" value={draft.region_id ?? ''} onChange={e => updateDraft(user.id, 'region_id', e.target.value)} />
                    ) : (
                      <span className="text-base-textMain">{user.region_id ?? '—'}</span>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    {adminUser ? (
                      <input className="border border-gray-700 bg-gray-900 text-base-textMain p-2 rounded w-full focus:border-brand-primary focus:outline-none placeholder:text-base-textSoft" type="password" placeholder="Leave blank" value={draft.password} onChange={e => updateDraft(user.id, 'password', e.target.value)} />
                    ) : (
                      <span className="text-xs text-base-textSoft">{t('common.adminOnly')}</span>
                    )}
                  </td>
                  <td className="px-3 py-2 space-x-2 text-center">
                    {adminUser ? (
                      <>
                        <button type="button" onClick={() => handleSave(user.id)} disabled={savingId === user.id} className="px-3 py-1 bg-brand-primary text-white rounded disabled:opacity-60">{t('common.save')}</button>
                        <button
                          type="button"
                          onClick={() => setPendingDeleteUser(user)}
                          disabled={savingId === user.id}
                          className="px-3 py-1 bg-status-error/20 text-status-error rounded disabled:opacity-60"
                        >
                          {t('common.delete')}
                        </button>
                      </>
                    ) : (
                      <span className="text-xs uppercase tracking-wide text-base-textSoft">{t('users.noActions')}</span>
                    )}
                  </td>
                </tr>
              )
            })}
            {!users.length && (
              <tr>
                <td colSpan="6" className="px-3 py-6 text-center text-base-textSoft">{t('users.noUsers')}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {pendingDeleteUser && (
        <div className="fixed inset-0 z-40 flex items-start justify-center sm:justify-end mt-24 mr-6 pointer-events-none">
          <div
            className="absolute inset-0"
            onClick={() => setPendingDeleteUser(null)}
          />
          <div className="relative pointer-events-auto">
            <ConfirmDeleteCard
              title={t('users.deleteConfirm')}
              description={pendingDeleteUser.email || pendingDeleteUser.name || `User #${pendingDeleteUser.id}`}
              primaryLabel={t('common.delete')}
              secondaryLabel={t('common.cancel')}
              onCancel={() => setPendingDeleteUser(null)}
              onConfirm={() => handleDelete(pendingDeleteUser.id)}
            />
          </div>
        </div>
      )}

      {createOpen && (
        <SideSheet
          open={createOpen}
          title={t('users.create.button')}
          onClose={() => setCreateOpen(false)}
        >
          <form onSubmit={handleCreate} className="flex flex-col px-4 py-4 gap-3 max-h-[calc(80vh-56px-56px)] overflow-y-auto">
              {createError && (
                <ErrorPanel>
                  {createError === 'email exists'
                    ? t('users.errors.emailExists')
                    : createError === 'user name exists'
                      ? t('users.errors.duplicateName')
                      : createError}
                </ErrorPanel>
              )}
              <input
                className="border p-2 rounded"
                placeholder={t('users.create.name')}
                value={createForm.name}
                onChange={e => setCreateForm({ ...createForm, name: e.target.value })}
                required
              />
              <input
                className="border p-2 rounded"
                placeholder={t('users.create.email')}
                type="email"
                value={createForm.email}
                onChange={e => setCreateForm({ ...createForm, email: e.target.value })}
                required
              />
              <input
                className="border p-2 rounded"
                placeholder={t('users.create.password')}
                value={createForm.password}
                onChange={e => setCreateForm({ ...createForm, password: e.target.value })}
                required
              />
              {adminUser && (
                <select
                  className="border p-2 rounded"
                  value={createForm.role}
                  onChange={e => setCreateForm({ ...createForm, role: e.target.value })}
                >
                  {roleOptions.map(role => (
                    <option key={role} value={role}>
                      {t(`roles.${role}`)}
                    </option>
                  ))}
                </select>
              )}
              {adminUser ? (
                <input
                  className="border p-2 rounded"
                  placeholder={t('users.create.region')}
                  type="number"
                  value={createForm.region_id}
                  onChange={e => setCreateForm({ ...createForm, region_id: e.target.value })}
                />
              ) : (
                <div className="border border-gray-700 rounded p-2 bg-gray-900 text-sm">
                  <div className="text-base-textSoft">{t('common.region')}</div>
                  <div className="text-base-textMain font-medium">{viewerRegionValue || t('common.unassigned')}</div>
                </div>
              )}
              <div className="flex justify-end gap-2 pt-2 border-t mt-2">
                <SecondaryButton
                  type="button"
                  onClick={() => setCreateOpen(false)}
                >
                  {t('common.cancel')}
                </SecondaryButton>
                <PrimaryButton
                  type="submit"
                  disabled={creating || managerMissingRegion}
                >
                  {creating ? t('common.loading') : t('users.create.button')}
                </PrimaryButton>
              </div>
            </form>
        </SideSheet>
      )}
    </div>
  )
}
