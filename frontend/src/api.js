const BASE_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'

function getToken() {
  return localStorage.getItem('access_token')
}

function clearToken() {
  localStorage.removeItem('access_token')
}

async function apiRequest(path, options = {}) {
  const token = getToken()

  const headers = {
    ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  }

  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
  })

  if (response.status === 401) {
    clearToken()
    window.location.reload()
    throw new Error('Session expired. Please log in again.')
  }

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}))
    throw new Error(errorBody.detail || `Request failed: ${response.status}`)
  }

  return response.json()
}

async function apiRequestBlob(path) {
  const token = getToken()

  const response = await fetch(`${BASE_URL}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })

  if (response.status === 401) {
    clearToken()
    window.location.reload()
    throw new Error('Session expired. Please log in again.')
  }

  if (!response.ok) {
    throw new Error(`Request failed: ${response.status}`)
  }

  return response.blob()
}

export { apiRequest, apiRequestBlob, getToken, clearToken }