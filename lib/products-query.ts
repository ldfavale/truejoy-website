import { statusFilter, type AdminStatus } from "@/lib/admin/list-rules"
import { createClient } from "@/lib/supabase/server"
import { Product, ProductMedia, ProductWithMedia } from "@/lib/types"

export type ProductSortOption =
  | "relevance"
  | "featured-newest"
  | "name-asc"
  | "price-asc"
  | "price-desc"
  | "newest"

export interface ProductsQueryParams {
  page?: number
  limit?: number
  search?: string
  category?: string
  age?: string
  sort?: ProductSortOption
  /** true = solo destacados */
  featured?: boolean
}

export interface ProductsQueryResult {
  products: Product[]
  total: number
  page: number
  limit: number
  totalPages: number
  categories: string[]
}

const DEFAULT_LIMIT = 12

export function buildAccentInsensitiveRegex(term: string): string {
  // Quitar comas para preservar la sintaxis de PostgREST .or()
  const sanitized = term.replace(/,/g, " ").trim()

  // Dividir por palabras para permitir coincidencias flexibles
  const words = sanitized.split(/\s+/).filter(Boolean)
  if (words.length === 0) return ""

  const regexWords = words.map((word) => {
    return word
      .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
      .replace(/[aáàâä]/gi, "[aáàâä]")
      .replace(/[eéèêë]/gi, "[eéèêë]")
      .replace(/[iíìîï]/gi, "[iíìîï]")
      .replace(/[oóòôö]/gi, "[oóòôö]")
      .replace(/[uúùûü]/gi, "[uúùûü]")
      .replace(/[nñ]/gi, "[nñ]")
      .replace(/[cç]/gi, "[cç]")
  })

  return regexWords.join(".*")
}

function getCategoriesFromRows(rows: { category: string | null }[]): string[] {
  const allCategories = rows.map((p) => p.category).filter(Boolean) as string[]
  return ["Todos", ...Array.from(new Set(allCategories))]
}

export async function queryProducts(params: ProductsQueryParams): Promise<ProductsQueryResult> {
  const page = Math.max(1, params.page ?? 1)
  const limit = Math.max(1, Math.min(params.limit ?? DEFAULT_LIMIT, 48))
  const sort = params.sort ?? "relevance"
  const search = params.search?.trim() ?? ""
  const category = params.category
  const age = params.age

  try {
    const supabase = await createClient()

    // El filtro es explícito: con sesión de admin, RLS también devuelve los archivados
    let query = supabase
      .from("products")
      .select("*", { count: "exact" })
      .eq("is_active", true)

    if (search) {
      const regexPattern = buildAccentInsensitiveRegex(search)
      if (regexPattern) {
        query = query.or(`name.imatch.${regexPattern},description.imatch.${regexPattern}`)
      }
    }

    if (params.featured) {
      query = query.eq("featured", true)
    }

    if (category && category !== "Todos") {
      query = query.eq("category", category)
    }

    if (age && age !== "Todos") {
      query = query.eq("age_range", age)
    }

    if (sort === "relevance") {
      query = query.order("featured", { ascending: false }).order("name", { ascending: true })
    } else if (sort === "featured-newest") {
      // Orden de la portada: destacados y después los más nuevos
      query = query
        .order("featured", { ascending: false })
        .order("created_at", { ascending: false })
        .order("name", { ascending: true })
    } else if (sort === "name-asc") {
      query = query.order("name", { ascending: true })
    } else if (sort === "price-asc") {
      query = query.order("price", { ascending: true })
    } else if (sort === "price-desc") {
      query = query.order("price", { ascending: false })
    } else if (sort === "newest") {
      query = query.order("created_at", { ascending: false })
    }

    // Desempate estable para que la paginación no repita ni saltee productos
    query = query.order("id", { ascending: true })

    const from = (page - 1) * limit
    const to = from + limit - 1
    query = query.range(from, to)

    const { data, error, count } = await query

    if (error) {
      console.warn("Supabase query error:", error.message)
      return {
        products: [],
        total: 0,
        page,
        limit,
        totalPages: 1,
        categories: ["Todos"],
      }
    }

    const { data: categoryRows } = await supabase
      .from("products")
      .select("category")
      .eq("is_active", true)
      .not("category", "is", null)

    const categories = getCategoriesFromRows(categoryRows ?? [])
    const total = count ?? 0

    return {
      products: (data ?? []) as Product[],
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      categories,
    }
  } catch (error) {
    console.warn("Failed to connect to Supabase:", error)
    return {
      products: [],
      total: 0,
      page,
      limit,
      totalPages: 1,
      categories: ["Todos"],
    }
  }
}

/** Ficha pública: un producto archivado no existe para la tienda. */
export async function getPublicProductBySlug(slug: string): Promise<ProductWithMedia | null> {
  try {
    const supabase = await createClient()
    const { data, error } = await supabase
      .from("products")
      .select("*, media:product_media(*)")
      .eq("slug", slug)
      .eq("is_active", true)
      .order("position", { referencedTable: "product_media" })
      .maybeSingle()

    if (error) {
      console.warn("Supabase query error:", error.message)
      return null
    }
    if (!data) return null

    const product = data as Product & { media: ProductMedia[] | null }
    return { ...product, media: product.media ?? [] }
  } catch (error) {
    console.warn("Error consultando producto en Supabase:", error)
    return null
  }
}

const ADMIN_LIST_LIMIT = 500

/** Listado del panel: incluye archivados. RLS solo se los muestra a un admin. null = error. */
export async function queryAdminProducts(search: string, status: AdminStatus = "todos"): Promise<Product[] | null> {
  const supabase = await createClient()
  let query = supabase.from("products").select("*")

  const filter = statusFilter(status)
  if (filter) query = query.eq(filter[0], filter[1])

  const regexPattern = buildAccentInsensitiveRegex(search)
  if (regexPattern) {
    query = query.or(`name.imatch.${regexPattern},slug.imatch.${regexPattern}`)
  }

  const { data, error } = await query.order("name", { ascending: true }).limit(ADMIN_LIST_LIMIT)
  if (error) {
    console.warn("Supabase query error:", error.message)
    return null
  }
  return data as Product[]
}

export async function getAdminProduct(id: string): Promise<ProductWithMedia | null> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("products")
    .select("*, media:product_media(*)")
    .eq("id", id)
    .order("position", { referencedTable: "product_media" })
    .maybeSingle()

  // Un error de consulta no es un 404: mostrar el formulario vacío sería engañoso
  if (error) throw new Error(error.message)
  return data as ProductWithMedia | null
}

export async function listAdminCategories(): Promise<string[]> {
  const supabase = await createClient()
  const { data, error } = await supabase.from("products").select("category").not("category", "is", null)
  if (error) throw new Error(error.message)

  const names = data.map((row) => String(row.category).trim()).filter(Boolean)
  return [...new Set(names)].sort((a, b) => a.localeCompare(b, "es"))
}
