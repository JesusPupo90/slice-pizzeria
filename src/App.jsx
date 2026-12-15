import { useSyncExternalStore } from 'react'
import { CartProvider } from './context/CartContext'
import Navbar from './components/layout/Navbar'
import CartDrawer from './components/cart/CartDrawer'
import CheckoutModal from './components/cart/CheckoutModal'
import Toast from './components/ui/Toast'
import Hero from './components/sections/Hero'
import MenuSection from './components/sections/MenuSection'
import ExperienceSection from './components/sections/ExperienceSection'
import LocationsSection from './components/sections/LocationsSection'
import Footer from './components/layout/Footer'
import AdminApp from './admin/AdminApp'

function subscribeHash(callback) {
  window.addEventListener('hashchange', callback)
  return () => window.removeEventListener('hashchange', callback)
}

function getHashSnapshot() {
  return window.location.hash
}

function App() {
  const hash = useSyncExternalStore(subscribeHash, getHashSnapshot)

  if (hash.startsWith('#/admin')) {
    return <AdminApp />
  }

  return (
    <CartProvider>
      <Navbar />
      <main>
        <Hero />
        <MenuSection />
        <ExperienceSection />
        <LocationsSection />
      </main>
      <CartDrawer />
      <CheckoutModal />
      <Footer />
      <Toast />
    </CartProvider>
  )
}

export default App
