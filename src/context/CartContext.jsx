import { createContext, useContext, useReducer } from 'react'

/** Holds the full cart state (items, UI flags, computed totals). */
const CartContext = createContext(null)
/** Exposes the dispatch function for state mutations. */
const CartDispatchContext = createContext(null)

/** Resolves the unit price for a cart line (size variant price or base item price). */
function getItemPrice(line) {
  const raw = line.size ? line.size.price : line.product.price
  const price = Number(raw)
  return Number.isFinite(price) ? price : 0
}

/** Reducer handling all cart mutations: items, checkout flow, and toast state. */
function cartReducer(state, action) {
  switch (action.type) {
    case 'ADD_ITEM': {
      const { product, size } = action.payload
      const sizeId = size?.id ?? ''
      const key = `${product.id}-${sizeId}`
      const existing = state.items.find((i) => `${i.product.id}-${i.size?.id ?? ''}` === key)
      if (existing) {
        return {
          ...state,
          items: state.items.map((i) =>
            i === existing ? { ...i, quantity: i.quantity + 1 } : i
          ),
          lastAdded: { product, size: size ?? null },
        }
      }
      return {
        ...state,
        items: [...state.items, { product, size: size ?? null, quantity: 1 }],
        lastAdded: { product, size: size ?? null },
      }
    }

    case 'REMOVE_ITEM': {
      const index = action.payload
      return {
        ...state,
        items: state.items.filter((_, i) => i !== index),
      }
    }

    case 'UPDATE_QUANTITY': {
      const { index, quantity } = action.payload
      if (quantity < 1) return state
      const items = [...state.items]
      items[index] = { ...items[index], quantity }
      return { ...state, items }
    }

    case 'SYNC_MENU': {
      const menuItems = action.payload || []
      const byId = new Map(menuItems.map((item) => [item.id, item]))
      const syncLine = (product, size) => {
        const updated = byId.get(product.id)
        if (!updated) return { product, size }
        const updatedSize = size
          ? (updated.sizes || []).find((candidate) => candidate.id === size.id) ?? size
          : null
        return { product: updated, size: updatedSize }
      }
      return {
        ...state,
        items: state.items.map((line) => {
          const synced = syncLine(line.product, line.size)
          return { ...line, product: synced.product, size: synced.size }
        }),
        lastAdded: state.lastAdded
          ? { ...state.lastAdded, ...syncLine(state.lastAdded.product, state.lastAdded.size) }
          : null,
      }
    }

    case 'CLEAR_CART':
      return { ...state, items: [], isCheckoutOpen: false, lastAdded: null }

    case 'TOGGLE_CART':
      return { ...state, isOpen: !state.isOpen }

    case 'OPEN_CART':
      return { ...state, isOpen: true }

    case 'CLOSE_CART':
      return { ...state, isOpen: false }

    case 'OPEN_CHECKOUT':
      return { ...state, isCheckoutOpen: true }

    case 'CLOSE_CHECKOUT':
      return { ...state, isCheckoutOpen: false }

    case 'CLEAR_LAST_ADDED':
      return { ...state, lastAdded: null }

    default:
      return state
  }
}

const initialState = { items: [], isOpen: false, isCheckoutOpen: false, lastAdded: null }

/** Provides cart state and dispatch to the component tree. */
export function CartProvider({ children }) {
  const [state, dispatch] = useReducer(cartReducer, initialState)

  /** Aggregates the monetary subtotal across all items. */
  const subtotal = state.items.reduce(
    (acc, item) => acc + getItemPrice(item) * item.quantity,
    0
  )

  /** Aggregates the total unit count across all items. */
  const totalItems = state.items.reduce(
    (acc, item) => acc + item.quantity,
    0
  )

  const value = { ...state, subtotal, totalItems }

  return (
    <CartContext.Provider value={value}>
      <CartDispatchContext.Provider value={dispatch}>
        {children}
      </CartDispatchContext.Provider>
    </CartContext.Provider>
  )
}

/** Returns the current cart state. Must be used within CartProvider. */
export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used within CartProvider')
  return ctx
}

/** Returns the cart dispatch function. Must be used within CartProvider. */
export function useCartDispatch() {
  const ctx = useContext(CartDispatchContext)
  if (!ctx) throw new Error('useCartDispatch must be used within CartProvider')
  return ctx
}
