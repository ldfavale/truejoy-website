// Store externo del carrito sobre localStorage, para useSyncExternalStore.
// Así no hace falta un efecto que lea el storage después de hidratar: el servidor
// y la hidratación usan getServerSnapshot (vacío) y el cliente pasa al valor guardado.
import { parseStoredCart, type CartLine } from "./cart-rules.ts"

export const CART_STORAGE_KEY = "truejoy-cart"

const EMPTY: CartLine[] = []

// getSnapshot debe devolver la misma referencia mientras nada cambie: se cachea por texto crudo
let cache: { raw: string | null; lines: CartLine[] } = { raw: null, lines: EMPTY }
// Si el storage no se puede escribir (modo privado, cuota), el carrito sigue en memoria
let storageFailed = false
const listeners = new Set<() => void>()

function readRaw(): string | null {
  if (storageFailed) return cache.raw
  try {
    return localStorage.getItem(CART_STORAGE_KEY)
  } catch {
    return cache.raw
  }
}

export function getSnapshot(): CartLine[] {
  const raw = readRaw()
  if (raw !== cache.raw) cache = { raw, lines: parseStoredCart(raw) }
  return cache.lines
}

export function getServerSnapshot(): CartLine[] {
  return EMPTY
}

export function subscribe(onChange: () => void): () => void {
  listeners.add(onChange)
  // El evento "storage" solo llega desde otras pestañas: las escrituras propias notifican en writeCart
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === CART_STORAGE_KEY) onChange()
  }
  window.addEventListener("storage", onStorage)
  return () => {
    listeners.delete(onChange)
    window.removeEventListener("storage", onStorage)
  }
}

export function writeCart(lines: CartLine[]): void {
  const raw = JSON.stringify(lines)
  cache = { raw, lines }
  try {
    localStorage.setItem(CART_STORAGE_KEY, raw)
    storageFailed = false
  } catch {
    storageFailed = true
  }
  listeners.forEach((listener) => listener())
}
