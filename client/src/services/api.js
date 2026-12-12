const STORAGE_TOKEN = 'sm_staff_token'
const STORAGE_USER = 'sm_staff_user'

export function getStoredAuth() {
  try {
    const token = localStorage.getItem(STORAGE_TOKEN)
    const userRaw = localStorage.getItem(STORAGE_USER)
    const user = userRaw ? JSON.parse(userRaw) : null
    return { token, user }
  } catch {
    return { token: null, user: null }
  }
}

export function setStoredAuth(token, user) {
  if (token && user) {
    localStorage.setItem(STORAGE_TOKEN, token)
    localStorage.setItem(STORAGE_USER, JSON.stringify(user))
  } else {
    localStorage.removeItem(STORAGE_TOKEN)
    localStorage.removeItem(STORAGE_USER)
  }
}

export function getMesaSesionToken(codigoMesa) {
  return localStorage.getItem(`sm_sesion_${codigoMesa}`) || ''
}

export function setMesaSesionToken(codigoMesa, token) {
  if (token) {
    localStorage.setItem(`sm_sesion_${codigoMesa}`, token)
  }
}

export async function apiFetch(path, options = {}) {
  const { token } = getStoredAuth()
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  }

  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`
  }

  const res = await fetch(path, {
    ...options,
    headers
  })

  const contentType = res.headers.get('content-type') || ''
  const data = contentType.includes('application/json') ? await res.json() : await res.text()

  if (!res.ok) {
    const msg = (data && data.message) || (data && data.error) || `Error ${res.status}`
    const err = new Error(msg)
    err.status = res.status
    err.data = data
    throw err
  }

  return data
}
