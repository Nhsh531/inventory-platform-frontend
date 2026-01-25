import axios from 'axios'

const apiBase = import.meta.env.VITE_API_URL || (import.meta.env.PROD ? '/' : 'http://localhost:3000')

const api = axios.create({
  baseURL: apiBase
})

export default api

// Attach token if available
api.interceptors.request.use(cfg => {
  try {
    const t = localStorage.getItem('token')
    if (t) cfg.headers.Authorization = `Bearer ${t}`
  } catch (e) {}
  return cfg
})

// small JWT decode helper (no signature check) to read role and tenant_id
export function getUserFromToken() {
  try {
    const t = localStorage.getItem('token')
    if (!t) return null
    const p = t.split('.')[1]
    const base64 = p.replace(/-/g,'+').replace(/_/g,'/')
    const decoded = typeof atob === 'function' ? atob(base64) : Buffer.from(base64, 'base64').toString('utf8')
    return JSON.parse(decoded)
  } catch (e) { return null }
}

export function isAdmin() {
  const u = getUserFromToken()
  return u && u.role === 'admin'
}

export function isManager() {
  const u = getUserFromToken()
  return u && u.role === 'manager'
}

export function isAuthenticated() {
  return !!localStorage.getItem('token')
}

// Get tenant_id from JWT token
export function getTenantId() {
  const u = getUserFromToken()
  return u?.tenant_id || null
}

// Store tenant context on login
export function setTenantContext(tenantId) {
  if (tenantId) {
    localStorage.setItem('tenant_id', String(tenantId))
  }
}

// Clear tenant context on logout
export function clearTenantContext() {
  localStorage.removeItem('tenant_id')
}

// Get stored tenant_id
export function getStoredTenantId() {
  return localStorage.getItem('tenant_id')
}
