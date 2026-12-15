import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowLeft, Clock, RefreshCw, Search } from 'lucide-react'
import { getTrack, getTrackSummary, getTrackTimeline } from '../storefront/api'
import { formatCop } from '../utils/money'

const ORDER_STATUS_STYLES = {
  PENDING_CONFIRMATION: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  OPEN: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  PAID: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  CLOSED: 'bg-white/10 text-text-light border-white/20',
  DELIVERED: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  ERROR: 'bg-red-500/15 text-red-300 border-red-500/30',
  CANCELLED: 'bg-red-500/15 text-red-300 border-red-500/30',
}

const KITCHEN_STATUS_STYLES = {
  QUEUED: 'bg-white/5 text-text-muted border-white/10',
  PREPARING: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  READY: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
}

const PAYMENT_STATUS_STYLES = {
  PENDING: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  AUTHORIZED: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  CAPTURED: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  VOIDED: 'bg-white/10 text-text-muted border-white/10',
  REFUNDED: 'bg-red-500/15 text-red-300 border-red-500/30',
}

const POLL_MS = 7000

function formatDateTime(value, language) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return date.toLocaleString(language === 'en' ? 'en-US' : 'es-CO', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function Badge({ children, className = '' }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${className}`}
    >
      {children}
    </span>
  )
}

function Card({ children, className = '' }) {
  return (
    <div className={`bg-white/[0.03] border border-white/10 rounded-2xl ${className}`}>
      {children}
    </div>
  )
}

function CodeForm({ initialCode = '' }) {
  const { t } = useTranslation()
  const [value, setValue] = useState(initialCode)
  const [error, setError] = useState('')

  const handleSubmit = (event) => {
    event.preventDefault()
    const cleaned = value.trim().toUpperCase()
    if (!cleaned) {
      setError(t('tracker.emptyCode'))
      return
    }
    window.location.hash = `#/track/${encodeURIComponent(cleaned)}`
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div>
        <label
          htmlFor="tracking-code"
          className="block font-body text-xs uppercase tracking-wider text-text-muted mb-1.5"
        >
          {t('tracker.codeLabel')}
        </label>
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
            <input
              id="tracking-code"
              value={value}
              onChange={(event) => {
                setValue(event.target.value)
                if (error) setError('')
              }}
              placeholder={t('tracker.codePlaceholder')}
              className="w-full bg-white/5 border border-white/10 rounded-lg pl-9 pr-3 py-2.5 font-mono text-base sm:text-sm text-text-light placeholder-text-muted/50 focus:outline-none focus:border-brand-primary transition-colors uppercase"
            />
          </div>
          <button
            type="submit"
            className="bg-brand-primary hover:bg-brand-hover text-text-light font-body font-semibold px-6 py-2.5 rounded-lg transition-colors"
          >
            {t('tracker.search')}
          </button>
        </div>
        {error && <p className="font-body text-xs text-red-400 mt-2">{error}</p>}
      </div>
    </form>
  )
}

