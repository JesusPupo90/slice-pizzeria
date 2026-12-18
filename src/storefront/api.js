import { config } from '../config'

export class StorefrontApiError extends Error {
  constructor(message, status) {
    super(message)
    this.name = 'StorefrontApiError'
    this.status = status
  }
}

function extractError(data, status) {
  if (data && typeof data.detail === 'string') return data.detail
  if (data && Array.isArray(data.detail)) {
    return data.detail.map((item) => item.msg || JSON.stringify(item)).join('. ')
  }
  return `Error ${status}`
}

async function request(path, { method = 'GET', body } = {}) {
  const headers = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  let response
  try {
    response = await fetch(`${config.apiUrl}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new StorefrontApiError(
      'No se pudo conectar con el servidor. ¿Está corriendo la API?',
      0,
    )
  }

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
    throw new StorefrontApiError(extractError(data, response.status), response.status)
  }
  return data
}

function withLang(path, lang) {
  if (!lang) return path
  return `${path}${path.includes('?') ? '&' : '?'}lang=${encodeURIComponent(lang)}`
}

export function getDefaultMenu(lang) {
  return request(withLang('/public/menu', lang))
}

export function getPublicMenu(slug, lang) {
  return request(withLang(`/public/${encodeURIComponent(slug)}/menu`, lang))
}

export function createPublicOrder(slug, payload) {
  return request(`/public/${encodeURIComponent(slug)}/orders`, { method: 'POST', body: payload })
}

export function getTrack(code) {
  return request(`/track/${encodeURIComponent(code)}`)
}

export function getTrackSummary(code, lang) {
  return request(withLang(`/track/${encodeURIComponent(code)}/summary`, lang))
}

export function getTrackTimeline(code, afterId) {
  const qs = afterId ? `?after_id=${encodeURIComponent(afterId)}` : ''
  return request(`/track/${encodeURIComponent(code)}/timeline${qs}`)
}
