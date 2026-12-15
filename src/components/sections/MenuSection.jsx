import { useState, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import ProductCard from '../ui/ProductCard'

const CATEGORIES = ['PIZZAS', 'SIDES', 'DRINKS', 'DESSERTS']

export default function MenuSection({ items = [], loading = false, error = '', onRetry }) {
  const { t } = useTranslation()
  const [activeTab, setActiveTab] = useState('PIZZAS')

  const filteredProducts = useMemo(() => {
    return items.filter((item) => item.category === activeTab)
  }, [items, activeTab])

  return (
    <section id="menu" className="bg-surface-charcoal py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="font-heading text-4xl sm:text-5xl text-center text-text-light mb-12">
          {t('menu.title')}
        </h2>

        <div className="flex flex-wrap justify-center gap-2 mb-12">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveTab(cat)}
              className={`font-body text-sm uppercase tracking-wider font-semibold px-5 py-2.5 rounded-full transition-all duration-200 ${
                activeTab === cat
                  ? 'bg-brand-primary text-text-light'
                  : 'bg-white/5 text-text-light/70 hover:bg-white/10'
              }`}
            >
              {t(`menu.categories.${cat.toLowerCase()}`, cat)}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="text-center py-12 text-text-light/50 font-body">
            {t('menu.loading', 'Cargando menú…')}
          </div>
        ) : error ? (
          <div className="text-center py-12 space-y-3">
            <p className="font-body text-red-400">{error}</p>
            <button
              type="button"
              onClick={onRetry}
              className="font-body text-sm font-semibold bg-brand-primary hover:bg-brand-hover text-text-light px-5 py-2 rounded-lg transition-colors"
            >
              {t('menu.retry', 'Reintentar')}
            </button>
          </div>
        ) : filteredProducts.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="text-center py-12 text-text-light/50">
            <p>{t('menu.emptyCategory', 'No hay productos disponibles en esta categoría.')}</p>
          </div>
        )}
      </div>
    </section>
  )
}
