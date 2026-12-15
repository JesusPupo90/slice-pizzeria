import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, Search } from 'lucide-react'
import { api } from './api'
import {
  KITCHEN_STATUS_LABELS,
  KITCHEN_STATUS_STYLES,
  ORDER_STATUS_LABELS,
  ORDER_STATUS_OPTIONS,
  ORDER_STATUS_STYLES,
  SERVICE_AREA_LABELS,
  SERVICE_AREA_OPTIONS,
} from './constants'
import { formatDateTime, formatMoney } from './utils'
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Input,
  Select,
  Spinner,
  StatCard,
} from './ui'
import OrderDetail from './OrderDetail'

const PAGE_SIZE = 20
const EMPTY_FILTERS = { date_from: '', date_to: '', order_status: '', service_area: '', q: '' }

export default function HistoryView() {
  const [form, setForm] = useState(EMPTY_FILTERS)
  const [query, setQuery] = useState({ ...EMPTY_FILTERS, offset: 0 })
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [selectedOrderId, setSelectedOrderId] = useState(null)

  useEffect(() => {
    let cancelled = false
    const params = { limit: PAGE_SIZE, offset: query.offset }
    if (query.date_from) params.date_from = query.date_from
    if (query.date_to) params.date_to = query.date_to
    if (query.order_status) params.order_status = query.order_status
    if (query.service_area) params.service_area = query.service_area
    if (query.q.trim()) params.q = query.q.trim()

    api
      .history(params)
      .then((result) => {
        if (cancelled) return
        setData(result)
        setError('')
        setLoading(false)
      })
      .catch((err) => {
        if (cancelled) return
        setError(err.message || 'No se pudo cargar el historial')
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [query, reloadKey])

  const updateForm = (field) => (event) =>
    setForm((prev) => ({ ...prev, [field]: event.target.value }))

  const handleSearch = (event) => {
    event.preventDefault()
    setLoading(true)
    setQuery({ ...form, offset: 0 })
  }

  const handleClear = () => {
    setForm(EMPTY_FILTERS)
    setLoading(true)
    setQuery({ ...EMPTY_FILTERS, offset: 0 })
  }

  const goToOffset = (offset) => {
    setLoading(true)
    setQuery((prev) => ({ ...prev, offset }))
  }

  const refresh = () => setReloadKey((key) => key + 1)

  const items = data?.items || []
  const total = data?.total || 0
  const totals = data?.totals
  const from = total === 0 ? 0 : query.offset + 1
  const to = Math.min(query.offset + PAGE_SIZE, total)

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-heading text-4xl tracking-wide">Historial</h1>
        <p className="font-body text-sm text-text-muted mt-1">
          Pedidos pasados para soporte y auditoría · haz clic en una fila para abrir el pedido
        </p>
      </div>

      <form
        onSubmit={handleSearch}
        className="bg-white/[0.03] border border-white/10 rounded-2xl p-4 grid sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end"
      >
        <div className="lg:col-span-2">
          <Input
            label="Desde"
            type="date"
            value={form.date_from}
            onChange={updateForm('date_from')}
          />
        </div>
        <div className="lg:col-span-2">
          <Input label="Hasta" type="date" value={form.date_to} onChange={updateForm('date_to')} />
        </div>
        <div className="lg:col-span-2">
          <Select label="Estado" value={form.order_status} onChange={updateForm('order_status')}>
            <option value="" className="bg-surface-charcoal">
              Todos
            </option>
            {ORDER_STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value} className="bg-surface-charcoal">
                {option.label}
              </option>
            ))}
          </Select>
        </div>
        <div className="lg:col-span-2">
          <Select label="Área" value={form.service_area} onChange={updateForm('service_area')}>
            <option value="" className="bg-surface-charcoal">
              Todas
            </option>
            {SERVICE_AREA_OPTIONS.map((option) => (
              <option key={option.value} value={option.value} className="bg-surface-charcoal">
                {option.label}
              </option>
            ))}
          </Select>
        </div>
        <div className="lg:col-span-2">
          <Input
            label="Buscar"
            value={form.q}
            onChange={updateForm('q')}
            placeholder="Cliente, teléfono, código o ID"
          />
        </div>
        <div className="lg:col-span-2 flex gap-2">
          <Button type="submit" className="flex-1">
            <Search size={14} /> Buscar
          </Button>
          <Button variant="secondary" onClick={handleClear}>
            Limpiar
          </Button>
        </div>
      </form>

      <ErrorBanner message={error} />

      {loading ? (
        <Spinner label="Cargando historial…" />
      ) : !data || items.length === 0 ? (
        <EmptyState
          title="Sin órdenes"
          description="No hay pedidos que coincidan con los filtros seleccionados."
        />
      ) : (
        <>
          {totals && (
            <div className="space-y-2">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <StatCard label="Facturado" value={formatMoney(totals.billed)} />
                <StatCard label="Recaudado" value={formatMoney(totals.collected)} />
                <StatCard label="Saldo pendiente" value={formatMoney(totals.balance)} />
                <StatCard label="Ticket promedio" value={formatMoney(totals.average_ticket)} />
              </div>
              <p className="font-body text-xs text-text-muted">
                Órdenes facturables: {totals.billable_orders} · Reembolsado:{' '}
                {formatMoney(totals.refunded)} · Los totales solo suman órdenes abiertas, pagadas,
                cerradas o entregadas.
              </p>
            </div>
          )}

          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-white/[0.03] text-text-muted">
                  <tr className="font-body text-[11px] uppercase tracking-wider">
                    <th className="px-4 py-3">Fecha</th>
                    <th className="px-4 py-3">Código</th>
                    <th className="px-4 py-3">Cliente</th>
                    <th className="px-4 py-3">Área</th>
                    <th className="px-4 py-3">Estado</th>
                    <th className="px-4 py-3">Cocina</th>
                    <th className="px-4 py-3 text-right">Total</th>
                    <th className="px-4 py-3 text-right">Pagado</th>
                    <th className="px-4 py-3 text-right">Saldo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 font-body text-sm">
                  {items.map((item) => (
                    <tr
                      key={item.id}
                      onClick={() => setSelectedOrderId(item.id)}
                      className="cursor-pointer hover:bg-white/[0.04] transition-colors"
                    >
                      <td className="px-4 py-3 text-text-muted whitespace-nowrap">
                        {formatDateTime(item.created_at)}
                      </td>
                      <td className="px-4 py-3 font-mono text-brand-primary whitespace-nowrap">
                        {item.tracking_code}
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-text-light">{item.guest_name}</p>
                        <p className="text-xs text-text-muted">{item.guest_phone_number}</p>
                      </td>
                      <td className="px-4 py-3 text-text-muted whitespace-nowrap">
                        {SERVICE_AREA_LABELS[item.service_area] || item.service_area}
                      </td>
                      <td className="px-4 py-3">
                        <Badge className={ORDER_STATUS_STYLES[item.order_status]}>
                          {ORDER_STATUS_LABELS[item.order_status] || item.order_status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge className={KITCHEN_STATUS_STYLES[item.kitchen_status]}>
                          {KITCHEN_STATUS_LABELS[item.kitchen_status] || item.kitchen_status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        {formatMoney(item.total_amount)}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap text-emerald-300">
                        {formatMoney(item.paid_amount)}
                      </td>
                      <td
                        className={`px-4 py-3 text-right whitespace-nowrap ${
                          Number(item.balance_due) === 0
                            ? 'text-text-muted'
                            : Number(item.balance_due) > 0
                              ? 'text-amber-300'
                              : 'text-red-300'
                        }`}
                      >
                        {formatMoney(item.balance_due)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-body text-xs text-text-muted">
              Mostrando {from}–{to} de {total} órdenes
            </p>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={query.offset === 0}
                onClick={() => goToOffset(Math.max(0, query.offset - PAGE_SIZE))}
              >
                <ArrowLeft size={14} /> Anterior
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={query.offset + PAGE_SIZE >= total}
                onClick={() => goToOffset(query.offset + PAGE_SIZE)}
              >
                Siguiente <ArrowRight size={14} />
              </Button>
            </div>
          </div>
        </>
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
