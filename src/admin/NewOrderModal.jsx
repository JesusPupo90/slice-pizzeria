import { useState } from 'react'
import { Plus } from 'lucide-react'
import { api } from './api'
import { SERVICE_AREA_OPTIONS } from './constants'
import { Button, ErrorBanner, Input, Modal, Select, Textarea } from './ui'

const EMPTY_FORM = {
  service_area: 'PICKUP',
  delivery_address: '',
  guest_name: '',
  guest_phone_number: '',
  guest_email: '',
  guest_address: '',
  guest_notes: '',
}

export default function NewOrderModal({ onClose, onCreated }) {
  const [form, setForm] = useState(EMPTY_FORM)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const update = (field) => (event) => setForm((prev) => ({ ...prev, [field]: event.target.value }))

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    if (!form.guest_name.trim()) {
      setError('Ingresa el nombre del cliente')
      return
    }
    if (!form.guest_phone_number.trim()) {
      setError('Ingresa el teléfono del cliente')
      return
    }

    const guest = {
      guest_name: form.guest_name.trim(),
      guest_phone_number: form.guest_phone_number.trim(),
    }
    if (form.guest_email.trim()) guest.guest_email = form.guest_email.trim()
    if (form.guest_address.trim()) guest.guest_address = form.guest_address.trim()

    const payload = {
      service_area: form.service_area,
      guest,
      reuse_guest: true,
    }
    if (form.service_area === 'DELIVERY' && form.delivery_address.trim()) {
      payload.delivery_address = form.delivery_address.trim()
    }
    if (form.guest_notes.trim()) payload.guest_notes = form.guest_notes.trim()

    setSaving(true)
    try {
      const created = await api.createOrder(payload)
      onCreated(created)
    } catch (err) {
      setError(err.message || 'No se pudo crear el pedido')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      title="Nuevo pedido"
      subtitle={
        <p className="font-body text-xs text-text-muted">
          Si el teléfono ya existe, se reutiliza el cliente y se actualizan sus datos.
        </p>
      }
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" form="new-order-form" disabled={saving}>
            <Plus size={16} /> {saving ? 'Creando…' : 'Crear pedido'}
          </Button>
        </>
      }
    >
      <form id="new-order-form" onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="grid sm:grid-cols-2 gap-4">
          <Select label="Área de servicio" value={form.service_area} onChange={update('service_area')}>
            {SERVICE_AREA_OPTIONS.map((option) => (
              <option key={option.value} value={option.value} className="bg-surface-charcoal">
                {option.label}
              </option>
            ))}
          </Select>
          {form.service_area === 'DELIVERY' && (
            <Input
              label="Dirección de entrega"
              value={form.delivery_address}
              onChange={update('delivery_address')}
              placeholder="Calle 10 # 20-30, apto 101"
            />
          )}
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <Input
            label="Nombre del cliente"
            value={form.guest_name}
            onChange={update('guest_name')}
            placeholder="Ana María"
          />
          <Input
            label="Teléfono"
            value={form.guest_phone_number}
            onChange={update('guest_phone_number')}
            placeholder="300 123 4567"
            inputMode="tel"
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <Input
            label="Email (opcional)"
            type="email"
            value={form.guest_email}
            onChange={update('guest_email')}
            placeholder="ana@correo.com"
          />
          <Input
            label="Dirección del cliente (opcional)"
            value={form.guest_address}
            onChange={update('guest_address')}
            placeholder="Calle 1 # 2-3"
          />
        </div>

        <Textarea
          label="Notas del pedido (opcional)"
          value={form.guest_notes}
          onChange={update('guest_notes')}
          placeholder="Sin cebolla, timbre rojo…"
        />

        <ErrorBanner message={error} />
      </form>
    </Modal>
  )
}
