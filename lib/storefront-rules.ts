// Reglas puras de la tienda: sin dependencias de Next ni de Supabase, para poder testearlas.

/** La portada muestra solo destacados; no se completa con el resto. */
export const HOME_PRODUCTS_QUERY = { limit: 4, sort: "featured-newest", featured: true } as const

/** Misma regla para el reintento desde el cliente. */
export function homeProductsApiPath(): string {
  const { limit, sort, featured } = HOME_PRODUCTS_QUERY
  return `/api/products?${new URLSearchParams({ limit: String(limit), sort, featured: String(featured) })}`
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
