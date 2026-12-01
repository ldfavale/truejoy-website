// Páginas a las que no tiene sentido volver después de iniciar sesión
const AUTH_PAGES = ["/login", "/register"]

// Origen ficticio: solo sirve para comprobar que el destino no cambia de origen
const PROBE_ORIGIN = "http://redirect.invalid"

// Devuelve un destino interno seguro para después del login (evita open redirects)
export function getSafeRedirect(next: string | null | undefined): string {
  if (!next || !next.startsWith("/")) return "/"
  // El parser de URLs descarta tabs y saltos de línea: "/\t/evil.com" termina en "//evil.com"
  if (/[\u0000- \u007F\\]/.test(next)) return "/"
  // "//host" los navegadores lo interpretan como URL externa
  if (next.startsWith("//")) return "/"

  let url: URL
  try {
    url = new URL(next, PROBE_ORIGIN)
  } catch {
    return "/"
  }
  if (url.origin !== PROBE_ORIGIN) return "/"

  const pathname = url.pathname
  if (AUTH_PAGES.some((page) => pathname === page || pathname.startsWith(`${page}/`))) {
    return "/"
  }

  // Se devuelve el valor original: normalizarlo podría convertir "/.//x" en "//x"
  return next
}
