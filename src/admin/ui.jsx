import { useEffect } from 'react'
import { AlertCircle, Loader2, X } from 'lucide-react'

const VARIANTS = {
  primary: 'bg-brand-primary hover:bg-brand-hover text-text-light border border-transparent',
  secondary: 'bg-white/5 hover:bg-white/10 text-text-light border border-white/10',
  danger: 'bg-red-500/15 hover:bg-red-500/25 text-red-300 border border-red-500/30',
  success: 'bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30',
  ghost: 'bg-transparent hover:bg-white/5 text-text-muted hover:text-text-light border border-transparent',
}

const SIZES = {
  sm: 'px-2.5 py-1.5 text-xs',
  md: 'px-4 py-2 text-sm',
}

export function Button({
  children,
  type = 'button',
  variant = 'primary',
  size = 'md',
  className = '',
  disabled = false,
  onClick,
  ...rest
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex items-center justify-center gap-2 rounded-lg font-body font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${VARIANTS[variant] || VARIANTS.primary} ${SIZES[size] || SIZES.md} ${className}`}
      {...rest}
    >
      {children}
    </button>
  )
}

export function Badge({ children, className = '' }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${className}`}
    >
      {children}
    </span>
  )
}

export function Card({ children, className = '' }) {
  return (
    <div className={`bg-white/[0.03] border border-white/10 rounded-2xl ${className}`}>{children}</div>
  )
}

export function SectionTitle({ children, hint }) {
  return (
    <div className="mb-3">
      <h3 className="font-heading text-lg tracking-wide text-text-light">{children}</h3>
      {hint && <p className="font-body text-xs text-text-muted mt-0.5">{hint}</p>}
    </div>
  )
}

export function Field({ label, hint, error, children }) {
  return (
    <label className="block">
      {label && (
        <span className="block font-body text-xs uppercase tracking-wider text-text-muted mb-1.5">
          {label}
        </span>
      )}
      {children}
      {hint && !error && <span className="block font-body text-xs text-text-muted mt-1">{hint}</span>}
      {error && <span className="block font-body text-xs text-red-400 mt-1">{error}</span>}
    </label>
  )
}

const CONTROL_CLASS =
  'w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 font-body text-base sm:text-sm text-text-light placeholder-text-muted/50 focus:outline-none focus:border-brand-primary transition-colors'

export function Input({ label, hint, error, className = '', ...props }) {
  return (
    <Field label={label} hint={hint} error={error}>
      <input className={`${CONTROL_CLASS} ${className}`} {...props} />
    </Field>
  )
}

export function Select({ label, hint, error, children, className = '', ...props }) {
  return (
    <Field label={label} hint={hint} error={error}>
      <select className={`${CONTROL_CLASS} ${className}`} {...props}>
        {children}
      </select>
    </Field>
  )
}

export function Textarea({ label, hint, error, className = '', ...props }) {
  return (
    <Field label={label} hint={hint} error={error}>
      <textarea className={`${CONTROL_CLASS} resize-y min-h-[80px] ${className}`} {...props} />
    </Field>
  )
}

export function ErrorBanner({ message }) {
  if (!message) return null
  return (
    <div className="flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
      <AlertCircle size={16} className="mt-0.5 shrink-0" />
      <span>{message}</span>
    </div>
  )
}

export function Spinner({ label = 'Cargando…' }) {
  return (
    <div className="flex items-center justify-center gap-2 py-10 text-text-muted font-body text-sm">
      <Loader2 size={18} className="animate-spin" />
      <span>{label}</span>
    </div>
  )
}

export function StatCard({ label, value, hint }) {
  return (
    <Card className="p-4">
      <p className="font-body text-[11px] uppercase tracking-wider text-text-muted">{label}</p>
      <p className="font-heading text-2xl text-text-light mt-1">{value}</p>
      {hint && <p className="font-body text-xs text-text-muted mt-1">{hint}</p>}
    </Card>
  )
}

export function EmptyState({ title, description, children }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-4">
      <p className="font-heading text-xl text-text-light">{title}</p>
      {description && <p className="font-body text-sm text-text-muted mt-1 max-w-md">{description}</p>}
      {children && <div className="mt-4">{children}</div>}
    </div>
  )
}

export function Modal({ title, subtitle, onClose, children, footer, maxWidth = 'max-w-2xl' }) {
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-start sm:items-center justify-center p-4 overflow-y-auto"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        className={`w-full ${maxWidth} bg-surface-charcoal border border-white/10 rounded-2xl shadow-2xl my-6 max-h-[92vh] flex flex-col`}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-white/10">
          <div className="min-w-0">
            <h2 className="font-heading text-2xl tracking-wide text-text-light truncate">{title}</h2>
            {subtitle && <div className="mt-1">{subtitle}</div>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-text-muted hover:text-text-light transition-colors shrink-0"
            aria-label="Cerrar"
          >
            <X size={20} />
          </button>
        </div>
        <div className="p-6 overflow-y-auto">{children}</div>
        {footer && (
          <div className="px-6 py-4 border-t border-white/10 flex justify-end gap-2">{footer}</div>
        )}
      </div>
    </div>
  )
}
