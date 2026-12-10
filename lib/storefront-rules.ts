// Reglas puras de la tienda: sin dependencias de Next ni de Supabase, para poder testearlas.

/** La portada muestra solo destacados; no se completa con el resto. */
export const HOME_PRODUCTS_QUERY = { limit: 4, sort: "featured-newest", featured: true } as const

/** Misma regla para el reintento desde el cliente. */
export function homeProductsApiPath(): string {
  const { limit, sort, featured } = HOME_PRODUCTS_QUERY
  return `/api/products?${new URLSearchParams({ limit: String(limit), sort, featured: String(featured) })}`
}

/** Tutoriales: todos los destacados, para priorizar antes de recortar. */
export const TUTORIAL_PRODUCTS_QUERY = { limit: 48, sort: "featured-newest", featured: true } as const

const TUTORIALS_SHOWN = 4

/** Primero los juegos con video tutorial; dentro de cada grupo se respeta el orden recibido. */
export function pickTutorialProducts<T extends { tutorial_url: string | null }>(products: T[]): T[] {
  return [...products]
    .sort((a, b) => Number(Boolean(b.tutorial_url)) - Number(Boolean(a.tutorial_url)))
    .slice(0, TUTORIALS_SHOWN)
}

const isSectionLink = (href: string) => href.startsWith("/#")

/** Solo los links a una página se marcan activos; las secciones del inicio no. */
export function isNavLinkActive(href: string, pathname: string): boolean {
  return !isSectionLink(href) && pathname === href
}

/** En el inicio, los links a secciones hacen scroll sin navegar. */
export function scrollsInPage(href: string, pathname: string): boolean {
  return pathname === "/" && isSectionLink(href)
}

/** El botón "Volver arriba" aparece al bajar más de una pantalla. */
export function shouldShowScrollTop(scrollY: number, viewportHeight: number): boolean {
  return scrollY > viewportHeight
}

/** Con "reducir movimiento" activo el scroll salta sin animación. */
export function scrollTopBehavior(prefersReducedMotion: boolean): ScrollBehavior {
  return prefersReducedMotion ? "instant" : "smooth"
}
