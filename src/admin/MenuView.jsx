import { useEffect, useState } from 'react'
import { Pencil, Plus, RefreshCw, RotateCcw, Trash2 } from 'lucide-react'
import { api } from './api'
import { CATEGORY_LABELS, CATEGORY_OPTIONS } from './constants'
import { formatMoney } from './utils'
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Input,
  Modal,
  Select,
  Spinner,
  Textarea,
} from './ui'

const EMPTY_FORM = {
  name: '',
  description: '',
  price: '',
  size: '',
  category: 'CLASSIC',
  image_url: '',
  is_available: true,
}

function ItemFormModal({ item, onClose, onSaved }) {
  const [form, setForm] = useState(() =>
    item
      ? {
          name: item.name,
          description: item.description || '',
          price: String(item.price),
          size: item.size || '',
          category: item.category,
          image_url: item.image_url || '',
          is_available: item.is_available,
        }
      : EMPTY_FORM,
  )
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const update = (field) => (event) => setForm((prev) => ({ ...prev, [field]: event.target.value }))

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    const name = form.name.trim()
    const price = form.price.trim()
    if (!name) {
      setError('Ingresa un nombre para el item')
      return
    }
    const priceNumber = Number(price)
    if (!Number.isFinite(priceNumber) || priceNumber <= 0) {
      setError('Ingresa un precio válido mayor a 0')
      return
    }

    const payload = {
      name,
      price,
      category: form.category,
      is_available: form.is_available,
    }
    if (form.description.trim()) payload.description = form.description.trim()
    if (form.size.trim()) payload.size = form.size.trim()
    if (form.image_url.trim()) payload.image_url = form.image_url.trim()

    setSaving(true)
    try {
      if (item) {
        await api.updateItem(item.id, payload)
      } else {
        await api.createItem(payload)
      }
      onSaved()
    } catch (err) {
      setError(err.message || 'No se pudo guardar el item')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      title={item ? 'Editar item' : 'Nuevo item'}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" form="item-form" disabled={saving}>
            {saving ? 'Guardando…' : 'Guardar item'}
          </Button>
        </>
      }
    >
      <form id="item-form" onSubmit={handleSubmit} className="space-y-4" noValidate>
        <Input
          label="Nombre"
          value={form.name}
          onChange={update('name')}
          placeholder="Pizza Margherita"
        />
        <Textarea
          label="Descripción"
          value={form.description}
          onChange={update('description')}
          placeholder="Salsa de la casa, mozzarella…"
        />
        <div className="grid sm:grid-cols-2 gap-4">
          <Input
            label="Precio (COP)"
            type="number"
            min="1"
            step="0.01"
            value={form.price}
            onChange={update('price')}
            placeholder="30000"
          />
          <Select label="Categoría" value={form.category} onChange={update('category')}>
            {CATEGORY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value} className="bg-surface-charcoal">
                {option.label}
              </option>
            ))}
          </Select>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <Input
            label="Tamaño (opcional)"
            value={form.size}
            onChange={update('size')}
            placeholder="Personal, mediana…"
          />
          <Input
            label="URL de imagen (opcional)"
            value={form.image_url}
            onChange={update('image_url')}
            placeholder="https://…"
          />
        </div>
        <label className="flex items-center gap-2 font-body text-sm text-text-light cursor-pointer">
          <input
            type="checkbox"
            checked={form.is_available}
            onChange={(event) =>
              setForm((prev) => ({ ...prev, is_available: event.target.checked }))
            }
            className="accent-brand-primary w-4 h-4"
          />
          Disponible para pedidos
        </label>
        <ErrorBanner message={error} />
      </form>
    </Modal>
  )
}

