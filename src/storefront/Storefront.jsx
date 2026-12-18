import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { CartProvider, useCartDispatch } from '../context/CartContext'
import { getDefaultMenu, getPublicMenu } from './api'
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
  const { t, i18n } = useTranslation()
  const dispatch = useCartDispatch()
  const [menu, setMenu] = useState({ tenant: null, items: [] })
  const [loading, setLoading] = useState(true)
  const [errorCode, setErrorCode] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  const language = i18n.language?.split('-')[0] || 'es'

  useEffect(() => {
    let cancelled = false
    const requestMenu = slug ? getPublicMenu(slug, language) : getDefaultMenu(language)
    requestMenu
      .then((data) => {
        if (cancelled) return
        setMenu(data)
        setErrorCode('')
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
        setErrorCode(err.status === 404 ? 'NOT_FOUND' : 'LOAD_ERROR')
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
    setErrorCode('')
    setReloadKey((key) => key + 1)
  }

  const errorMessage =
    errorCode === 'NOT_FOUND'
      ? t('menu.notFound')
      : errorCode === 'LOAD_ERROR'
        ? t('menu.loadError')
        : ''

  const activeSlug = menu.tenant?.slug || slug

  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <MenuSection items={menu.items} loading={loading} error={errorMessage} onRetry={retry} />
        <ExperienceSection />
        <LocationsSection />
      </main>
      <CartDrawer />
      <CheckoutModal slug={activeSlug} />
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