function TrackerDetail({ code, language, t }) {
  const [track, setTrack] = useState(null)
  const [summary, setSummary] = useState(null)
  const [timeline, setTimeline] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    Promise.all([getTrack(code), getTrackSummary(code, language), getTrackTimeline(code)])
      .then(([trackData, summaryData, timelineData]) => {
        if (cancelled) return
        setTrack(trackData)
        setSummary(summaryData)
        setTimeline(timelineData)
        setError('')
        setLoading(false)
      })
      .catch((err) => {
        if (cancelled) return
        setError(err.status === 404 ? 'NOT_FOUND' : err.message || 'ERROR')
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [code, language, reloadKey])

  useEffect(() => {
    if (loading || error) return
    let cancelled = false
    const timer = setInterval(() => {
      const lastId = timeline.length ? timeline[timeline.length - 1].id : undefined
      getTrackTimeline(code, lastId)
        .then((newEvents) => {
          if (cancelled || newEvents.length === 0) return
          setTimeline((prev) => [...prev, ...newEvents])
          Promise.all([getTrack(code), getTrackSummary(code, language)])
            .then(([trackData, summaryData]) => {
              if (cancelled) return
              setTrack(trackData)
              setSummary(summaryData)
            })
            .catch(() => {})
        })
        .catch(() => {})
    }, POLL_MS)
    return () => {
      cancelled = true
      clearInterval(timer)
    }
  }, [code, language, timeline, loading, error])

  const statusLabel = (value) => t(`tracker.orderStatuses.${value}`, { defaultValue: value })
  const kitchenLabel = (value) => t(`tracker.kitchenStatuses.${value}`, { defaultValue: value })
  const areaLabel = (value) => t(`tracker.serviceAreas.${value}`, { defaultValue: value })
  const paymentMethodLabel = (value) => t(`tracker.paymentMethods.${value}`, { defaultValue: value })
  const paymentStatusLabel = (value) =>
    t(`tracker.paymentStatuses.${value}`, { defaultValue: value })

  const describeEvent = (event) => {
    const eventName = t(`tracker.events.${event.event_type}`, { defaultValue: event.event_type })
    if (event.event_type === 'ORDER_STATUS_CHANGED') {
      return `${eventName}: ${statusLabel(event.from_value)} → ${statusLabel(event.to_value)}`
    }
    if (event.event_type === 'KITCHEN_STATUS_CHANGED') {
      return `${eventName}: ${kitchenLabel(event.from_value)} → ${kitchenLabel(event.to_value)}`
    }
    if (event.event_type === 'PAYMENT_STATUS_CHANGED') {
      return event.from_value
        ? `${eventName}: ${paymentStatusLabel(event.from_value)} → ${paymentStatusLabel(event.to_value)}`
        : `${eventName}: ${paymentStatusLabel(event.to_value)}`
    }
    return eventName
  }

  if (loading) {
    return (
      <Card className="p-8 text-center font-body text-sm text-text-muted">
        {t('tracker.loading')}
      </Card>
    )
  }

  if (error) {
    return (
      <Card className="p-8 text-center space-y-4">
        <p className="font-body text-sm text-red-300">
          {error === 'NOT_FOUND'
            ? t('tracker.notFound')
            : error === 'ERROR'
              ? t('tracker.error')
              : error}
        </p>
        <div className="flex justify-center gap-2">
          <button
            type="button"
            onClick={() => {
              setLoading(true)
              setReloadKey((key) => key + 1)
            }}
            className="font-body text-sm font-semibold bg-brand-primary hover:bg-brand-hover text-text-light px-5 py-2 rounded-lg transition-colors"
          >
            {t('tracker.retry')}
          </button>
          <a
            href="#/track"
            className="font-body text-sm text-text-muted hover:text-text-light px-4 py-2"
          >
            {t('tracker.backToMenu')}
          </a>
        </div>
      </Card>
    )
  }

  if (!track || !summary) return null

  const balance = Number(summary.balance_due)

  return (
    <div className="space-y-5">
      <Card className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-body text-[11px] uppercase tracking-wider text-text-muted">
              {t('checkout.trackingCode')}
            </p>
            <p className="font-mono text-xl sm:text-2xl text-brand-primary tracking-widest mt-0.5">
              {track.tracking_code}
            </p>
            <p className="font-body text-xs text-text-muted mt-2">
              {formatDateTime(track.created_at, language)}
              {track.updated_at ? ` · ${formatDateTime(track.updated_at, language)}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            className="inline-flex items-center gap-2 font-body text-xs font-semibold bg-white/5 hover:bg-white/10 border border-white/10 text-text-light px-3 py-2 rounded-lg transition-colors"
          >
            <RefreshCw size={14} /> {t('tracker.retry')}
          </button>
        </div>

        <div className="flex flex-wrap gap-2 mt-4">
          <Badge className={ORDER_STATUS_STYLES[track.order_status] || 'bg-white/5 text-text-muted border-white/10'}>
            {statusLabel(track.order_status)}
          </Badge>
          <Badge className={KITCHEN_STATUS_STYLES[track.kitchen_status] || 'bg-white/5 text-text-muted border-white/10'}>
            {kitchenLabel(track.kitchen_status)}
          </Badge>
          <Badge className="bg-white/5 text-text-muted border-white/10">
            {areaLabel(track.service_area)}
          </Badge>
          {track.preferred_payment_method && (
            <Badge className="bg-white/5 text-text-muted border-white/10">
              {t('tracker.preferredPayment')}: {paymentMethodLabel(track.preferred_payment_method)}
            </Badge>
          )}
        </div>
      </Card>

      <div className="grid grid-cols-3 gap-3">
        <Card className="p-4">
          <p className="font-body text-[11px] uppercase tracking-wider text-text-muted">
            {t('tracker.total')}
          </p>
          <p className="font-heading text-2xl text-text-light mt-1">
            {formatCop(summary.total_amount)}
          </p>
        </Card>
        <Card className="p-4">
          <p className="font-body text-[11px] uppercase tracking-wider text-text-muted">
            {t('tracker.paid')}
          </p>
          <p className="font-heading text-2xl text-emerald-300 mt-1">
            {formatCop(summary.paid_amount)}
          </p>
        </Card>
        <Card className="p-4">
          <p className="font-body text-[11px] uppercase tracking-wider text-text-muted">
            {t('tracker.balance')}
          </p>
          <p
            className={`font-heading text-2xl mt-1 ${
              balance > 0 ? 'text-amber-300' : balance < 0 ? 'text-red-300' : 'text-emerald-300'
            }`}
          >
            {formatCop(summary.balance_due)}
          </p>
        </Card>
      </div>

      <Card className="p-5">
        <h2 className="font-heading text-xl tracking-wide text-text-light mb-3">
          {t('tracker.items')}
        </h2>
        {summary.items.length === 0 ? (
          <p className="font-body text-sm text-text-muted">{t('tracker.noItems')}</p>
        ) : (
          <div className="divide-y divide-white/5">
            {summary.items.map((item) => (
              <div key={item.id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-body text-sm text-text-light">
                    {item.name} <span className="text-text-muted">x{item.quantity}</span>
                  </p>
                  {item.size_label && (
                    <p className="font-body text-xs text-text-muted">
                      {t('tracker.size')}: {item.size_label}
                    </p>
                  )}
                </div>
                <span className="font-body text-sm text-text-light whitespace-nowrap">
                  {formatCop(item.subtotal)}
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card className="p-5">
        <h2 className="font-heading text-xl tracking-wide text-text-light mb-3">
          {t('tracker.payments')}
        </h2>
        {summary.payments.length === 0 ? (
          <p className="font-body text-sm text-text-muted">{t('tracker.noPayments')}</p>
        ) : (
          <div className="divide-y divide-white/5">
            {summary.payments.map((payment) => (
              <div key={payment.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-body text-sm text-text-light">
                    {paymentMethodLabel(payment.payment_method)}
                    {payment.transfer_method_label ? ` · ${payment.transfer_method_label}` : ''}
                  </p>
                  <p className="font-body text-xs text-text-muted">
                    {formatDateTime(payment.created_at, language)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-body text-sm font-semibold">
                    {formatCop(payment.payment_amount)}
                  </span>
                  <Badge className={PAYMENT_STATUS_STYLES[payment.payment_status] || 'bg-white/5 text-text-muted border-white/10'}>
                    {paymentStatusLabel(payment.payment_status)}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card className="p-5">
        <h2 className="font-heading text-xl tracking-wide text-text-light mb-3">
          {t('tracker.activity')}
        </h2>
        {timeline.length === 0 ? (
          <p className="font-body text-sm text-text-muted">{t('tracker.noActivity')}</p>
        ) : (
          <ol className="space-y-2.5">
            {[...timeline].reverse().map((event) => (
              <li key={event.id} className="flex items-start gap-3">
                <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-brand-primary shrink-0" />
                <div className="min-w-0">
                  <p className="font-body text-sm text-text-light">{describeEvent(event)}</p>
                  <p className="font-body text-[11px] text-text-muted">
                    {formatDateTime(event.created_at, language)}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        )}
        <p className="flex items-center gap-1.5 font-body text-xs text-text-muted mt-4">
          <Clock size={13} /> {t('tracker.autoRefresh')}
        </p>
      </Card>
    </div>
  )
}

export default function TrackerPage({ code }) {
  const { t, i18n } = useTranslation()
  const language = i18n.language?.split('-')[0] || 'es'

  return (
    <div className="min-h-screen bg-surface-charcoal text-text-light">
      <header className="border-b border-white/10">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-4">
          <a href="#" className="font-heading text-2xl tracking-wide text-brand-primary">
            SLICE
          </a>
          <a
            href="#"
            className="inline-flex items-center gap-2 font-body text-xs text-text-muted hover:text-brand-primary transition-colors"
          >
            <ArrowLeft size={14} /> {t('tracker.backToMenu')}
          </a>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-5">
        <div>
          <h1 className="font-heading text-4xl tracking-wide">{t('tracker.title')}</h1>
          <p className="font-body text-sm text-text-muted mt-1">{t('tracker.subtitle')}</p>
        </div>

        {!code ? (
          <Card className="p-5">
            <CodeForm />
          </Card>
        ) : (
          <>
            <Card className="p-5">
              <CodeForm initialCode={code} />
            </Card>
            <TrackerDetail code={code} language={language} t={t} />
          </>
        )}
      </main>
    </div>
  )
}
