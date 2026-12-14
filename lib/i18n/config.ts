// Configuración de idioma compartida por el servidor, el cliente y los tests. Sin dependencias de next-intl.
export const LOCALE = "es-UY"

export const formats = {
  number: {
    // Pesos uruguayos enteros: "$ 1.200"
    price: {
      style: "currency",
      currency: "UYU",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    },
  },
  dateTime: {
    monthYear: { year: "numeric", month: "long" },
    shortDate: { year: "numeric", month: "2-digit", day: "2-digit" },
    longDateTime: { dateStyle: "long", timeStyle: "short" },
  },
} as const

// Algunos motores ICU muestran "UYU" o "$UY" en lugar de "$": se normaliza al símbolo de siempre
export function normalizePriceSymbol(formatted: string): string {
  return formatted.replace(/^UYU\s*/, "$ ").replace(/^\$UY\s*/, "$ ")
}

type PriceFormatter = { number: (value: number, format: "price") => string }

export function formatPrice(format: PriceFormatter, price: number): string {
  return normalizePriceSymbol(format.number(price, "price"))
}
