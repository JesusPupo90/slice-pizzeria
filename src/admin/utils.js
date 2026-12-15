import {
  KITCHEN_STATUS_LABELS,
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
} from './constants'

export function formatMoney(value) {
  const amount = Number(value)
  if (!Number.isFinite(amount)) return '$ 0'
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount)
}

export function formatDateTime(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return date.toLocaleString('es-CO', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatDateOnly(value) {
  if (!value) return '—'
  const [year, month, day] = String(value).split('-')
  if (!year || !month || !day) return String(value)
  const date = new Date(Number(year), Number(month) - 1, Number(day))
  return date.toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' })
}

export function describeEvent(event) {
  switch (event.event_type) {
    case 'ORDER_CREATED':
      return 'Pedido creado'
    case 'ORDER_STATUS_CHANGED':
      return `Pedido: ${ORDER_STATUS_LABELS[event.from_value] || event.from_value} → ${
        ORDER_STATUS_LABELS[event.to_value] || event.to_value
      }`
    case 'KITCHEN_STATUS_CHANGED':
      return `Cocina: ${KITCHEN_STATUS_LABELS[event.from_value] || event.from_value} → ${
        KITCHEN_STATUS_LABELS[event.to_value] || event.to_value
      }`
    case 'PAYMENT_STATUS_CHANGED':
      return event.from_value
        ? `Pago: ${PAYMENT_STATUS_LABELS[event.from_value] || event.from_value} → ${
            PAYMENT_STATUS_LABELS[event.to_value] || event.to_value
          }`
        : `Pago: ${PAYMENT_STATUS_LABELS[event.to_value] || event.to_value}`
    default:
      return event.event_type
  }
}
