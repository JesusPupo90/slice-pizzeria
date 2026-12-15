import { useEffect, useState } from 'react'
import { BarChart3, ClipboardList, History, LogOut, Settings, UtensilsCrossed } from 'lucide-react'
import { api, clearToken, getToken } from './api'
import AdminLogin from './AdminLogin'
import OrdersBoard from './OrdersBoard'
import HistoryView from './HistoryView'
import ReportsView from './ReportsView'
import MenuView from './MenuView'
import SettingsView from './SettingsView'
import { Spinner } from './ui'

const TABS = [
  { id: 'orders', label: 'Pedidos', icon: ClipboardList },
  { id: 'history', label: 'Historial', icon: History },
  { id: 'reports', label: 'Reportes', icon: BarChart3 },
  { id: 'menu', label: 'Menú', icon: UtensilsCrossed },
  { id: 'settings', label: 'Ajustes', icon: Settings },
]

export default function AdminApp() {
  const [account, setAccount] = useState(null)
  const [checking, setChecking] = useState(true)
  const [tab, setTab] = useState('orders')

  useEffect(() => {
    let cancelled = false
    const finish = (nextAccount) => {
      if (cancelled) return
      setAccount(nextAccount)
      setChecking(false)
    }
    const onUnauthorized = () => finish(null)
    window.addEventListener('slice:unauthorized', onUnauthorized)

    if (!getToken()) {
      Promise.resolve().then(() => finish(null))
    } else {
      api
        .me()
        .then((me) => finish(me))
        .catch(() => {
          clearToken()
          finish(null)
        })
    }

    return () => {
      cancelled = true
      window.removeEventListener('slice:unauthorized', onUnauthorized)
    }
  }, [])

  const logout = () => {
    clearToken()
    setAccount(null)
  }

  if (checking) {
    return (
      <div className="min-h-screen bg-surface-charcoal text-text-light flex items-center justify-center">
        <Spinner label="Verificando sesión…" />
      </div>
    )
  }

  if (!account) {
    return <AdminLogin onAuthenticated={setAccount} />
  }

  return (
    <div className="min-h-screen bg-surface-charcoal text-text-light">
      <header className="sticky top-0 z-40 bg-surface-charcoal/95 backdrop-blur border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="h-16 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <a href="#" className="font-heading text-2xl tracking-wide text-brand-primary">
                SLICE
              </a>
              <span className="hidden sm:inline font-body text-[11px] uppercase tracking-widest text-text-muted border-l border-white/10 pl-3">
                Panel de staff
              </span>
            </div>
            <div className="flex items-center gap-3 min-w-0">
              <div className="hidden sm:block text-right leading-tight min-w-0">
                <p className="font-body text-sm font-semibold truncate max-w-[220px]">
                  {account.business_name}
                </p>
                <p className="font-body text-xs text-text-muted truncate max-w-[220px]">
                  {account.email}
                </p>
              </div>
              <a
                href={`#/r/${account.slug}`}
                target="_blank"
                rel="noreferrer"
                className="hidden md:inline font-body text-xs text-text-muted hover:text-brand-primary transition-colors"
              >
                Menú público
              </a>
              <button
                type="button"
                onClick={logout}
                className="p-2 text-text-muted hover:text-red-300 transition-colors"
                title="Cerrar sesión"
                aria-label="Cerrar sesión"
              >
                <LogOut size={18} />
              </button>
            </div>
          </div>

          <nav className="flex gap-1 overflow-x-auto -mb-px">
            {TABS.map((item) => {
              const Icon = item.icon
              const active = tab === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 font-body text-sm font-semibold border-b-2 whitespace-nowrap transition-colors ${
                    active
                      ? 'border-brand-primary text-brand-primary'
                      : 'border-transparent text-text-muted hover:text-text-light'
                  }`}
                >
                  <Icon size={16} />
                  {item.label}
                </button>
              )
            })}
          </nav>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {tab === 'orders' && <OrdersBoard />}
        {tab === 'history' && <HistoryView />}
        {tab === 'reports' && <ReportsView />}
        {tab === 'menu' && <MenuView />}
        {tab === 'settings' && <SettingsView account={account} onAccountUpdated={setAccount} />}
      </main>
    </div>
  )
}
