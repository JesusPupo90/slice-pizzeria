import { useCallback, useEffect, useState } from 'react'
import { Check, Minus, Plus, RefreshCw, Trash2 } from 'lucide-react'
import { api } from './api'
import {
  EDITABLE_ORDER_STATUSES,
  KITCHEN_EDITABLE_ORDER_STATUSES,
  KITCHEN_NEXT,
  KITCHEN_STATUS_LABELS,
  KITCHEN_STATUS_STYLES,
  ORDER_ACTIONS,
  ORDER_STATUS_LABELS,
  ORDER_STATUS_STYLES,
  PAYMENT_METHOD_LABELS,
  PAYMENT_METHOD_OPTIONS,
  PAYMENT_STATUS_LABELS,
  PAYMENT_STATUS_STYLES,
  PAYMENT_TRANSITIONS,
  SERVICE_AREA_LABELS,
  TRANSFER_METHODS,
} from './constants'
import { describeEvent, formatDateTime, formatMoney } from './utils'
import {
  Badge,
  Button,
  Card,
  ErrorBanner,
  Input,
  Modal,
  SectionTitle,
  Select,
  Spinner,
  Textarea,
} from './ui'

const PAYMENT_ALLOWED_ORDER_STATUSES = ['OPEN', 'PAID']

async function fetchOrderBundle(orderId) {
  return Promise.all([
    api.getOrder(orderId),
    api.listNotes(orderId),
    api.listEvents(orderId),
    api.listItems({ limit: 200 }),
  ])
}

function menuItemName(menuItem) {
  return menuItem?.name_es || menuItem?.name_en || 'Item'
}

function orderItemSizeLabel(orderItem) {
  return orderItem?.size_label_es || orderItem?.size_label_en || ''
}

