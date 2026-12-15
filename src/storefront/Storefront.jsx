import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { CartProvider, useCartDispatch } from '../context/CartContext'
import { getPublicMenu } from './api'
import Navbar from '../components/layout/Navbar'
import CartDrawer from '../components/cart/CartDrawer'
import CheckoutModal from '../components/cart/CheckoutModal'
import Toast from '../components/ui/Toast'
import Hero from '../components/sections/Hero'
import MenuSection from '../components/sections/MenuSection'
import ExperienceSection from '../components/sections/ExperienceSection'
import LocationsSection from '../components/sections/LocationsSection'
import Footer from '../components/layout/Footer'

function StorefrontContent({ slug }) {
  const { i18n } = useTranslation()
  const dispatch = useCartDispatch()
  const [menu, setMenu] = useState({ tenant: null, items: [] })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  const language = i18n.language?.split('-')[0] || 'es'

  useEffect(() => {
    let cancelled = false
    getPublicMenu(slug, language)
      .then((data) => {
        if (cancelled) return
        setMenu(data)
        setError('')
        setLoading(false)
        dispatch({ type: 'SYNC_MENU', payload: data.items })

        const stored = window.localStorage.getItem('slice_lang')
        const tenantDefault = data.tenant?.default_language
        if (!stored && tenantDefault && tenantDefault !== language) {
          i18n.changeLanguage(tenantDefault)
        }
      })
      .catch((err) => {
        if (cancelled) return
        setError(err.message || 'No se pudo cargar el menú')
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [slug, language, reloadKey, dispatch, i18n])

  // En rutas de tenant (#/r/{slug}) los enlaces de sección deben hacer scroll sin
  // cambiar el hash, para no perder el slug del restaurante.
  useEffect(() => {
    if (!window.location.hash.startsWith('#/r/')) return
    const sectionHrefs = new Set(['#menu', '#experience', '#locations', '#'])
    const handleClick = (event) => {
      const anchor = event.target instanceof Element ? event.target.closest('a[href]') : null
      if (!anchor) return
      const href = anchor.getAttribute('href')
      if (!sectionHrefs.has(href)) return
      event.preventDefault()
      if (href === '#') {
        window.scrollTo({ top: 0, behavior: 'smooth' })
      } else {
        document.querySelector(href)?.scrollIntoView({ behavior: 'smooth' })
      }
    }
    document.addEventListener('click', handleClick)
    return () => document.removeEventListener('click', handleClick)
  }, [slug])

  const retry = () => {
    setLoading(true)
    setReloadKey((key) => key + 1)
  }

  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <MenuSection items={menu.items} loading={loading} error={error} onRetry={retry} />
        <ExperienceSection />
        <LocationsSection />
      </main>
      <CartDrawer />
      <CheckoutModal slug={slug} />
      <Footer />
      <Toast />
    </>
  )
}

export default function Storefront({ slug }) {
  return (
    <CartProvider>
      <StorefrontContent slug={slug} />
    </CartProvider>
  )
}
