export interface Product {
  id: string
  name: string
  description: string | null
  price: number
  image_url: string | null
  tutorial_url: string | null
  stock: number
  categories: string[]
  age_ranges: string[]
  created_at: string
  slug: string
  is_active: boolean
  players_min: number | null
  players_max: number | null
  duration_minutes: number | null
  compare_at_price: number | null
  sku: string | null
  contents: string | null
  featured: boolean
  updated_at: string
}

export interface ProductMedia {
  id: string
  product_id: string
  type: "image"
  url: string
  alt: string | null
  position: number
}

export type ProductWithMedia = Product & { media: ProductMedia[] }

/** Producto del catálogo: trae sus fotos para el carrusel de la tarjeta. */
export type CatalogProduct = Product & { media?: ProductMedia[] }

export interface Testimonial {
  id: string
  author: string
  quote: string
  // Null: la persona no mandó foto (o todavía está en el bucket privado)
  image_url: string | null
  is_active: boolean
  publication_consent: boolean
  source: "admin" | "web"
  created_at: string
  updated_at: string
}

/** Datos privados del envío web: solo los lee un admin. */
export interface TestimonialContact {
  email: string | null
  pending_photo_path: string | null
}

export type AdminTestimonialRow = Testimonial & { has_pending_photo: boolean; pending_photo_url: string | null }
