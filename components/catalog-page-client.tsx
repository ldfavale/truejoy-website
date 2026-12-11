"use client"

import { useState, useEffect, useRef } from "react"
import Image from "next/image"
import Link from "next/link"
import { useSearchParams, useRouter } from "next/navigation"
import { useFormatter, useTranslations } from "next-intl"
import { Search, Eye, Play, X, SlidersHorizontal, ArrowUpDown, HelpCircle, ShoppingCart } from "lucide-react"
import { Product } from "@/lib/types"
import { ProductSortOption } from "@/lib/products-query"
import { useCart } from "@/context/cart-context"
import { formatPrice } from "@/lib/i18n/config"
import { stripMarkdown } from "@/lib/markdown"
import { AGE_RANGES } from "@/lib/product-schema"
import { normalizeTags, toggleTag } from "@/lib/product-tags"
import { CatalogProductSkeleton } from "@/components/catalog-product-skeleton"
import { CatalogPagination } from "@/components/catalog-pagination"
import { ScrollToTopButton } from "@/components/scroll-to-top-button"

const PAGE_SIZE = 12
const SEARCH_DEBOUNCE_MS = 350

function useDebouncedValue<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState(value)

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])

  return debouncedValue
}

/** Igual que useStateFromParam, para un parámetro repetido en la URL. */
function useListFromParam(values: string[]) {
  const [encoded, setEncoded] = useStateFromParam(JSON.stringify(normalizeTags(values)), "[]")
  const setList = (list: string[]) => setEncoded(JSON.stringify(list))
  return [JSON.parse(encoded) as string[], setList] as const
}

/** Estado editable que vuelve a tomar el valor de la URL cuando el parámetro cambia. */
function useStateFromParam(param: string | null, fallback: string) {
  const [state, setState] = useState({ param, value: param || fallback })
  if (state.param !== param) {
    setState({ param, value: param || fallback })
  }
  const setValue = (value: string) => setState({ param, value })
  return [state.value, setValue] as const
}

interface CatalogResult {
  query: string | null
  products: Product[]
  total: number
  totalPages: number
  categories: string[]
}

const EMPTY_RESULT: CatalogResult = {
  query: null,
  products: [],
  total: 0,
  totalPages: 1,
  categories: ["Todos"],
}

