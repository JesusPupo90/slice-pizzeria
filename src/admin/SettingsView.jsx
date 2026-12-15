import { useState } from 'react'
import { Check, Copy, ExternalLink, Save } from 'lucide-react'
import { api } from './api'
import { LANGUAGE_OPTIONS } from './constants'
import { Button, Card, ErrorBanner, Input, SectionTitle, Select } from './ui'

export default function SettingsView({ account, onAccountUpdated }) {
  const [form, setForm] = useState({
    business_name: account.business_name || '',
    email: account.email || '',
    slug: account.slug || '',
    default_language: account.default_language || 'es',
    fallback_language: account.fallback_language || 'es',
  })
  const [error, setError] = useState('')
  const [saved, setSaved] = useState('')
  const [saving, setSaving] = useState(false)
  const [copied, setCopied] = useState(false)

  const update = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }))
    setSaved('')
  }

  const publicHash = `#/r/${form.slug || account.slug}`

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setSaved('')
    if (!form.business_name.trim() || !form.email.trim() || !form.slug.trim()) {
      setError('Completa nombre del negocio, email y slug')
      return
    }
    setSaving(true)
    try {
      const updated = await api.updateMe({
        business_name: form.business_name.trim(),
        email: form.email.trim(),
        slug: form.slug.trim().toLowerCase(),
        default_language: form.default_language,
        fallback_language: form.fallback_language,
      })
      onAccountUpdated(updated)
      setForm({
        business_name: updated.business_name,
        email: updated.email,
        slug: updated.slug,
        default_language: updated.default_language,
        fallback_language: updated.fallback_language,
      })
      setSaved('Ajustes guardados')
    } catch (err) {
      setError(err.message || 'No se pudieron guardar los ajustes')
    } finally {
      setSaving(false)
    }
  }

  const copyLink = async () => {
    try {
      const url = `${window.location.origin}${window.location.pathname}${publicHash}`
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setError('No se pudo copiar el enlace')
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-heading text-4xl tracking-wide">Ajustes</h1>
        <p className="font-body text-sm text-text-muted mt-1">
          Identidad pública del restaurante y configuración de idioma del contenido
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <ErrorBanner message={error} />

        <Card className="p-5 space-y-4">
          <SectionTitle hint="Define la URL pública del menú para este tenant">
            Identidad pública
          </SectionTitle>
          <div className="grid sm:grid-cols-2 gap-4">
            <Input
              label="Slug público"
              value={form.slug}
              onChange={update('slug')}
              placeholder="slice-pizzeria"
              hint="Solo minúsculas, números y guiones"
            />
            <div className="flex items-end gap-2">
              <Button variant="secondary" onClick={copyLink} className="flex-1">
                {copied ? (
                  <>
                    <Check size={15} /> Copiado
                  </>
                ) : (
                  <>
                    <Copy size={15} /> Copiar enlace
                  </>
                )}
              </Button>
              <a
                href={publicHash}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-primary hover:bg-brand-hover text-text-light font-body font-semibold px-4 py-2 text-sm transition-colors"
              >
                <ExternalLink size={15} /> Abrir
              </a>
            </div>
          </div>
          <p className="font-body text-xs text-text-muted">
            Vista previa: <span className="font-mono text-text-light">{publicHash}</span>
          </p>
        </Card>

        <Card className="p-5 space-y-4">
          <SectionTitle hint="Se heredan al resolver textos del menú y del tracker">
            Idioma del contenido
          </SectionTitle>
          <div className="grid sm:grid-cols-2 gap-4">
            <Select
              label="Idioma principal (default)"
              value={form.default_language}
              onChange={update('default_language')}
            >
              {LANGUAGE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value} className="bg-surface-charcoal">
                  {option.label}
                </option>
              ))}
            </Select>
            <Select
              label="Idioma de respaldo (fallback)"
              value={form.fallback_language}
              onChange={update('fallback_language')}
            >
              {LANGUAGE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value} className="bg-surface-charcoal">
                  {option.label}
                </option>
              ))}
            </Select>
          </div>
          <p className="font-body text-xs text-text-muted">
            Orden de resolución: idioma pedido → idioma de respaldo de la cuenta → idioma
            principal → cualquier traducción disponible. Si un texto no está en el idioma pedido,
            se muestra el que sí exista.
          </p>
        </Card>

        <Card className="p-5 space-y-4">
          <SectionTitle>Datos de la cuenta</SectionTitle>
          <div className="grid sm:grid-cols-2 gap-4">
            <Input
              label="Nombre del negocio"
              value={form.business_name}
              onChange={update('business_name')}
            />
            <Input label="Email" type="email" value={form.email} onChange={update('email')} />
          </div>
        </Card>

        <div className="flex items-center gap-3">
          <Button type="submit" disabled={saving}>
            <Save size={15} /> {saving ? 'Guardando…' : 'Guardar ajustes'}
          </Button>
          {saved && (
            <span className="font-body text-xs text-emerald-300 flex items-center gap-1">
              <Check size={14} /> {saved}
            </span>
          )}
        </div>
      </form>
    </div>
  )
}
