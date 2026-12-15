import { useEffect, useState } from 'react'
import { Pencil, Plus, RefreshCw, RotateCcw, Store, Trash2 } from 'lucide-react'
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
  name_es: '',
  name_en: '',
  description_es: '',
  description_en: '',
  price: '',
  category: 'PIZZAS',
  image_url: '',
  is_available: true,
  sizes: [],
}

function itemToForm(item) {
  return {
    name_es: item.name_es || '',
    name_en: item.name_en || '',
    description_es: item.description_es || '',
    description_en: item.description_en || '',
    price: String(item.price),
    category: item.category,
    image_url: item.image_url || '',
    is_available: item.is_available,
    sizes: (item.sizes || []).map((size) => ({
      id: size.id,
      label_es: size.label_es || '',
      label_en: size.label_en || '',
      price: String(size.price),
      is_available: size.is_available,
    })),
  }
}

function itemDisplayName(item) {
  return item.name_es || item.name_en || 'Item'
}

function ItemFormModal({ item, onClose, onSaved }) {
  const [form, setForm] = useState(() => (item ? itemToForm(item) : EMPTY_FORM))
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const update = (field) => (event) => setForm((prev) => ({ ...prev, [field]: event.target.value }))

  const updateSize = (index, field, value) =>
    setForm((prev) => ({
      ...prev,
      sizes: prev.sizes.map((size, i) => (i === index ? { ...size, [field]: value } : size)),
    }))

  const addSize = () =>
    setForm((prev) => ({
      ...prev,
      sizes: [...prev.sizes, { label_es: '', label_en: '', price: '', is_available: true }],
    }))

  const removeSize = (index) =>
    setForm((prev) => ({
      ...prev,
      sizes: prev.sizes.filter((_, i) => i !== index),
    }))

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    const nameEs = form.name_es.trim()
    const nameEn = form.name_en.trim()
    if (!nameEs && !nameEn) {
      setError('Ingresa al menos el nombre en español o en inglés')
      return
    }
    const priceNumber = Number(form.price)
    if (!Number.isFinite(priceNumber) || priceNumber <= 0) {
      setError('Ingresa un precio base válido mayor a 0')
      return
    }

    for (const size of form.sizes) {
      if (!size.label_es.trim() && !size.label_en.trim()) {
        setError('Cada tamaño debe tener etiqueta en español o inglés')
        return
      }
      const sizePrice = Number(size.price)
      if (!Number.isFinite(sizePrice) || sizePrice <= 0) {
        setError('Cada tamaño debe tener un precio válido mayor a 0')
        return
      }
    }

    const payload = {
      name_es: nameEs || null,
      name_en: nameEn || null,
      description_es: form.description_es.trim() || null,
      description_en: form.description_en.trim() || null,
      price: form.price.trim(),
      category: form.category,
      image_url: form.image_url.trim() || null,
      is_available: form.is_available,
      sizes: form.sizes.map((size, index) => ({
        ...(size.id ? { id: size.id } : {}),
        label_es: size.label_es.trim() || null,
        label_en: size.label_en.trim() || null,
        price: String(size.price).trim(),
        sort_order: index,
        is_available: size.is_available !== false,
      })),
    }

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
      maxWidth="max-w-3xl"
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
        <div className="grid sm:grid-cols-2 gap-4">
          <Input
            label="Nombre (ES)"
            value={form.name_es}
            onChange={update('name_es')}
            placeholder="Pizza Margherita"
          />
          <Input
            label="Nombre (EN)"
            value={form.name_en}
            onChange={update('name_en')}
            placeholder="Margherita Pizza"
          />
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <Textarea
            label="Descripción (ES)"
            value={form.description_es}
            onChange={update('description_es')}
            placeholder="Salsa de la casa, mozzarella…"
          />
          <Textarea
            label="Descripción (EN)"
            value={form.description_en}
            onChange={update('description_en')}
            placeholder="House sauce, mozzarella…"
          />
        </div>
        <div className="grid sm:grid-cols-3 gap-4">
          <Input
            label="Precio base (COP)"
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

        <div className="space-y-2 border-t border-white/10 pt-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="font-body text-xs uppercase tracking-wider text-text-muted">
                Tamaños / variantes (opcional)
              </p>
              <p className="font-body text-xs text-text-muted mt-0.5">
                Si agregas tamaños, el precio del pedido será el del tamaño elegido.
              </p>
            </div>
            <Button variant="secondary" size="sm" onClick={addSize}>
              <Plus size={13} /> Agregar tamaño
            </Button>
          </div>

          {form.sizes.length === 0 ? (
            <p className="font-body text-xs text-text-muted">
              Sin tamaños: se usa el precio base del item.
            </p>
          ) : (
            form.sizes.map((size, index) => (
              <div
                key={size.id || `new-${index}`}
                className="grid sm:grid-cols-[1fr_1fr_120px_auto] gap-2 items-end border border-white/10 rounded-lg p-3"
              >
                <Input
                  label="Etiqueta (ES)"
                  value={size.label_es}
                  onChange={(event) => updateSize(index, 'label_es', event.target.value)}
                  placeholder="Mediana"
                />
                <Input
                  label="Etiqueta (EN)"
                  value={size.label_en}
                  onChange={(event) => updateSize(index, 'label_en', event.target.value)}
                  placeholder="Medium"
                />
                <Input
                  label="Precio"
                  type="number"
                  min="1"
                  step="0.01"
                  value={size.price}
                  onChange={(event) => updateSize(index, 'price', event.target.value)}
                  placeholder="30000"
                />
                <button
                  type="button"
                  onClick={() => removeSize(index)}
                  className="p-2 mb-0.5 rounded-md border border-red-500/30 text-red-300 hover:bg-red-500/10"
                  aria-label="Quitar tamaño"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))
          )}
        </div>

        <ErrorBanner message={error} />
      </form>
    </Modal>
  )
}