export function CatalogPageClient() {
  const t = useTranslations("storefront.catalog")
  const format = useFormatter()
  const router = useRouter()
  const searchParams = useSearchParams()
  const categoryParams = searchParams.getAll("category")
  const ageParams = searchParams.getAll("age")
  const searchParam = searchParams.get("search")

  const [searchQuery, setSearchQuery] = useStateFromParam(searchParam, "")
  const [selectedCategories, setSelectedCategories] = useListFromParam(categoryParams)
  const [selectedAges, setSelectedAges] = useListFromParam(ageParams)
  const [sortBy, setSortBy] = useState<ProductSortOption>("relevance")
  const [pageState, setPageState] = useState({ filters: "", page: 1 })
  const [result, setResult] = useState<CatalogResult>(EMPTY_RESULT)
  const { addItem } = useCart()

  const debouncedSearch = useDebouncedValue(searchQuery, SEARCH_DEBOUNCE_MS)
  const gridRef = useRef<HTMLDivElement>(null)

  // La página vuelve a 1 cuando cambia algún filtro
  const filters = JSON.stringify([debouncedSearch, selectedCategories, selectedAges, sortBy])
  // Se guarda el reinicio: volver a un filtro anterior no debe revivir su página
  if (pageState.filters !== filters) {
    setPageState({ filters, page: 1 })
  }
  const currentPage = pageState.filters === filters ? pageState.page : 1
  const setCurrentPage = (page: number) => setPageState({ filters, page })

  const params = new URLSearchParams({
    page: String(currentPage),
    limit: String(PAGE_SIZE),
    sort: sortBy,
  })
  if (debouncedSearch.trim()) params.set("search", debouncedSearch.trim())
  selectedCategories.forEach((category) => params.append("category", category))
  selectedAges.forEach((age) => params.append("age", age))
  const query = params.toString()

  useEffect(() => {
    let isCurrent = true

    async function fetchProducts() {
      try {
        const response = await fetch(`/api/products?${query}`)
        if (!response.ok) throw new Error("Error al cargar productos")

        const data = await response.json()
        // Una respuesta vieja no debe pisar a la de la búsqueda actual
        if (!isCurrent) return
        setResult((previous) => ({
          query,
          products: data.products,
          total: data.total,
          totalPages: data.totalPages,
          categories: data.categories?.length ? data.categories : previous.categories,
        }))
      } catch (error) {
        console.error("Failed to fetch products:", error)
        if (!isCurrent) return
        setResult((previous) => ({ ...EMPTY_RESULT, query, categories: previous.categories }))
      }
    }

    fetchProducts()
    return () => {
      isCurrent = false
    }
  }, [query])

  const { products, total: totalCount, totalPages, categories } = result
  const isLoading = result.query !== query

  const handlePageChange = (page: number) => {
    setCurrentPage(page)
    gridRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
  }

  const [modalProduct, setModalProduct] = useState<Product | null>(null)
  const [modalType, setModalType] = useState<"image" | "video" | null>(null)

  const ageFilters = [
    { label: t("allAges"), value: "Todos" },
    ...AGE_RANGES.map((range) => ({ label: t("ageOption", { range }), value: range })),
  ]

  // Flag para activar/desactivar videos en tarjetas de catálogo mientras se preparan los tutoriales oficiales
  const SHOW_CATALOG_VIDEO_PREVIEWS = false

  const resetFilters = () => {
    setSearchQuery("")
    setSelectedCategories([])
    setSelectedAges([])
    setSortBy("relevance")
    setPageState({ filters: "", page: 1 })
  }

  const showEmptyState = !isLoading && products.length === 0

  return (
    <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6">
      <div className="bg-white rounded-3xl p-6 md:p-8 border border-true-beige-border/50 shadow-sm mb-12 flex flex-col gap-6">
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="relative w-full md:max-w-md">
            <input
              type="text"
              placeholder={t("searchPlaceholder")}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-true-beige-light border-0 border-true-beige focus:border-1 focus:border-true-orange text-true-navy rounded-full py-3 px-6 pr-12 focus:outline-none transition-colors"
            />
            <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-true-orange w-5 h-5" />
          </div>

          <div className="flex items-center gap-3 w-full md:w-auto">
            <span className="text-true-gray text-sm flex-shrink-0 flex items-center gap-1.5 font-semibold">
              <ArrowUpDown className="w-4 h-4 text-true-orange" />
              {t("sortBy")}
            </span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as ProductSortOption)}
              className="bg-true-beige-light border border-true-beige text-true-navy py-2.5 px-4 rounded-xl focus:outline-none focus:ring-1 focus:ring-true-orange w-full md:w-48 text-sm font-semibold cursor-pointer"
            >
              <option value="relevance">{t("sortRelevance")}</option>
              <option value="name-asc">{t("sortNameAsc")}</option>
              <option value="price-asc">{t("sortPriceAsc")}</option>
              <option value="price-desc">{t("sortPriceDesc")}</option>
              <option value="newest">{t("sortNewest")}</option>
            </select>
          </div>
        </div>

        <div className="flex flex-col gap-4 border-t border-true-neutral/50 pt-6">
          <div className="flex flex-wrap gap-2 items-center">
            <span className="text-true-navy font-bold text-sm mr-2 flex items-center gap-1">
              <SlidersHorizontal className="w-4 h-4 text-true-orange" />
              {t("category")}
            </span>
            {categories.map((cat) => {
              // "Todos" limpia la selección; el resto se puede combinar
              const active = cat === "Todos" ? selectedCategories.length === 0 : selectedCategories.includes(cat)
              return (
                <button
                  key={cat}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedCategories(cat === "Todos" ? [] : toggleTag(selectedCategories, cat))}
                  className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
                    active
                      ? "bg-true-blue text-white shadow-sm"
                      : "bg-true-beige-light text-true-navy hover:bg-true-beige/35"
                  }`}
                >
                  {cat === "Todos" ? t("allCategories") : cat}
                </button>
              )
            })}
          </div>

          <div className="flex flex-wrap gap-2 items-center">
            <span className="text-true-navy font-bold text-sm mr-2 flex items-center gap-1">
              <HelpCircle className="w-4 h-4 text-true-orange-medium" />
              {t("ageRange")}
            </span>
            {ageFilters.map((age) => {
              const active = age.value === "Todos" ? selectedAges.length === 0 : selectedAges.includes(age.value)
              return (
                <button
                  key={age.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedAges(age.value === "Todos" ? [] : toggleTag(selectedAges, age.value))}
                  className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
                    active
                      ? "bg-true-orange text-white shadow-sm"
                      : "bg-true-beige-light text-true-navy hover:bg-true-beige/35"
                  }`}
                >
                  {age.label}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      <div ref={gridRef}>
        {!isLoading && totalCount > 0 && (
          <p className="text-sm text-true-gray mb-6 font-semibold">
            {t("showing", {
              from: (currentPage - 1) * PAGE_SIZE + 1,
              to: Math.min(currentPage * PAGE_SIZE, totalCount),
              total: totalCount,
            })}
          </p>
        )}

        {isLoading ? (
          <CatalogProductSkeleton count={PAGE_SIZE} />
        ) : showEmptyState ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-true-beige-border/50 max-w-md mx-auto">
            <p className="text-true-navy font-manjari font-bold text-2xl mb-2">
              {t("noResults")}
            </p>
            <p className="text-true-gray text-sm mb-6">
              {t("noResultsHint")}
            </p>
            <button
              onClick={resetFilters}
              className="bg-true-orange hover:bg-true-orange-hover text-white px-6 py-2.5 rounded-full font-bold text-sm transition-colors cursor-pointer"
            >
              {t("clearFilters")}
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {products.map((product) => (
                <div
                  key={product.id}
                  className="bg-white rounded-3xl overflow-hidden border border-true-beige-border/50 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all flex flex-col justify-between group cursor-pointer"
                  onClick={() => router.push(`/productos/${product.slug}`)}
                >
                  <div className="relative aspect-square w-full bg-true-beige-light border-b border-true-neutral/50 overflow-hidden">
                    <Image
                      src={product.image_url || "/images/placeholder.jpg"}
                      alt={product.name}
                      fill
                      sizes="(max-width: 768px) 100vw, 25vw"
                      className="object-cover group-hover:scale-105 transition-transform duration-300"
                    />

                    {SHOW_CATALOG_VIDEO_PREVIEWS && product.tutorial_url && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          setModalProduct(product)
                          setModalType("video")
                        }}
                        className="absolute bottom-2 right-2 w-10 h-10 bg-true-orange rounded-full flex items-center justify-center shadow-lg hover:bg-true-orange-hover transition-colors opacity-0 group-hover:opacity-100"
                        aria-label={t("watchVideoOf", { productName: product.name })}
                      >
                        <Play className="w-5 h-5 text-white fill-white ml-0.5" />
                      </button>
                    )}

                    {product.age_ranges.length > 0 && (
                      <span className="absolute top-3 left-3 bg-true-orange text-white text-[10px] font-[1000] tracking-wider uppercase px-2.5 py-1 rounded-full shadow-sm">
                        {t("ageBadge", { range: product.age_ranges.join(", ") })}
                      </span>
                    )}
                  </div>

                  <div className="p-5 flex flex-col justify-between flex-1 gap-4">
                    <div>
                      <span className="text-[10px] text-true-gray tracking-wider uppercase font-[1000]">
                        {product.categories.join(" · ") || t("defaultCategory")}
                      </span>
                      <h3 className="text-lg font-manjari font-bold text-true-navy mt-1 group-hover:text-true-orange transition-colors">
                        {product.name}
                      </h3>
                      <p className="text-true-gray text-sm sm:text-xs font-sans mt-2 line-clamp-2 leading-relaxed">
                        {stripMarkdown(product.description)}
                      </p>
                    </div>

                    <div>
                      <div className="flex justify-between items-center mb-3">
                        <span className="text-xl sm:text-base font-sans font-[1000] text-true-orange-medium">
                          {formatPrice(format, product.price)}
                        </span>
                      </div>

                      <div className="flex gap-2">
                        <Link
                          href={`/productos/${product.slug}`}
                          onClick={(e) => e.stopPropagation()}
                          className="flex-1 flex items-center justify-center text-center bg-true-beige-light hover:bg-true-beige/35 text-true-navy text-sm sm:text-xs font-bold min-h-11 sm:min-h-0 py-2.5 rounded-xl border border-true-beige-border transition-colors"
                        >
                          {t("details")}
                        </Link>
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            addItem(product)
                          }}
                          className="flex-1 flex items-center justify-center gap-1.5 bg-true-orange hover:bg-true-orange-hover text-white text-sm sm:text-xs font-bold min-h-11 sm:min-h-0 py-2.5 rounded-xl transition-colors cursor-pointer"
                          aria-label={t("addToCartLabel", { productName: product.name })}
                        >
                          <ShoppingCart className="w-3.5 h-3.5" />
                          {t("add")}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <CatalogPagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={handlePageChange}
            />
          </>
        )}
      </div>

      <ScrollToTopButton />

      {modalProduct && modalType && (
        <div
          className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4"
          onClick={() => {
            setModalProduct(null)
            setModalType(null)
          }}
        >
          <div
            className="bg-white rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-hidden relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => {
                setModalProduct(null)
                setModalType(null)
              }}
              className="absolute top-4 right-4 z-10 w-10 h-10 bg-true-orange rounded-full flex items-center justify-center text-white hover:bg-true-orange-hover transition-colors"
              aria-label={t("closePreview")}
            >
              <X className="w-6 h-6" />
            </button>

            {modalType === "image" ? (
              <div className="p-6">
                <div className="relative aspect-video w-full mb-4 bg-true-beige-light rounded-xl overflow-hidden">
                  <Image
                    src={modalProduct.image_url || "/images/placeholder.jpg"}
                    alt={modalProduct.name}
                    fill
                    className="object-contain"
                  />
                </div>
                <div className="flex justify-between items-start gap-4 mb-2">
                  <h3 className="text-2xl font-bold text-true-navy">{modalProduct.name}</h3>
                  <span className="text-xl font-bold text-true-orange-medium">
                    {formatPrice(format, modalProduct.price)}
                  </span>
                </div>
                <p className="text-true-gray text-sm mb-4 leading-relaxed">{stripMarkdown(modalProduct.description)}</p>
                <div className="flex gap-2">
                  {modalProduct.tutorial_url && (
                    <button
                      onClick={() => setModalType("video")}
                      className="flex items-center gap-2 bg-true-orange text-white px-5 py-2.5 rounded-full hover:bg-true-orange-hover transition-colors text-xs font-bold"
                    >
                      <Play className="w-4 h-4 fill-white" />
                      {t("watchVideo")}
                    </button>
                  )}
                  <Link
                    href={`/productos/${modalProduct.slug}`}
                    className="flex items-center gap-2 bg-true-blue text-white px-5 py-2.5 rounded-full hover:bg-true-blue/95 transition-colors text-xs font-bold"
                    onClick={() => {
                      setModalProduct(null)
                      setModalType(null)
                    }}
                  >
                    <Eye className="w-4 h-4" />
                    {t("fullDetails")}
                  </Link>
                </div>
              </div>
            ) : (
              <div className="p-6">
                <div className="aspect-video w-full mb-4 rounded-xl overflow-hidden">
                  <iframe
                    src={modalProduct.tutorial_url || ""}
                    title={t("videoTitle", { productName: modalProduct.name })}
                    className="w-full h-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
                <div className="flex justify-between items-start gap-4 mb-2">
                  <h3 className="text-2xl font-bold text-true-navy">{modalProduct.name}</h3>
                  <span className="text-xl font-bold text-true-orange-medium">
                    {formatPrice(format, modalProduct.price)}
                  </span>
                </div>
                <p className="text-true-gray text-sm mb-4 leading-relaxed">{stripMarkdown(modalProduct.description)}</p>
                <Link
                  href={`/productos/${modalProduct.slug}`}
                  className="inline-flex items-center gap-2 bg-true-blue text-white px-5 py-2.5 rounded-full hover:bg-true-blue/95 transition-colors text-xs font-bold"
                  onClick={() => {
                    setModalProduct(null)
                    setModalType(null)
                  }}
                >
                  <Eye className="w-4 h-4" />
                  {t("fullDetails")}
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
