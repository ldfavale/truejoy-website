import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { createServerClient } from "@supabase/ssr"
import { getAdminRedirect, isUuid } from "@/lib/product-rules"

// Rutas que requieren autenticación
const PROTECTED_ROUTES = ["/perfil"]

export async function proxy(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY

  const pathname = request.nextUrl.pathname
  const isProtected = PROTECTED_ROUTES.some((route) =>
    pathname.startsWith(route)
  )

  const redirectToLogin = () => {
    const redirectUrl = new URL("/login", request.url)
    redirectUrl.searchParams.set("next", pathname)
    return redirectUrl
  }

  // Si no están configuradas las variables de entorno de Supabase
  if (!supabaseUrl || !supabaseKey) {
    if (getAdminRedirect(pathname, null)) {
      return NextResponse.redirect(redirectToLogin())
    }
    if (isProtected) {
      const redirectUrl = new URL("/login", request.url)
      redirectUrl.searchParams.set("next", pathname)
      return NextResponse.redirect(redirectUrl)
    }
    return supabaseResponse
  }

  // Copia las cookies de sesión refrescadas a la redirección
  const redirectWithCookies = (url: URL, status = 307) => {
    const response = NextResponse.redirect(url, status)
    supabaseResponse.cookies.getAll().forEach((cookie) => response.cookies.set(cookie))
    return response
  }

  // Si getUser falla, user queda en null y /admin se cierra igual
  let user: { app_metadata?: Record<string, unknown> } | null = null

  try {
    const supabase = createServerClient(supabaseUrl, supabaseKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          )
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    })

    // Refrescar la sesión para mantener las cookies actualizadas
    const { data } = await supabase.auth.getUser()
    user = data.user

    // Si la ruta es protegida y no hay usuario, redirigir al login
    if (isProtected && !user) {
      const redirectUrl = new URL("/login", request.url)
      redirectUrl.searchParams.set("next", pathname)
      return redirectWithCookies(redirectUrl)
    }

    // Links viejos /productos/<uuid>: 301 al slug (permanentRedirect emite 308)
    const oldId = pathname.match(/^\/productos\/([^/]+)\/?$/)?.[1]
    if (oldId && isUuid(oldId)) {
      const { data: product } = await supabase
        .from("products")
        .select("slug")
        .eq("id", oldId)
        .eq("is_active", true)
        .maybeSingle()

      if (product?.slug) {
        const redirectUrl = new URL(`/productos/${product.slug}`, request.url)
        redirectUrl.search = request.nextUrl.search
        return redirectWithCookies(redirectUrl, 301)
      }
    }
  } catch (error) {
    console.error("Error en proxy de Supabase:", error)
  }

  const adminRedirect = getAdminRedirect(pathname, user)
  if (adminRedirect === "/login") return redirectWithCookies(redirectToLogin())
  if (adminRedirect) return redirectWithCookies(new URL(adminRedirect, request.url))

  return supabaseResponse
}

export const config = {
  matcher: [
    /*
     * Ejecutar en todas las rutas excepto:
     * - _next/static (archivos estáticos)
     * - _next/image (optimización de imágenes)
     * - favicon.ico
     * - archivos en public (imágenes, fuentes, etc.)
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|otf|ttf|woff|woff2)$).*)",
  ],
}
