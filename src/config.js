const rawApiUrl = import.meta.env.APP_API_URL || 'http://localhost:8000'

export const config = {
  apiUrl: String(rawApiUrl).replace(/\/$/, ''),
  defaultTenantSlug: 'slice-pizzeria',
}
