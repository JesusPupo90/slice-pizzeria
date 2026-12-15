import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useCartDispatch } from '../../context/CartContext'
import { formatCop } from '../../utils/money'

export default function ProductCard({ product }) {
  const { t } = useTranslation()
  const dispatch = useCartDispatch()
  const sizes = product.sizes || []
  const hasSizes = sizes.length > 0
  const [selectedSizeId, setSelectedSizeId] = useState(hasSizes ? sizes[0].id : null)

  const selectedSize = hasSizes
    ? sizes.find((size) => size.id === selectedSizeId) || sizes[0]
    : null
  const currentPrice = selectedSize ? selectedSize.price : product.price

  const handleAdd = () => {
    dispatch({ type: 'ADD_ITEM', payload: { product, size: selectedSize } })
  }

  return (
    <div className="bg-white/5 rounded-2xl overflow-hidden transition-transform duration-300 hover:scale-[1.02] hover:shadow-xl">
      <div className="overflow-hidden h-48">
        {product.image_url ? (
          <img
            src={product.image_url}
            alt={product.name}
            className="w-full h-full object-cover object-center"
          />
        ) : (
          <div className="w-full h-full bg-brand-primary/15 flex items-center justify-center font-heading text-5xl text-brand-primary">
            {product.name?.slice(0, 1)}
          </div>
        )}
      </div>

      <div className="p-5 flex flex-col gap-3">
        <h3 className="font-heading text-2xl text-text-light">{product.name}</h3>
        {product.description && (
          <p className="font-body text-sm text-text-muted leading-relaxed">{product.description}</p>
        )}

        {hasSizes && (
          <div className="flex gap-2">
            {sizes.map((size) => (
              <button
                key={size.id}
                type="button"
                onClick={() => setSelectedSizeId(size.id)}
                className={`flex-1 text-xs font-body font-semibold uppercase tracking-wider py-2 rounded-lg border transition-all duration-200 ${
                  selectedSize?.id === size.id
                    ? 'bg-brand-primary border-brand-primary text-text-light'
                    : 'border-white/20 text-text-light/70 hover:border-brand-primary/50'
                }`}
              >
                {size.label}
              </button>
            ))}
          </div>
        )}

        <div className="flex items-center justify-between pt-2">
          <span className="font-heading text-xl text-brand-primary">
            {formatCop(currentPrice)}
          </span>

          <button
            type="button"
            onClick={handleAdd}
            className="font-body text-sm font-semibold bg-brand-primary hover:bg-brand-hover text-text-light px-4 py-2 rounded-lg transition-all duration-300 hover:shadow-xl"
          >
            {t('menu.addToCart')}
          </button>
        </div>
      </div>
    </div>
  )
}
