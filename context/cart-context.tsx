"use client"

/**
 * Fase 2 — Context API del Carrito de Compras
 *
 * Conceptos clave:
 * - Context API: estado global accesible desde cualquier componente sin prop-drilling
 * - localStorage: persistencia entre recargas del navegador
 * - Problema de hidratación: el servidor no tiene localStorage. En vez de leerlo en un
 *   efecto (setState dentro de useEffect), el carrito vive en un store externo
 *   (lib/cart-store.ts) y se lee con useSyncExternalStore: servidor e hidratación ven
 *   un carrito vacío (getServerSnapshot) y el cliente pasa al valor guardado sin desajuste.
 */

import {
  createContext,
  useContext,
  useState,
  useMemo,
  useCallback,
  useSyncExternalStore,
  ReactNode,
} from "react"
import { Product } from "@/lib/types"
import { addLine, setLineQuantity } from "@/lib/cart-rules"
import { getServerSnapshot, getSnapshot, subscribe, writeCart } from "@/lib/cart-store"

// ─── Tipos ────────────────────────────────────────────────────────────────────

export interface CartItem {
  product: Product
  quantity: number
}

interface CartContextValue {
  // Estado
  items: CartItem[]
  isOpen: boolean

  // Acciones del carrito
  addItem: (product: Product) => void
  removeItem: (productId: string) => void
  updateQuantity: (productId: string, quantity: number) => void
  clearCart: () => void

  // Control del drawer
  openCart: () => void
  closeCart: () => void

  // Valores derivados
  itemCount: number
  total: number
}

// ─── Context ──────────────────────────────────────────────────────────────────

const CartContext = createContext<CartContextValue | null>(null)

// ─── Provider ─────────────────────────────────────────────────────────────────

export function CartProvider({ children }: { children: ReactNode }) {
  const items = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
  const [isOpen, setIsOpen] = useState(false)

  // ─── Acciones ────────────────────────────────────────────────────────────────

  const addItem = useCallback((product: Product) => {
    writeCart(addLine(getSnapshot(), product))
    // Abrir el drawer automáticamente al agregar
    setIsOpen(true)
  }, [])

  const removeItem = useCallback((productId: string) => {
    writeCart(getSnapshot().filter((item) => item.product.id !== productId))
  }, [])

  const updateQuantity = useCallback((productId: string, quantity: number) => {
    writeCart(setLineQuantity(getSnapshot(), productId, quantity))
  }, [])

  const clearCart = useCallback(() => {
    writeCart([])
  }, [])

  const openCart = useCallback(() => setIsOpen(true), [])
  const closeCart = useCallback(() => setIsOpen(false), [])

  // ─── Valores derivados (memoizados para evitar re-renders innecesarios) ───────

  const itemCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  )

  const total = useMemo(
    () => items.reduce((sum, item) => sum + item.product.price * item.quantity, 0),
    [items]
  )

  // ─── Value del context ────────────────────────────────────────────────────────

  const value: CartContextValue = {
    items,
    isOpen,
    addItem,
    removeItem,
    updateQuantity,
    clearCart,
    openCart,
    closeCart,
    itemCount,
    total,
  }

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

// ─── Hook de acceso ───────────────────────────────────────────────────────────

/**
 * Hook para consumir el carrito desde cualquier Client Component.
 * Lanza un error si se usa fuera del CartProvider (útil para detectar
 * problemas en desarrollo).
 */
export function useCart(): CartContextValue {
  const ctx = useContext(CartContext)
  if (!ctx) {
    throw new Error("useCart debe usarse dentro de un <CartProvider>")
  }
  return ctx
}
