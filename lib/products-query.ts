import { createClient } from "@/lib/supabase/server"
import { Product } from "@/lib/types"

export type ProductSortOption = "name-asc" | "price-asc" | "price-desc" | "newest"

export interface ProductsQueryParams {
  page?: number
  limit?: number
  search?: string
  category?: string
  age?: string
  sort?: ProductSortOption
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

function getCategoriesFromRows(rows: { category: string | null }[]): string[] {
  const allCategories = rows.map((p) => p.category).filter(Boolean) as string[]
  return ["Todos", ...Array.from(new Set(allCategories))]
}

export async function queryProducts(params: ProductsQueryParams): Promise<ProductsQueryResult> {
  const page = Math.max(1, params.page ?? 1)
  const limit = Math.max(1, Math.min(params.limit ?? DEFAULT_LIMIT, 48))
  const sort = params.sort ?? "name-asc"
  const search = params.search?.trim() ?? ""
  const category = params.category
  const age = params.age

  try {
    const supabase = await createClient()

    let query = supabase.from("products").select("*", { count: "exact" })

    if (search) {
      query = query.or(`name.ilike.%${search}%,description.ilike.%${search}%`)
    }

    if (category && category !== "Todos") {
      query = query.eq("category", category)
    }

    if (age && age !== "Todos") {
      query = query.eq("age_range", age)
    }

    if (sort === "name-asc") {
      query = query.order("name", { ascending: true })
    } else if (sort === "price-asc") {
      query = query.order("price", { ascending: true })
    } else if (sort === "price-desc") {
      query = query.order("price", { ascending: false })
    } else if (sort === "newest") {
      query = query.order("created_at", { ascending: false })
    }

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