export default function MenuView() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [formOpen, setFormOpen] = useState(false)
  const [editingItem, setEditingItem] = useState(null)

  useEffect(() => {
    let cancelled = false
    api
      .listItems({ limit: 200 })
      .then((data) => {
        if (cancelled) return
        setItems(data)
        setError('')
        setLoading(false)
      })
      .catch((err) => {
        if (cancelled) return
        setError(err.message || 'No se pudieron cargar los items')
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [reloadKey])

  const refresh = () => setReloadKey((key) => key + 1)

  const handleToggleAvailable = async (item) => {
    setError('')
    try {
      await api.updateItem(item.id, { is_available: !item.is_available })
      refresh()
    } catch (err) {
      setError(err.message || 'No se pudo actualizar la disponibilidad')
    }
  }

  const handleToggleActive = async (item) => {
    if (item.is_active && !window.confirm(`¿Desactivar "${item.name}"?`)) return
    setError('')
    try {
      if (item.is_active) {
        await api.deleteItem(item.id)
      } else {
        await api.updateItem(item.id, { is_active: true })
      }
      refresh()
    } catch (err) {
      setError(err.message || 'No se pudo actualizar el item')
    }
  }

  const openCreate = () => {
    setEditingItem(null)
    setFormOpen(true)
  }

  const openEdit = (item) => {
    setEditingItem(item)
    setFormOpen(true)
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-heading text-4xl tracking-wide">Menú</h1>
          <p className="font-body text-sm text-text-muted mt-1">
            Items disponibles para agregar a los pedidos
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={refresh}>
            <RefreshCw size={14} /> Actualizar
          </Button>
          <Button size="sm" onClick={openCreate}>
            <Plus size={16} /> Nuevo item
          </Button>
        </div>
      </div>

      <ErrorBanner message={error} />

      {loading ? (
        <Spinner label="Cargando menú…" />
      ) : items.length === 0 ? (
        <EmptyState
          title="Tu menú está vacío"
          description="Crea el primer item para poder agregarlo a los pedidos."
        >
          <Button onClick={openCreate}>
            <Plus size={16} /> Nuevo item
          </Button>
        </EmptyState>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-white/[0.03] text-text-muted">
                <tr className="font-body text-[11px] uppercase tracking-wider">
                  <th className="px-4 py-3">Item</th>
                  <th className="px-4 py-3">Categoría</th>
                  <th className="px-4 py-3 text-right">Precio</th>
                  <th className="px-4 py-3">Disponible</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 font-body text-sm">
                {items.map((item) => (
                  <tr key={item.id} className={item.is_active ? '' : 'opacity-60'}>
                    <td className="px-4 py-3">
                      <p className="text-text-light font-semibold">{item.name}</p>
                      {item.description && (
                        <p className="text-xs text-text-muted line-clamp-1 max-w-md">
                          {item.description}
                        </p>
                      )}
                      {item.size && <p className="text-xs text-text-muted">Tamaño: {item.size}</p>}
                    </td>
                    <td className="px-4 py-3">
                      <Badge className="bg-white/5 text-text-muted border-white/10">
                        {CATEGORY_LABELS[item.category] || item.category}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right text-text-light whitespace-nowrap">
                      {formatMoney(item.price)}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => handleToggleAvailable(item)}
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors ${
                          item.is_available
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/25'
                            : 'bg-white/5 text-text-muted border-white/10 hover:bg-white/10'
                        }`}
                      >
                        {item.is_available ? 'Disponible' : 'No disponible'}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        className={
                          item.is_active
                            ? 'bg-sky-500/15 text-sky-300 border-sky-500/30'
                            : 'bg-red-500/15 text-red-300 border-red-500/30'
                        }
                      >
                        {item.is_active ? 'Activo' : 'Inactivo'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <Button variant="secondary" size="sm" onClick={() => openEdit(item)}>
                          <Pencil size={13} /> Editar
                        </Button>
                        <Button
                          variant={item.is_active ? 'danger' : 'success'}
                          size="sm"
                          onClick={() => handleToggleActive(item)}
                        >
                          {item.is_active ? (
                            <>
                              <Trash2 size={13} /> Desactivar
                            </>
                          ) : (
                            <>
                              <RotateCcw size={13} /> Reactivar
                            </>
                          )}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {formOpen && (
        <ItemFormModal
          item={editingItem}
          onClose={() => setFormOpen(false)}
          onSaved={() => {
            setFormOpen(false)
            refresh()
          }}
        />
      )}
    </div>
  )
}
