import { useEffect, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { api } from './api'
import {
  ORDER_STATUS_LABELS,
  ORDER_STATUS_STYLES,
  PAYMENT_METHOD_LABELS,
  SERVICE_AREA_LABELS,
  SERVICE_AREA_OPTIONS,
} from './constants'
import { formatDateOnly, formatMoney } from './utils'
import {
  Badge,
  Button,
  Card,
  ErrorBanner,
  Input,
  SectionTitle,
  Select,
  Spinner,
  StatCard,
} from './ui'

const EMPTY_FILTERS = { date_from: '', date_to: '', service_area: '' }

export default function ReportsView() {
  const [form, setForm] = useState(EMPTY_FILTERS)
  const [query, setQuery] = useState({ ...EMPTY_FILTERS })
  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    const params = {}
    if (query.date_from) params.date_from = query.date_from
    if (query.date_to) params.date_to = query.date_to
    if (query.service_area) params.service_area = query.service_area

    api
      .report(params)
      .then((result) => {
        if (cancelled) return
        setReport(result)
        setError('')
        setLoading(false)
      })
      .catch((err) => {
        if (cancelled) return
        setError(err.message || 'No se pudo generar el reporte')
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [query, reloadKey])

  const updateForm = (field) => (event) =>
    setForm((prev) => ({ ...prev, [field]: event.target.value }))

  const handleSubmit = (event) => {
    event.preventDefault()
    setLoading(true)
    setQuery({ ...form })
  }

  const handleClear = () => {
    setForm(EMPTY_FILTERS)
    setLoading(true)
    setQuery({ ...EMPTY_FILTERS })
  }

  const refresh = () => setReloadKey((key) => key + 1)

  const maxDayBilled = report
    ? Math.max(...report.by_day.map((day) => Number(day.billed)), 0)
    : 0

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-heading text-4xl tracking-wide">Reportes</h1>
          <p className="font-body text-sm text-text-muted mt-1">
            Ventas por estado, área, método de pago, día y top items
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={refresh}>
          <RefreshCw size={14} /> Actualizar
        </Button>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white/[0.03] border border-white/10 rounded-2xl p-4 grid sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end"
      >
        <div className="lg:col-span-3">
          <Input
            label="Desde"
            type="date"
            value={form.date_from}
            onChange={updateForm('date_from')}
          />
        </div>
        <div className="lg:col-span-3">
          <Input label="Hasta" type="date" value={form.date_to} onChange={updateForm('date_to')} />
        </div>
        <div className="lg:col-span-3">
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
        <div className="lg:col-span-3 flex gap-2">
          <Button type="submit" className="flex-1">
            Generar
          </Button>
          <Button variant="secondary" onClick={handleClear}>
            Limpiar
          </Button>
        </div>
        <p className="lg:col-span-12 font-body text-xs text-text-muted -mt-1">
          Si no eliges fechas se calculan los últimos 30 días. Las fechas se interpretan en la zona
          horaria del restaurante (America/Bogota).
        </p>
      </form>

      <ErrorBanner message={error} />

      {loading ? (
        <Spinner label="Generando reporte…" />
      ) : !report ? null : (
        <div className="space-y-5">
          <p className="font-body text-xs text-text-muted">
            Periodo: {formatDateOnly(report.period.date_from)} →{' '}
            {formatDateOnly(report.period.date_to)} · Zona: {report.period.timezone}
          </p>

          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
            <StatCard label="Facturado" value={formatMoney(report.totals.billed)} />
            <StatCard label="Recaudado" value={formatMoney(report.totals.collected)} />
            <StatCard label="Saldo" value={formatMoney(report.totals.balance)} />
            <StatCard label="Ticket promedio" value={formatMoney(report.totals.average_ticket)} />
            <StatCard label="Órdenes facturables" value={report.totals.billable_orders} />
            <StatCard label="Reembolsado" value={formatMoney(report.totals.refunded)} />
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <Card className="p-4">
              <SectionTitle hint="Incluye canceladas y con error como conteo">
                Órdenes por estado
              </SectionTitle>
              {report.by_status.length === 0 ? (
                <p className="font-body text-sm text-text-muted">Sin órdenes en el periodo.</p>
              ) : (
                <ul className="space-y-2">
                  {report.by_status.map((row) => (
                    <li key={row.order_status} className="flex items-center justify-between gap-2">
                      <Badge className={ORDER_STATUS_STYLES[row.order_status]}>
                        {ORDER_STATUS_LABELS[row.order_status] || row.order_status}
                      </Badge>
                      <span className="font-body text-sm text-text-light">{row.orders}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card className="p-4">
              <SectionTitle hint="Solo órdenes facturables">Ventas por área</SectionTitle>
              {report.by_service_area.length === 0 ? (
                <p className="font-body text-sm text-text-muted">Sin ventas en el periodo.</p>
              ) : (
                <ul className="space-y-2">
                  {report.by_service_area.map((row) => (
                    <li key={row.service_area} className="flex items-center justify-between gap-2">
                      <span className="font-body text-sm text-text-light">
                        {SERVICE_AREA_LABELS[row.service_area] || row.service_area}
                        <span className="text-text-muted text-xs"> · {row.orders} órdenes</span>
                      </span>
                      <span className="font-body text-sm text-text-light">
                        {formatMoney(row.billed)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card className="p-4">
              <SectionTitle hint="Pagos capturados">Recaudado por método</SectionTitle>
              {report.by_payment_method.length === 0 ? (
                <p className="font-body text-sm text-text-muted">Sin pagos capturados.</p>
              ) : (
                <ul className="space-y-2">
                  {report.by_payment_method.map((row) => (
                    <li key={row.payment_method} className="flex items-center justify-between gap-2">
                      <span className="font-body text-sm text-text-light">
                        {PAYMENT_METHOD_LABELS[row.payment_method] || row.payment_method}
                        <span className="text-text-muted text-xs"> · {row.payments} pagos</span>
                      </span>
                      <span className="font-body text-sm text-text-light">
                        {formatMoney(row.amount)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card className="p-4">
              <SectionTitle hint="Por cantidad vendida">Top items</SectionTitle>
              {report.top_items.length === 0 ? (
                <p className="font-body text-sm text-text-muted">Sin items vendidos.</p>
              ) : (
                <table className="w-full text-left font-body text-sm">
                  <thead className="text-text-muted text-[11px] uppercase tracking-wider">
                    <tr>
                      <th className="py-1.5">Item</th>
                      <th className="py-1.5 text-right">Cant.</th>
                      <th className="py-1.5 text-right">Ingreso</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {report.top_items.map((item) => (
                      <tr key={item.item_id}>
                        <td className="py-2 text-text-light pr-2">{item.name}</td>
                        <td className="py-2 text-right text-text-muted">{item.quantity}</td>
                        <td className="py-2 text-right text-text-light">
                          {formatMoney(item.revenue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </Card>
          </div>

          <Card className="p-4">
            <SectionTitle hint="Agrupado por día local de la orden">
              Ventas por día
            </SectionTitle>
            {report.by_day.length === 0 ? (
              <p className="font-body text-sm text-text-muted">Sin datos en el periodo.</p>
            ) : (
              <div className="space-y-3">
                {report.by_day.map((day) => (
                  <div key={day.date} className="grid grid-cols-[110px_1fr_auto] gap-3 items-center">
                    <span className="font-body text-xs text-text-muted whitespace-nowrap">
                      {formatDateOnly(day.date)}
                    </span>
                    <div className="h-2 rounded-full bg-white/5 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-brand-primary"
                        style={{
                          width: `${maxDayBilled > 0 ? (Number(day.billed) / maxDayBilled) * 100 : 0}%`,
                        }}
                      />
                    </div>
                    <span className="font-body text-xs text-text-light whitespace-nowrap text-right">
                      {formatMoney(day.billed)}
                      <span className="text-text-muted">
                        {' '}
                        · {day.orders} órd. · cobrado {formatMoney(day.collected)}
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <p className="font-body text-xs text-text-muted">
            Regla de totales: se suman solo órdenes abiertas, pagadas, cerradas o entregadas. Las
            canceladas, con error o pendientes de confirmación no entran en el dinero.
          </p>
        </div>
      )}
    </div>
  )
}
