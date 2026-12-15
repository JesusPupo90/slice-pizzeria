import { useSyncExternalStore } from 'react'
import AdminApp from './admin/AdminApp'
import Storefront from './storefront/Storefront'
import TrackerPage from './tracker/TrackerPage'
import { config } from './config'

function subscribeHash(callback) {
  window.addEventListener('hashchange', callback)
  return () => window.removeEventListener('hashchange', callback)
}

function getHashSnapshot() {
  return window.location.hash
}

function parseRoute(hash) {
  if (hash.startsWith('#/admin')) {
    return { name: 'admin' }
  }
  if (hash === '#/track' || hash.startsWith('#/track/')) {
    const rest = hash.slice('#/track'.length).replace(/^\/+/, '')
    return { name: 'track', code: rest ? decodeURIComponent(rest.split('/')[0]) : null }
  }
  if (hash.startsWith('#/r/')) {
    const rest = hash.slice('#/r/'.length)
    const slug = decodeURIComponent(rest.split('/')[0])
    return { name: 'storefront', slug: slug || config.defaultTenantSlug }
  }
  return { name: 'storefront', slug: config.defaultTenantSlug }
}

function App() {
  const hash = useSyncExternalStore(subscribeHash, getHashSnapshot)
  const route = parseRoute(hash || '')

  if (route.name === 'admin') {
    return <AdminApp />
  }
  if (route.name === 'track') {
    return <TrackerPage code={route.code} />
  }
  return <Storefront key={route.slug} slug={route.slug} />
}

export default App
