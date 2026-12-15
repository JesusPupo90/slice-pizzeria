import { config } from '../config'

const TOKEN_KEY = 'slice_admin_token'

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token) {
  localStorage.setItem(TOKEN_KEY, token)
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY)
}

function buildQuery(params = {}) {
  const search = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return
    if (Array.isArray(value)) {
      value.forEach((item) => {
        if (item !== undefined && item !== null && item !== '') search.append(key, item)
      })
    } else {
      search.append(key, value)
    }
  })
  const qs = search.toString()
  return qs ? `?${qs}` : ''
}

function extractError(data, status) {
  if (data && typeof data.detail === 'string') return data.detail
  if (data && Array.isArray(data.detail)) {
    return data.detail.map((item) => item.msg || JSON.stringify(item)).join('. ')
  }
  return `Error ${status}`
}

async function request(path, { method = 'GET', body, auth = true, params } = {}) {
  const headers = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  const token = getToken()
  if (auth && token) headers.Authorization = `Bearer ${token}`

  let response
  try {
    response = await fetch(`${config.apiUrl}${path}${buildQuery(params)}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError('No se pudo conectar con el servidor. ¿Está corriendo la API?', 0)
  }

  if (response.status === 204) return null

  let data = null
  const text = await response.text()
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = null
    }
  }

  if (!response.ok) {
    if (auth && response.status === 401) {
      clearToken()
      window.dispatchEvent(new Event('slice:unauthorized'))
    }
    throw new ApiError(extractError(data, response.status), response.status)
  }
  return data
}

export const api = {
  login: (email, password) =>
    request('/auth/login', { method: 'POST', body: { email, password }, auth: false }),
  register: (payload) => request('/auth/register', { method: 'POST', body: payload, auth: false }),
  me: () => request('/accounts/me'),
  updateMe: (payload) => request('/accounts/me', { method: 'PATCH', body: payload }),

  listItems: (params) => request('/items', { params }),
  createItem: (payload) => request('/items', { method: 'POST', body: payload }),
  updateItem: (id, payload) => request(`/items/${id}`, { method: 'PATCH', body: payload }),
  deleteItem: (id) => request(`/items/${id}`, { method: 'DELETE' }),
  seedDemoItems: () => request('/items/seed-demo', { method: 'POST' }),

  listOrders: (params) => request('/orders', { params }),
  getOrder: (id) => request(`/orders/${id}`),
  createOrder: (payload) => request('/orders', { method: 'POST', body: payload }),
  updateOrder: (id, payload) => request(`/orders/${id}`, { method: 'PATCH', body: payload }),
  updateKitchen: (id, kitchenStatus) =>
    request(`/orders/${id}/kitchen`, { method: 'PATCH', body: { kitchen_status: kitchenStatus } }),

  addOrderItem: (orderId, payload) =>
    request(`/orders/${orderId}/items`, { method: 'POST', body: payload }),
  updateOrderItem: (orderId, orderItemId, quantity) =>
    request(`/orders/${orderId}/items/${orderItemId}`, {
      method: 'PATCH',
      body: { quantity },
    }),
  deleteOrderItem: (orderId, orderItemId) =>
    request(`/orders/${orderId}/items/${orderItemId}`, { method: 'DELETE' }),

  createPayment: (payload) => request('/payments', { method: 'POST', body: payload }),
  updatePayment: (id, payload) => request(`/payments/${id}`, { method: 'PATCH', body: payload }),

  listNotes: (orderId) => request(`/orders/${orderId}/notes`),
  createNote: (orderId, body) =>
    request(`/orders/${orderId}/notes`, { method: 'POST', body: { body } }),

  listEvents: (orderId) => request(`/orders/${orderId}/events`),
  history: (params) => request('/orders/history', { params }),
  report: (params) => request('/orders/reports', { params }),
}
