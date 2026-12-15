export const ORDER_STATUS_LABELS = {
  PENDING_CONFIRMATION: 'Pendiente de confirmación',
  OPEN: 'Abierta',
  PAID: 'Pagada',
  CLOSED: 'Cerrada',
  DELIVERED: 'Entregada',
  ERROR: 'Error',
  CANCELLED: 'Cancelada',
}

export const ORDER_STATUS_STYLES = {
  PENDING_CONFIRMATION: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  OPEN: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  PAID: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  CLOSED: 'bg-white/10 text-text-light border-white/20',
  DELIVERED: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  ERROR: 'bg-red-500/15 text-red-300 border-red-500/30',
  CANCELLED: 'bg-red-500/15 text-red-300 border-red-500/30',
}

export const ACTIVE_ORDER_STATUSES = ['PENDING_CONFIRMATION', 'OPEN', 'PAID']
export const EDITABLE_ORDER_STATUSES = ['PENDING_CONFIRMATION', 'OPEN']
export const KITCHEN_EDITABLE_ORDER_STATUSES = ['OPEN', 'PAID']

export const ORDER_ACTIONS = {
  PENDING_CONFIRMATION: [
    { to: 'OPEN', label: 'Aceptar pedido', tone: 'primary' },
    { to: 'CANCELLED', label: 'Cancelar', tone: 'danger' },
  ],
  OPEN: [
    { to: 'CANCELLED', label: 'Cancelar pedido', tone: 'danger' },
    { to: 'ERROR', label: 'Marcar error', tone: 'secondary' },
  ],
  PAID: [
    { to: 'CLOSED', label: 'Cerrar', tone: 'primary' },
    { to: 'DELIVERED', label: 'Entregar', tone: 'primary' },
    { to: 'ERROR', label: 'Marcar error', tone: 'secondary' },
  ],
  CLOSED: [],
  DELIVERED: [],
  ERROR: [],
  CANCELLED: [],
}

export const ORDER_STATUS_OPTIONS = Object.entries(ORDER_STATUS_LABELS).map(([value, label]) => ({
  value,
  label,
}))

export const KITCHEN_STATUS_LABELS = {
  QUEUED: 'En cola',
  PREPARING: 'En preparación',
  READY: 'Lista',
}

export const KITCHEN_STATUS_STYLES = {
  QUEUED: 'bg-white/5 text-text-muted border-white/10',
  PREPARING: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  READY: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
}

export const KITCHEN_NEXT = {
  QUEUED: { to: 'PREPARING', label: 'Empezar preparación' },
  PREPARING: { to: 'READY', label: 'Marcar lista' },
  READY: null,
}

export const SERVICE_AREA_LABELS = {
  DINE_IN: 'En mesa',
  PICKUP: 'Para llevar',
  DELIVERY: 'Domicilio',
}

export const SERVICE_AREA_OPTIONS = Object.entries(SERVICE_AREA_LABELS).map(([value, label]) => ({
  value,
  label,
}))

export const PAYMENT_METHOD_LABELS = {
  CASH: 'Efectivo',
  TRANSFER: 'Transferencia',
  CC: 'Tarjeta',
}

export const PAYMENT_METHOD_OPTIONS = [
  { value: 'CASH', label: 'Efectivo' },
  { value: 'TRANSFER', label: 'Transferencia' },
]

export const PAYMENT_STATUS_LABELS = {
  PENDING: 'Pendiente',
  AUTHORIZED: 'Autorizado',
  CAPTURED: 'Capturado',
  VOIDED: 'Anulado',
  REFUNDED: 'Reembolsado',
}

export const PAYMENT_STATUS_STYLES = {
  PENDING: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  AUTHORIZED: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  CAPTURED: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  VOIDED: 'bg-white/10 text-text-muted border-white/10',
  REFUNDED: 'bg-red-500/15 text-red-300 border-red-500/30',
}

export const PAYMENT_TRANSITIONS = {
  PENDING: [
    { to: 'CAPTURED', label: 'Confirmar pago', tone: 'success' },
    { to: 'VOIDED', label: 'Anular', tone: 'danger' },
  ],
  AUTHORIZED: [
    { to: 'CAPTURED', label: 'Capturar', tone: 'success' },
    { to: 'VOIDED', label: 'Anular', tone: 'danger' },
  ],
  CAPTURED: [{ to: 'REFUNDED', label: 'Reembolsar', tone: 'danger' }],
  VOIDED: [],
  REFUNDED: [],
}

export const TRANSFER_METHODS = [
  { value: 'NEQUI', label: 'Nequi' },
  { value: 'DAVIPLATA', label: 'Daviplata' },
  { value: 'MOVII', label: 'Movii' },
  { value: 'LULO', label: 'Lulo' },
  { value: 'RAPPI_PAY', label: 'RappiPay' },
  { value: 'DALE', label: 'Dale!' },
  { value: 'BANCOLOMBIA', label: 'Bancolombia' },
  { value: 'DAVIVIENDA', label: 'Davivienda' },
  { value: 'BANCO_BOGOTA', label: 'Banco de Bogotá' },
  { value: 'BBVA', label: 'BBVA' },
  { value: 'BANCO_OCCIDENTE', label: 'Banco de Occidente' },
  { value: 'BANCO_POPULAR', label: 'Banco Popular' },
  { value: 'BANCO_AGRARIO', label: 'Banco Agrario' },
  { value: 'SCOTIABANK_COLPATRIA', label: 'Scotiabank Colpatria' },
  { value: 'ITAU', label: 'Itaú' },
  { value: 'BRE_B', label: 'BRE-B' },
  { value: 'QR', label: 'QR' },
]

export const CATEGORY_LABELS = {
  PIZZAS: 'Pizzas',
  SIDES: 'Entradas',
  DRINKS: 'Bebidas',
  DESSERTS: 'Postres',
}

export const CATEGORY_OPTIONS = Object.entries(CATEGORY_LABELS).map(([value, label]) => ({
  value,
  label,
}))

export const LANGUAGE_OPTIONS = [
  { value: 'es', label: 'Español (ES)' },
  { value: 'en', label: 'English (EN)' },
]

export const EVENT_TYPE_LABELS = {
  ORDER_CREATED: 'Pedido creado',
  ORDER_STATUS_CHANGED: 'Estado del pedido',
  KITCHEN_STATUS_CHANGED: 'Cocina',
  PAYMENT_STATUS_CHANGED: 'Pago',
}