export default function MenuView() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [formOpen, setFormOpen] = useState(false)
  const [editingItem, setEditingItem] = useState(null)
  const [seeding, setSeeding] = useState(false)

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

  const handleSeed = async () => {
    setSeeding(true)
    setError('')
    setNotice('')
    try {
      const result = await api.seedDemoItems()
      setNotice(`Menú demo: ${result.created} creados, ${result.skipped} omitidos`)
      refresh()
    } catch (err) {
      setError(err.message || 'No se pudo cargar el menú demo')
    } finally {
      setSeeding(false)
    }
  }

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
    if (item.is_active && !window.confirm(`¿Desactivar "${itemDisplayName(item)}"?`)) return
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
            Items disponibles para agregar a los pedidos · el menú público se alimenta de aquí
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={handleSeed} disabled={seeding}>
            <Store size={14} /> {seeding ? 'Cargando…' : 'Cargar menú de ejemplo'}
          </Button>
          <Button variant="secondary" size="sm" onClick={refresh}>
            <RefreshCw size={14} /> Actualizar
          </Button>
          <Button size="sm" onClick={openCreate}>
            <Plus size={16} /> Nuevo item
          </Button>
        </div>
      </div>

      <ErrorBanner message={error} />
      {notice && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 font-body text-sm text-emerald-300">
          {notice}
        </div>
      )}

      {loading ? (
        <Spinner label="Cargando menú…" />
      ) : items.length === 0 ? (
        <EmptyState
          title="Tu menú está vacío"
          description="Crea el primer item o carga el menú de ejemplo para empezar."
        >
          <div className="flex flex-wrap justify-center gap-2">
            <Button onClick={openCreate}>
              <Plus size={16} /> Nuevo item
            </Button>
            <Button variant="secondary" onClick={handleSeed} disabled={seeding}>
              <Store size={15} /> {seeding ? 'Cargando…' : 'Cargar menú de ejemplo'}
            </Button>
          </div>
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
                  <th className="px-4 py-3">Tamaños</th>
                  <th className="px-4 py-3">Disponible</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 font-body text-sm">
                {items.map((item) => (
                  <tr key={item.id} className={item.is_active ? '' : 'opacity-60'}>
                    <td className="px-4 py-3">
                      <p className="text-text-light font-semibold">{itemDisplayName(item)}</p>
                      {item.name_es && item.name_en && (
                        <p className="text-xs text-text-muted">EN: {item.name_en}</p>
                      )}
                      {item.description_es && (
                        <p className="text-xs text-text-muted line-clamp-1 max-w-md">
                          {item.description_es}
                        </p>
                      )}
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
                      {item.sizes?.length ? (
                        <div className="flex flex-col gap-0.5 text-xs text-text-muted">
                          {item.sizes.map((size) => (
                            <span key={size.id}>
                              {size.label_es || size.label_en} · {formatMoney(size.price)}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-xs text-text-muted">—</span>
                      )}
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
