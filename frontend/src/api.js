const BASE_URL = 'http://127.0.0.1:8000'

function getToken() {
  return localStorage.getItem('access_token')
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

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}))
    throw new Error(errorBody.detail || `Request failed: ${response.status}`)
  }

  return response.json()
}

export { apiRequest, getToken }