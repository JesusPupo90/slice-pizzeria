import { useEffect, useState } from 'react'
import { Plus, RefreshCw, Search } from 'lucide-react'
import { api } from './api'
import {
  ACTIVE_ORDER_STATUSES,
  KITCHEN_STATUS_LABELS,
  KITCHEN_STATUS_STYLES,
  ORDER_STATUS_LABELS,
  ORDER_STATUS_OPTIONS,
  ORDER_STATUS_STYLES,
  SERVICE_AREA_LABELS,
} from './constants'
import { formatDateTime, formatMoney } from './utils'
import { Badge, Button, EmptyState, ErrorBanner, Select, Spinner } from './ui'
import NewOrderModal from './NewOrderModal'
import OrderDetail from './OrderDetail'

const POLL_MS = 15000

export default function OrdersBoard() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('active')
  const [search, setSearch] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [selectedOrderId, setSelectedOrderId] = useState(null)
  const [showNewOrder, setShowNewOrder] = useState(false)

  useEffect(() => {
    let cancelled = false
    const load = () => {
      api
        .listOrders({ limit: 100 })
        .then((data) => {
          if (cancelled) return
          setOrders(data)
          setError('')
          setLoading(false)
        })
        .catch((err) => {
          if (cancelled) return
          setError(err.message || 'No se pudieron cargar los pedidos')
          setLoading(false)
        })
    }
    load()
    const timer = setInterval(load, POLL_MS)
    return () => {
      cancelled = true
      clearInterval(timer)
    }
  }, [reloadKey])

  const refresh = () => setReloadKey((key) => key + 1)

  const normalizedSearch = search.trim().toLowerCase()
  const visibleOrders = orders.filter((order) => {
    if (filter === 'active') {
      if (!ACTIVE_ORDER_STATUSES.includes(order.order_status)) return false
    } else if (filter !== 'all' && order.order_status !== filter) {
      return false
    }
    if (!normalizedSearch) return true
    return [order.tracking_code, order.guest?.guest_name, order.guest?.guest_phone_number]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(normalizedSearch))
  })

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-heading text-4xl tracking-wide">Pedidos</h1>
          <p className="font-body text-sm text-text-muted mt-1">
            Cola de pedidos del restaurante · se actualiza cada 15 s
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={refresh}>
            <RefreshCw size={14} /> Actualizar
          </Button>
          <Button size="sm" onClick={() => setShowNewOrder(true)}>
            <Plus size={16} /> Nuevo pedido
          </Button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 sm:items-end">
        <div className="sm:w-72">
          <Select label="Filtrar" value={filter} onChange={(event) => setFilter(event.target.value)}>
            <option value="active" className="bg-surface-charcoal">
              Activos (pendientes, abiertos, pagados)
            </option>
            <option value="all" className="bg-surface-charcoal">
              Todos
            </option>
            {ORDER_STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value} className="bg-surface-charcoal">
                {option.label}
              </option>
            ))}
          </Select>
        </div>
        <div className="flex-1">
          <label
            htmlFor="orders-search"
            className="block font-body text-xs uppercase tracking-wider text-text-muted mb-1.5"
          >
            Buscar
          </label>
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
            <input
              id="orders-search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Código, cliente o teléfono"
              className="w-full bg-white/5 border border-white/10 rounded-lg pl-9 pr-3 py-2 font-body text-base sm:text-sm text-text-light placeholder-text-muted/50 focus:outline-none focus:border-brand-primary transition-colors"
            />
          </div>
        </div>
      </div>

      <ErrorBanner message={error} />

      {loading ? (
        <Spinner label="Cargando pedidos…" />
      ) : visibleOrders.length === 0 ? (
        <EmptyState
          title="No hay pedidos"
          description={
            orders.length === 0
              ? 'Crea el primer pedido con el botón “Nuevo pedido”.'
              : 'Ningún pedido coincide con el filtro o la búsqueda.'
          }
        />
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {visibleOrders.map((order) => (
            <button
              key={order.id}
              type="button"
              onClick={() => setSelectedOrderId(order.id)}
              className="text-left bg-white/[0.03] border border-white/10 rounded-2xl p-4 hover:border-brand-primary/50 hover:bg-white/[0.05] transition-colors"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-mono text-sm text-brand-primary tracking-wider">
                    {order.tracking_code}
                  </p>
                  <p className="font-body text-sm font-semibold text-text-light truncate mt-1">
                    {order.guest?.guest_name || 'Cliente'}
                  </p>
                  <p className="font-body text-xs text-text-muted">
                    {order.guest?.guest_phone_number}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1.5">
                  <Badge className={ORDER_STATUS_STYLES[order.order_status]}>
                    {ORDER_STATUS_LABELS[order.order_status] || order.order_status}
                  </Badge>
                  <Badge className={KITCHEN_STATUS_STYLES[order.kitchen_status]}>
                    {KITCHEN_STATUS_LABELS[order.kitchen_status] || order.kitchen_status}
                  </Badge>
                </div>
              </div>
              <div className="flex items-center justify-between mt-4 pt-3 border-t border-white/5">
                <div>
                  <p className="font-body text-[11px] uppercase tracking-wider text-text-muted">
                    {SERVICE_AREA_LABELS[order.service_area] || order.service_area}
                  </p>
                  <p className="font-body text-xs text-text-muted mt-0.5">
                    {formatDateTime(order.created_at)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-heading text-xl text-text-light">
                    {formatMoney(order.total_amount)}
                  </p>
                  {Number(order.balance_due) !== 0 ? (
                    <p
                      className={`font-body text-xs ${
                        Number(order.balance_due) > 0 ? 'text-amber-300' : 'text-red-300'
                      }`}
                    >
                      Saldo {formatMoney(order.balance_due)}
                    </p>
                  ) : (
                    <p className="font-body text-xs text-emerald-300">Pagado</p>
                  )}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {showNewOrder && (
        <NewOrderModal
          onClose={() => setShowNewOrder(false)}
          onCreated={(created) => {
            setShowNewOrder(false)
            refresh()
            setSelectedOrderId(created.id)
          }}
        />
      )}

      {selectedOrderId && (
        <OrderDetail
          orderId={selectedOrderId}
          onClose={() => setSelectedOrderId(null)}
          onChanged={refresh}
        />
      )}
    </div>
  )
}
