import { useState } from 'react'
import { LogIn, Pizza, UserPlus } from 'lucide-react'
import { api, clearToken, setToken } from './api'
import { Button, ErrorBanner, Input } from './ui'

export default function AdminLogin({ onAuthenticated }) {
  const [mode, setMode] = useState('login')
  const [form, setForm] = useState({ business_name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const update = (field) => (event) => setForm((prev) => ({ ...prev, [field]: event.target.value }))

  const switchMode = (nextMode) => {
    setMode(nextMode)
    setError('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    if (mode === 'register' && form.business_name.trim().length < 2) {
      setError('Ingresa el nombre del negocio')
      return
    }
    if (!form.email.trim() || !form.password) {
      setError('Ingresa email y contraseña')
      return
    }
    setLoading(true)
    try {
      if (mode === 'register') {
        await api.register({
          business_name: form.business_name.trim(),
          email: form.email.trim(),
          password: form.password,
        })
      }
      const token = await api.login(form.email.trim(), form.password)
      setToken(token.access_token)
      const me = await api.me()
      onAuthenticated(me)
    } catch (err) {
      clearToken()
      setError(err.message || 'No se pudo iniciar sesión')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-surface-charcoal text-text-light flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-brand-primary/15 border border-brand-primary/30 mb-3">
            <Pizza size={28} className="text-brand-primary" />
          </div>
          <h1 className="font-heading text-4xl tracking-wide">Panel de staff</h1>
          <p className="font-body text-sm text-text-muted mt-1">
            Slice Pizzeria · administración del restaurante
          </p>
        </div>

        <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-6 shadow-2xl">
          <div className="grid grid-cols-2 gap-2 p-1 bg-white/5 rounded-lg mb-5">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`rounded-md px-3 py-2 font-body text-sm font-semibold transition-colors ${
                mode === 'login'
                  ? 'bg-brand-primary text-text-light'
                  : 'text-text-muted hover:text-text-light'
              }`}
            >
              Iniciar sesión
            </button>
            <button
              type="button"
              onClick={() => switchMode('register')}
              className={`rounded-md px-3 py-2 font-body text-sm font-semibold transition-colors ${
                mode === 'register'
                  ? 'bg-brand-primary text-text-light'
                  : 'text-text-muted hover:text-text-light'
              }`}
            >
              Crear cuenta
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {mode === 'register' && (
              <Input
                label="Nombre del negocio"
                value={form.business_name}
                onChange={update('business_name')}
                placeholder="Slice Pizzeria"
                autoComplete="organization"
              />
            )}
            <Input
              label="Email"
              type="email"
              value={form.email}
              onChange={update('email')}
              placeholder="staff@slice.com"
              autoComplete="email"
            />
            <Input
              label="Contraseña"
              type="password"
              value={form.password}
              onChange={update('password')}
              placeholder="Mínimo 8 caracteres"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            />

            <ErrorBanner message={error} />

            <Button type="submit" disabled={loading} className="w-full py-2.5">
              {loading ? (
                'Procesando…'
              ) : mode === 'login' ? (
                <>
                  <LogIn size={16} /> Entrar
                </>
              ) : (
                <>
                  <UserPlus size={16} /> Crear cuenta y entrar
                </>
              )}
            </Button>
          </form>
        </div>

        <div className="text-center mt-5">
          <a
            href="#"
            className="font-body text-xs text-text-muted hover:text-brand-primary transition-colors"
          >
            ← Volver al menú público
          </a>
        </div>
      </div>
    </div>
  )
}
