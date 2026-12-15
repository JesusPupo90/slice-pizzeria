import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowRight, CheckCircle, DollarSign, Landmark, Pizza, X } from 'lucide-react'
import { useCart, useCartDispatch } from '../../context/CartContext'
import { createPublicOrder } from '../../storefront/api'
import { formatCop } from '../../utils/money'

const EMPTY_FORM = {
  name: '',
  phone: '',
  address: '',
  notes: '',
  serviceArea: 'DELIVERY',
  payment: 'CASH',
}

const SERVICE_AREAS = [
  { value: 'DINE_IN', labelKey: 'checkout.dineIn' },
  { value: 'PICKUP', labelKey: 'checkout.pickup' },
  { value: 'DELIVERY', labelKey: 'checkout.delivery' },
]

export default function CheckoutModal({ slug }) {
  const { t } = useTranslation()
  const { isCheckoutOpen, items, subtotal } = useCart()
  const dispatch = useCartDispatch()

  const [step, setStep] = useState('form')
  const [form, setForm] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [placedOrder, setPlacedOrder] = useState(null)

  const handleClose = () => {
    if (step === 'success') {
      dispatch({ type: 'CLEAR_CART' })
      dispatch({ type: 'CLOSE_CART' })
    }
    setStep('form')
    setErrors({})
    setSubmitError('')
    setPlacedOrder(null)
    setForm(EMPTY_FORM)
    dispatch({ type: 'CLOSE_CHECKOUT' })
  }

  useEffect(() => {
    if (!isCheckoutOpen) return
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') dispatch({ type: 'CLOSE_CHECKOUT' })
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isCheckoutOpen, dispatch])

  if (!isCheckoutOpen) return null

  const validateForm = () => {
    const newErrors = {}
    if (!form.name.trim() || form.name.trim().length < 3) {
      newErrors.name = t('checkout.errName')
    }
    const phoneRegex = /^[0-9\s+-]{7,15}$/
    if (!form.phone.trim() || !phoneRegex.test(form.phone.trim())) {
      newErrors.phone = t('checkout.errPhone')
    }
    if (
      form.serviceArea === 'DELIVERY' &&
      (!form.address.trim() || form.address.trim().length < 5)
    ) {
      newErrors.address = t('checkout.errAddress')
    }
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitError('')
    if (!validateForm()) return
    if (items.length === 0) {
      setSubmitError(t('checkout.emptyCart'))
      return
    }
    setSubmitting(true)
    try {
      const payload = {
        guest: {
          guest_name: form.name.trim(),
          guest_phone_number: form.phone.trim(),
        },
        service_area: form.serviceArea,
        preferred_payment_method: form.payment,
        items: items.map((line) => ({
          item_id: line.product.id,
          ...(line.size?.id ? { item_size_id: line.size.id } : {}),
          quantity: line.quantity,
        })),
      }
      if (form.serviceArea === 'DELIVERY') payload.delivery_address = form.address.trim()
      if (form.notes.trim()) payload.guest_notes = form.notes.trim()

      const created = await createPublicOrder(slug, payload)
      setPlacedOrder(created)
      setStep('success')
    } catch (err) {
      setSubmitError(err.message || t('checkout.errSubmit'))
    } finally {
      setSubmitting(false)
    }
  }

  const updateField = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }))
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: null }))
    }
  }

  const inputClass = (hasError) =>
    `w-full bg-white/5 border rounded-lg px-3 py-2 font-body text-base text-text-light placeholder-text-muted/50 focus:outline-none transition-colors ${
      hasError ? 'border-red-500' : 'border-white/10 focus:border-brand-primary'
    }`

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-surface-charcoal rounded-2xl border border-white/10 shadow-2xl max-h-[90vh] overflow-y-auto">
        {step === 'form' ? (
          <>
            <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
              <h2 className="font-heading text-2xl text-text-light">{t('checkout.title')}</h2>
              <button
                onClick={handleClose}
                className="p-2 text-text-muted hover:text-text-light transition-colors"
                aria-label={t('navbar.close')}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-5" noValidate>
              <div>
                <span className="block font-body text-sm text-text-muted mb-1.5">
                  {t('checkout.serviceArea')}
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {SERVICE_AREAS.map((area) => (
                    <button
                      key={area.value}
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, serviceArea: area.value }))}
                      className={`px-3 py-2.5 rounded-lg border font-body text-sm font-semibold transition-all duration-200 ${
                        form.serviceArea === area.value
                          ? 'bg-brand-primary border-brand-primary text-text-light'
                          : 'border-white/10 text-text-muted hover:border-brand-primary/50'
                      }`}
                    >
                      {t(area.labelKey)}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block font-body text-sm text-text-muted mb-1.5">
                  {t('checkout.name')}
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={updateField('name')}
                  placeholder={t('checkout.namePlaceholder')}
                  className={inputClass(errors.name)}
                />
                {errors.name && <p className="text-red-400 text-xs mt-1 font-body">{errors.name}</p>}
              </div>

              <div>
                <label className="block font-body text-sm text-text-muted mb-1.5">
                  {t('checkout.phone')}
                </label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={updateField('phone')}
                  placeholder={t('checkout.phonePlaceholder')}
                  className={inputClass(errors.phone)}
                />
                {errors.phone && (
                  <p className="text-red-400 text-xs mt-1 font-body">{errors.phone}</p>
                )}
              </div>

              {form.serviceArea === 'DELIVERY' && (
                <div>
                  <label className="block font-body text-sm text-text-muted mb-1.5">
                    {t('checkout.address')}
                  </label>
                  <input
                    type="text"
                    value={form.address}
                    onChange={updateField('address')}
                    placeholder={t('checkout.addressPlaceholder')}
                    className={inputClass(errors.address)}
                  />
                  {errors.address && (
                    <p className="text-red-400 text-xs mt-1 font-body">{errors.address}</p>
                  )}
                </div>
              )}

              <div>
                <label className="block font-body text-sm text-text-muted mb-1.5">
                  {t('checkout.notes')}
                </label>
                <textarea
                  value={form.notes}
                  onChange={updateField('notes')}
                  rows={2}
                  placeholder={t('checkout.notesPlaceholder')}
                  className={`${inputClass(false)} resize-y`}
                />
              </div>

              <div>
                <span className="block font-body text-sm text-text-muted mb-1.5">
                  {t('checkout.paymentMethod')}
                </span>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, payment: 'CASH' }))}
                    className={`flex items-center justify-center gap-2 px-4 py-3 rounded-lg border font-body text-sm font-semibold transition-all duration-200 ${
                      form.payment === 'CASH'
                        ? 'bg-brand-primary border-brand-primary text-text-light'
                        : 'border-white/10 text-text-muted hover:border-brand-primary/50'
                    }`}
                  >
                    <DollarSign size={16} />
                    {t('checkout.cash')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, payment: 'TRANSFER' }))}
                    className={`flex items-center justify-center gap-2 px-4 py-3 rounded-lg border font-body text-sm font-semibold transition-all duration-200 ${
                      form.payment === 'TRANSFER'
                        ? 'bg-brand-primary border-brand-primary text-text-light'
                        : 'border-white/10 text-text-muted hover:border-brand-primary/50'
                    }`}
                  >
                    <Landmark size={16} />
                    {t('checkout.transfer')}
                  </button>
                </div>
              </div>

              <div className="border-t border-white/10 pt-4 space-y-2">
                <div className="flex justify-between font-body text-sm text-text-muted">
                  <span>
                    {t('cart.subtotal')} ({items.length} {t('cart.items')})
                  </span>
                  <span>{formatCop(subtotal)}</span>
                </div>
                <div className="flex justify-between font-heading text-xl">
                  <span className="text-text-light">{t('cart.total')}</span>
                  <span className="text-brand-primary">{formatCop(subtotal)}</span>
                </div>
              </div>

              {submitError && (
                <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 font-body text-sm text-red-300">
                  {submitError}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-brand-primary hover:bg-brand-hover disabled:opacity-60 text-text-light font-body font-semibold py-3 rounded-lg transition-colors flex items-center justify-center gap-2"
              >
                <Pizza size={18} />
                {submitting ? t('checkout.submitting') : t('checkout.submit')}
              </button>
            </form>
          </>
        ) : (
          <div className="p-8 flex flex-col items-center text-center gap-4">
            <div className="w-20 h-20 rounded-full bg-green-500/20 flex items-center justify-center">
              <CheckCircle size={48} className="text-green-400" />
            </div>

            <h2 className="font-heading text-3xl text-text-light">{t('checkout.orderPlaced')}</h2>

            <div>
              <p className="font-body text-xs uppercase tracking-wider text-text-muted">
                {t('checkout.trackingCode')}
              </p>
              <p className="font-mono text-2xl text-brand-primary font-semibold tracking-widest mt-1">
                {placedOrder?.tracking_code}
              </p>
            </div>

            <p className="font-body text-sm text-text-muted">
              {t('checkout.orderNumber')} · {formatCop(placedOrder?.total_amount)}
            </p>
            <p className="font-body text-sm text-text-muted max-w-xs">
              {t('checkout.estimatedTime')}
            </p>

            <a
              href={`#/track/${placedOrder?.tracking_code}`}
              onClick={() => {
                dispatch({ type: 'CLEAR_CART' })
                dispatch({ type: 'CLOSE_CART' })
                dispatch({ type: 'CLOSE_CHECKOUT' })
              }}
              className="mt-2 w-full bg-brand-primary hover:bg-brand-hover text-text-light font-body font-semibold px-8 py-3 rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              {t('checkout.viewTracking')} <ArrowRight size={16} />
            </a>

            <button
              onClick={handleClose}
              className="font-body text-sm text-text-muted hover:text-text-light transition-colors"
            >
              {t('checkout.close')}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
