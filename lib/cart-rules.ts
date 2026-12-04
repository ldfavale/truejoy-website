// Reglas puras del carrito: sin React ni localStorage, para poder testearlas.
// El stock no limita la cantidad: la disponibilidad se resuelve a mano por WhatsApp.
import type { Product } from "./types.ts"

export interface CartLine {
  product: Product
  quantity: number
}

/** Agrega el producto con cantidad 1, o suma 1 si ya estaba. */
export function addLine(lines: CartLine[], product: Product): CartLine[] {
  const existing = lines.some((line) => line.product.id === product.id)
  if (!existing) return [...lines, { product, quantity: 1 }]
  return lines.map((line) =>
    line.product.id === product.id ? { ...line, quantity: line.quantity + 1 } : line
  )
}

/** Fija la cantidad de una línea; con 0 o menos la elimina. */
export function setLineQuantity(lines: CartLine[], productId: string, quantity: number): CartLine[] {
  if (quantity <= 0) return lines.filter((line) => line.product.id !== productId)
  return lines.map((line) => (line.product.id === productId ? { ...line, quantity } : line))
}