export default function OrderDetail({ orderId, onClose, onChanged }) {
  const [order, setOrder] = useState(null)
  const [notes, setNotes] = useState([])
  const [events, setEvents] = useState([])
  const [catalog, setCatalog] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const [busy, setBusy] = useState('')
  const [itemId, setItemId] = useState('')
  const [itemSizeId, setItemSizeId] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [paymentAmount, setPaymentAmount] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('CASH')
  const [transferMethod, setTransferMethod] = useState('NEQUI')
  const [noteBody, setNoteBody] = useState('')

  const applyBundle = useCallback((bundle) => {
    const [orderData, notesData, eventsData, itemsData] = bundle
    setOrder(orderData)
    setNotes(notesData)
    setEvents(eventsData)
    setCatalog(itemsData)
    setError('')
  }, [])

  const load = useCallback(async () => {
    try {
      applyBundle(await fetchOrderBundle(orderId))
    } catch (err) {
      setError(err.message || 'No se pudo cargar el pedido')
    } finally {
      setLoading(false)
    }
  }, [orderId, applyBundle])

  useEffect(() => {
    let cancelled = false
    fetchOrderBundle(orderId)
      .then((bundle) => {
        if (cancelled) return
        applyBundle(bundle)
        setPaymentMethod(
          bundle[0].preferred_payment_method === 'TRANSFER' ? 'TRANSFER' : 'CASH',
        )
        setLoading(false)
      })
      .catch((err) => {
        if (cancelled) return
        setError(err.message || 'No se pudo cargar el pedido')
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [orderId, applyBundle])

  const run = async (key, fn) => {
    setBusy(key)
    setActionError('')
    try {
      await fn()
      await load()
      if (onChanged) onChanged()
      return true
    } catch (err) {
      setActionError(err.message || 'No se pudo completar la acción')
      return false
    } finally {
      setBusy('')
    }
  }

  const handleStatus = (newStatus) =>
    run(`status-${newStatus}`, () => api.updateOrder(orderId, { order_status: newStatus }))

  const handleKitchen = (newStatus) =>
    run(`kitchen-${newStatus}`, () => api.updateKitchen(orderId, newStatus))

  const handleSelectItem = (nextItemId) => {
    setItemId(nextItemId)
    const selected = catalog.find((item) => item.id === nextItemId)
    const firstAvailable = (selected?.sizes || []).find((size) => size.is_available)
    setItemSizeId(firstAvailable ? firstAvailable.id : '')
  }

  const handleAddItem = async (event) => {
    event.preventDefault()
    if (!itemId) {
      setActionError('Selecciona un item del menú')
      return
    }
    const selected = catalog.find((item) => item.id === itemId)
    const hasSizes = (selected?.sizes || []).length > 0
    if (hasSizes && !itemSizeId) {
      setActionError('Selecciona un tamaño para el item')
      return
    }
    const qty = Math.max(1, Number(quantity) || 1)
    const payload = { item_id: itemId, quantity: qty }
    if (hasSizes) payload.item_size_id = itemSizeId
    const ok = await run('add-item', () => api.addOrderItem(orderId, payload))
    if (ok) {
      setItemId('')
      setItemSizeId('')
      setQuantity(1)
    }
  }

  const handleItemQuantity = (orderItem, nextQuantity) => {
    if (nextQuantity < 1) return
    run(`item-${orderItem.id}`, () => api.updateOrderItem(orderId, orderItem.id, nextQuantity))
  }

  const handleRemoveItem = (orderItem) => {
    if (!window.confirm('¿Quitar este item del pedido?')) return
    run(`remove-item-${orderItem.id}`, () => api.deleteOrderItem(orderId, orderItem.id))
  }

  const handleAddPayment = async (event) => {
    event.preventDefault()
    const amount = Number(paymentAmount)
    if (!Number.isFinite(amount) || amount <= 0) {
      setActionError('Ingresa un monto válido mayor a 0')
      return
    }
    const payload = {
      order_id: orderId,
      payment_amount: String(amount),
      payment_method: paymentMethod,
    }
    if (paymentMethod === 'TRANSFER') payload.transfer_method = transferMethod
    const ok = await run('add-payment', () => api.createPayment(payload))
    if (ok) setPaymentAmount('')
  }

  const handlePaymentStatus = (paymentId, newStatus) =>
    run(`payment-${paymentId}-${newStatus}`, () =>
      api.updatePayment(paymentId, { payment_status: newStatus }),
    )

  const handleAddNote = async (event) => {
    event.preventDefault()
    const body = noteBody.trim()
    if (!body) {
      setActionError('Escribe una nota antes de guardarla')
      return
    }
    const ok = await run('add-note', () => api.createNote(orderId, body))
    if (ok) setNoteBody('')
  }

  if (loading && !order) {
    return (
      <Modal title="Pedido" onClose={onClose} maxWidth="max-w-5xl">
        <Spinner label="Cargando pedido…" />
      </Modal>
    )
  }

  if (error && !order) {
    return (
      <Modal title="Pedido" onClose={onClose} maxWidth="max-w-5xl">
        <ErrorBanner message={error} />
      </Modal>
    )
  }

  if (!order) return null

  const editable = EDITABLE_ORDER_STATUSES.includes(order.order_status)
  const kitchenEditable = KITCHEN_EDITABLE_ORDER_STATUSES.includes(order.order_status)
  const kitchenNext = KITCHEN_NEXT[order.kitchen_status]
  const selectedItem = catalog.find((item) => item.id === itemId) || null
  const selectedItemSizes = (selectedItem?.sizes || []).filter((size) => size.is_available)
  const availableItems = catalog.filter(
    (item) =>
      item.is_active &&
      item.is_available &&
      ((item.sizes || []).length === 0 || (item.sizes || []).some((size) => size.is_available)),
  )
  const balance = Number(order.balance_due)
  const canAddPayment = PAYMENT_ALLOWED_ORDER_STATUSES.includes(order.order_status)
  const actions = ORDER_ACTIONS[order.order_status] || []

  return (
    <Modal
      title={`Pedido ${order.tracking_code}`}
      subtitle={
        <div className="flex flex-wrap items-center gap-2">
          <Badge className={ORDER_STATUS_STYLES[order.order_status]}>
            {ORDER_STATUS_LABELS[order.order_status] || order.order_status}
          </Badge>
          <Badge className={KITCHEN_STATUS_STYLES[order.kitchen_status]}>
            {KITCHEN_STATUS_LABELS[order.kitchen_status] || order.kitchen_status}
          </Badge>
          <span className="font-body text-xs text-text-muted">
            Creado {formatDateTime(order.created_at)}
          </span>
        </div>
      }
      onClose={onClose}
      maxWidth="max-w-5xl"
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={() => load()} disabled={Boolean(busy)}>
            <RefreshCw size={14} /> Actualizar
          </Button>
          <Button variant="ghost" onClick={onClose}>
            Cerrar
          </Button>
        </>
      }
    >
      <div className="space-y-6">
        <ErrorBanner message={actionError || error} />

        <div className="grid sm:grid-cols-3 gap-3">
          <Card className="p-4">
            <p className="font-body text-[11px] uppercase tracking-wider text-text-muted">Total</p>
            <p className="font-heading text-2xl text-text-light mt-1">
              {formatMoney(order.total_amount)}
            </p>
          </Card>
          <Card className="p-4">
            <p className="font-body text-[11px] uppercase tracking-wider text-text-muted">Pagado</p>
            <p className="font-heading text-2xl text-emerald-300 mt-1">
              {formatMoney(order.paid_amount)}
            </p>
          </Card>
          <Card className="p-4">
            <p className="font-body text-[11px] uppercase tracking-wider text-text-muted">Saldo</p>
            <p
              className={`font-heading text-2xl mt-1 ${
                balance > 0 ? 'text-amber-300' : balance < 0 ? 'text-red-300' : 'text-emerald-300'
              }`}
            >
              {formatMoney(order.balance_due)}
            </p>
          </Card>
        </div>

        <Card className="p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="font-body text-sm font-semibold text-text-light">
                {order.guest?.guest_name}
              </p>
              <p className="font-body text-xs text-text-muted">
                {order.guest?.guest_phone_number}
                {order.guest?.guest_email ? ` · ${order.guest.guest_email}` : ''}
              </p>
              {order.guest?.guest_address && (
                <p className="font-body text-xs text-text-muted">
                  Dirección cliente: {order.guest.guest_address}
                </p>
              )}
              {order.delivery_address && (
                <p className="font-body text-xs text-text-muted">
                  Entrega: {order.delivery_address}
                </p>
              )}
              {order.guest_notes && (
                <p className="font-body text-xs text-amber-200/80">
                  Notas del pedido: {order.guest_notes}
                </p>
              )}
            </div>
            <div className="flex flex-col items-end gap-1.5">
              <Badge className="bg-white/5 text-text-muted border-white/10">
                {SERVICE_AREA_LABELS[order.service_area] || order.service_area}
              </Badge>
              {order.preferred_payment_method && (
                <Badge className="bg-white/5 text-text-muted border-white/10">
                  Pago preferido: {PAYMENT_METHOD_LABELS[order.preferred_payment_method] || order.preferred_payment_method}
                </Badge>
              )}
            </div>
          </div>
        </Card>

        <div className="grid md:grid-cols-2 gap-4">
          <Card className="p-4">
            <SectionTitle hint="Transiciones válidas según el estado actual">
              Estado del pedido
            </SectionTitle>
            {actions.length === 0 ? (
              <p className="font-body text-sm text-text-muted">
                Sin acciones disponibles para este estado.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {actions.map((action) => (
                  <Button
                    key={action.to}
                    size="sm"
                    variant={action.tone}
                    disabled={Boolean(busy)}
                    onClick={() => handleStatus(action.to)}
                  >
                    {busy === `status-${action.to}` ? 'Aplicando…' : action.label}
                  </Button>
                ))}
              </div>
            )}
            {order.order_status === 'PAID' && balance !== 0 && (
              <p className="font-body text-xs text-amber-300 mt-3">
                Para cerrar o entregar el saldo debe ser 0 (actual: {formatMoney(order.balance_due)}).
              </p>
            )}
          </Card>

          <Card className="p-4">
            <SectionTitle hint="Flujo de cocina">Cocina</SectionTitle>
            <div className="flex items-center gap-3 flex-wrap">
              <Badge className={KITCHEN_STATUS_STYLES[order.kitchen_status]}>
                {KITCHEN_STATUS_LABELS[order.kitchen_status] || order.kitchen_status}
              </Badge>
              {kitchenEditable && kitchenNext ? (
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={Boolean(busy)}
                  onClick={() => handleKitchen(kitchenNext.to)}
                >
                  {busy === `kitchen-${kitchenNext.to}` ? 'Aplicando…' : kitchenNext.label}
                </Button>
              ) : kitchenEditable && !kitchenNext ? (
                <span className="font-body text-xs text-emerald-300 flex items-center gap-1">
                  <Check size={14} /> Cocina lista
                </span>
              ) : (
                <span className="font-body text-xs text-text-muted">
                  La cocina solo se actualiza con el pedido abierto o pagado.
                </span>
              )}
            </div>
          </Card>
        </div>

        <Card className="p-4">
          <SectionTitle
            hint={
              editable
                ? 'Puedes editar cantidades y agregar items'
                : 'El pedido ya no admite cambios de items'
            }
          >
            Items
          </SectionTitle>
          {order.items.length === 0 ? (
            <p className="font-body text-sm text-text-muted">Sin items todavía.</p>
          ) : (
            <div className="divide-y divide-white/5">
              {order.items.map((orderItem) => (
                <div key={orderItem.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-body text-sm text-text-light truncate">
                      {menuItemName(orderItem.menu_item)}
                      {orderItemSizeLabel(orderItem) ? (
                        <span className="text-text-muted"> · {orderItemSizeLabel(orderItem)}</span>
                      ) : null}
                    </p>
                    <p className="font-body text-xs text-text-muted">
                      {formatMoney(orderItem.unit_price)} c/u
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {editable ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleItemQuantity(orderItem, orderItem.quantity - 1)}
                          disabled={Boolean(busy) || orderItem.quantity <= 1}
                          className="p-1.5 rounded-md border border-white/10 text-text-muted hover:text-text-light disabled:opacity-40"
                          aria-label="Disminuir cantidad"
                        >
                          <Minus size={14} />
                        </button>
                        <span className="font-body text-sm w-6 text-center">
                          {orderItem.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleItemQuantity(orderItem, orderItem.quantity + 1)}
                          disabled={Boolean(busy)}
                          className="p-1.5 rounded-md border border-white/10 text-text-muted hover:text-text-light disabled:opacity-40"
                          aria-label="Aumentar cantidad"
                        >
                          <Plus size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(orderItem)}
                          disabled={Boolean(busy)}
                          className="p-1.5 rounded-md border border-red-500/30 text-red-300 hover:bg-red-500/10 disabled:opacity-40"
                          aria-label="Quitar item"
                        >
                          <Trash2 size={14} />
                        </button>
                      </>
                    ) : (
                      <span className="font-body text-sm text-text-muted">x{orderItem.quantity}</span>
                    )}
                    <span className="font-body text-sm font-semibold w-24 text-right">
                      {formatMoney(orderItem.subtotal)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {editable && (
            <form
              onSubmit={handleAddItem}
              className={`mt-4 pt-4 border-t border-white/10 grid gap-3 items-end ${
                selectedItemSizes.length > 0
                  ? 'sm:grid-cols-[1fr_190px_110px_auto]'
                  : 'sm:grid-cols-[1fr_110px_auto]'
              }`}
            >
              <Select
                label="Agregar item"
                value={itemId}
                onChange={(event) => handleSelectItem(event.target.value)}
              >
                <option value="" className="bg-surface-charcoal">
                  Selecciona un item…
                </option>
                {availableItems.map((item) => (
                  <option key={item.id} value={item.id} className="bg-surface-charcoal">
                    {menuItemName(item)} · {formatMoney(item.price)}
                  </option>
                ))}
              </Select>
              {selectedItemSizes.length > 0 && (
                <Select
                  label="Tamaño"
                  value={itemSizeId}
                  onChange={(event) => setItemSizeId(event.target.value)}
                >
                  {selectedItemSizes.map((size) => (
                    <option key={size.id} value={size.id} className="bg-surface-charcoal">
                      {size.label_es || size.label_en} · {formatMoney(size.price)}
                    </option>
                  ))}
                </Select>
              )}
              <Input
                label="Cantidad"
                type="number"
                min="1"
                value={quantity}
                onChange={(event) => setQuantity(event.target.value)}
              />
              <Button type="submit" disabled={Boolean(busy)}>
                <Plus size={16} /> Agregar
              </Button>
            </form>
          )}
          {editable && availableItems.length === 0 && (
            <p className="font-body text-xs text-amber-300 mt-2">
              No hay items activos y disponibles en el menú. Créalos en la pestaña Menú.
            </p>
          )}
        </Card>

        <Card className="p-4">
          <SectionTitle
            hint={`Recaudado: ${formatMoney(order.paid_amount)} · Saldo: ${formatMoney(
              order.balance_due,
            )}`}
          >
            Pagos
          </SectionTitle>
          {order.payments.length === 0 ? (
            <p className="font-body text-sm text-text-muted">Sin pagos registrados.</p>
          ) : (
            <div className="divide-y divide-white/5">
              {order.payments.map((payment) => (
                <div
                  key={payment.id}
                  className="py-2.5 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="font-body text-sm text-text-light">
                      {PAYMENT_METHOD_LABELS[payment.payment_method] || payment.payment_method}
                      {payment.transfer_method_label ? ` · ${payment.transfer_method_label}` : ''}
                    </p>
                    <p className="font-body text-xs text-text-muted">
                      {formatDateTime(payment.created_at)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-body text-sm font-semibold">
                      {formatMoney(payment.payment_amount)}
                    </span>
                    <Badge className={PAYMENT_STATUS_STYLES[payment.payment_status]}>
                      {PAYMENT_STATUS_LABELS[payment.payment_status] || payment.payment_status}
                    </Badge>
                    {(PAYMENT_TRANSITIONS[payment.payment_status] || []).map((transition) => (
                      <Button
                        key={transition.to}
                        size="sm"
                        variant={transition.tone}
                        disabled={Boolean(busy)}
                        onClick={() => handlePaymentStatus(payment.id, transition.to)}
                      >
                        {busy === `payment-${payment.id}-${transition.to}`
                          ? '…'
                          : transition.label}
                      </Button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {canAddPayment && (
            <form
              onSubmit={handleAddPayment}
              className="mt-4 pt-4 border-t border-white/10 grid sm:grid-cols-[150px_170px_1fr_auto] gap-3 items-end"
            >
              <Input
                label="Monto"
                type="number"
                min="0.01"
                step="0.01"
                value={paymentAmount}
                onChange={(event) => setPaymentAmount(event.target.value)}
                placeholder={balance > 0 ? String(balance) : '0'}
              />
              <Select
                label="Método"
                value={paymentMethod}
                onChange={(event) => setPaymentMethod(event.target.value)}
              >
                {PAYMENT_METHOD_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value} className="bg-surface-charcoal">
                    {option.label}
                  </option>
                ))}
              </Select>
              {paymentMethod === 'TRANSFER' ? (
                <Select
                  label="Medio de transferencia"
                  value={transferMethod}
                  onChange={(event) => setTransferMethod(event.target.value)}
                >
                  {TRANSFER_METHODS.map((method) => (
                    <option key={method.value} value={method.value} className="bg-surface-charcoal">
                      {method.label}
                    </option>
                  ))}
                </Select>
              ) : (
                <div className="hidden sm:block" />
              )}
              <div className="flex gap-2">
                {balance > 0 && (
                  <Button
                    size="md"
                    variant="secondary"
                    onClick={() => setPaymentAmount(String(balance))}
                  >
                    Usar saldo
                  </Button>
                )}
                <Button type="submit" disabled={Boolean(busy)}>
                  <Plus size={16} /> Registrar
                </Button>
              </div>
            </form>
          )}
        </Card>

        <div className="grid md:grid-cols-2 gap-4">
          <Card className="p-4">
            <SectionTitle hint="Solo visibles para el staff">Notas internas</SectionTitle>
            {notes.length === 0 ? (
              <p className="font-body text-sm text-text-muted">Sin notas.</p>
            ) : (
              <ul className="space-y-2">
                {notes.map((note) => (
                  <li
                    key={note.id}
                    className="rounded-lg bg-white/[0.03] border border-white/5 px-3 py-2"
                  >
                    <p className="font-body text-sm text-text-light whitespace-pre-wrap">
                      {note.body}
                    </p>
                    <p className="font-body text-[11px] text-text-muted mt-1">
                      {formatDateTime(note.created_at)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
            <form onSubmit={handleAddNote} className="mt-4 space-y-2">
              <Textarea
                label="Nueva nota"
                value={noteBody}
                onChange={(event) => setNoteBody(event.target.value)}
                placeholder="Ej: Cliente frecuente, pidió sin cebolla…"
              />
              <Button type="submit" size="sm" disabled={Boolean(busy)}>
                Agregar nota
              </Button>
            </form>
          </Card>

          <Card className="p-4">
            <SectionTitle hint="Historial de eventos del pedido">Actividad</SectionTitle>
            {events.length === 0 ? (
              <p className="font-body text-sm text-text-muted">Sin eventos.</p>
            ) : (
              <ol className="space-y-2.5">
                {[...events].reverse().map((event) => (
                  <li key={event.id} className="flex items-start gap-3">
                    <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-brand-primary shrink-0" />
                    <div className="min-w-0">
                      <p className="font-body text-sm text-text-light">{describeEvent(event)}</p>
                      <p className="font-body text-[11px] text-text-muted">
                        {formatDateTime(event.created_at)} ·{' '}
                        {event.actor === 'SYSTEM' ? 'Sistema' : 'Staff'}
                        {!event.is_public && ' · Interno'}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </div>
      </div>
    </Modal>
  )
}
