import { PENDING_PHOTOS_BUCKET } from "@/lib/admin/testimonial-photo"
import { createClient } from "@/lib/supabase/server"
import type { TestimonialSort } from "@/lib/testimonial-rules"
import type { AdminTestimonialRow, Testimonial, TestimonialContact } from "@/lib/types"

/** Portada: ante cualquier error (por ejemplo, la tabla todavía sin crear) la sección se oculta. */
export async function listPublicTestimonials(): Promise<Testimonial[]> {
  try {
    const supabase = await createClient()
    const { data, error } = await supabase
      .from("testimonials")
      .select("*")
      // Explícito: con sesión de admin, RLS también devuelve los ocultos
      .eq("is_active", true)
      .order("created_at", { ascending: true })

    if (error) {
      console.warn("Supabase query error:", error.message)
      return []
    }
    return data as Testimonial[]
  } catch (error) {
    console.warn("Failed to connect to Supabase:", error)
    return []
  }
}

// El enlace firmado solo dura lo que tarda en revisarse la lista
const PENDING_PHOTO_URL_SECONDS = 600

const SORT_COLUMNS = { date: "created_at", status: "is_active", consent: "publication_consent" } as const

/** Listado del panel: incluye ocultos. null = error. Con empate, lo más nuevo primero. */
export async function listAdminTestimonials(sort: TestimonialSort): Promise<AdminTestimonialRow[] | null> {
  const supabase = await createClient()
  const [testimonials, pending] = await Promise.all([
    supabase
      .from("testimonials")
      .select("*")
      .order(SORT_COLUMNS[sort.sort], { ascending: sort.dir === "asc" })
      .order("created_at", { ascending: false }),
    supabase.from("testimonial_contacts").select("testimonial_id, pending_photo_path").not("pending_photo_path", "is", null),
  ])
  if (testimonials.error) {
    console.warn("Supabase query error:", testimonials.error.message)
    return null
  }
  // Si falla solo esta consulta, el listado sigue: solo se pierde la marca de foto pendiente
  if (pending.error) console.warn("Supabase query error:", pending.error.message)
  const pendingPaths = new Map<string, string>()
  for (const row of pending.data ?? []) pendingPaths.set(row.testimonial_id as string, row.pending_photo_path as string)

  // La foto enviada es privada: el admin necesita verla para decidir si se publica
  const signedByPath = new Map<string, string>()
  const paths = [...new Set(pendingPaths.values())]
  if (paths.length > 0) {
    const { data, error } = await supabase.storage.from(PENDING_PHOTOS_BUCKET).createSignedUrls(paths, PENDING_PHOTO_URL_SECONDS)
    if (error) console.error("No se pudieron firmar las fotos pendientes:", error.message)
    for (const item of data ?? []) {
      if (item.path && item.signedUrl) signedByPath.set(item.path, item.signedUrl)
    }
  }

  return (testimonials.data as Testimonial[]).map((row) => {
    const path = pendingPaths.get(row.id)
    return { ...row, has_pending_photo: path !== undefined, pending_photo_url: path ? (signedByPath.get(path) ?? null) : null }
  })
}

export async function getAdminTestimonial(id: string): Promise<Testimonial | null> {
  const supabase = await createClient()
  const { data, error } = await supabase.from("testimonials").select("*").eq("id", id).maybeSingle()
  // Un error de consulta no es un 404: mostrar el formulario vacío sería engañoso
  if (error) throw new Error(error.message)
  return data as Testimonial | null
}

/** Email y foto privada de un envío web. null si no hay fila (testimonios del panel). */
export async function getTestimonialContact(id: string): Promise<TestimonialContact | null> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("testimonial_contacts")
    .select("email, pending_photo_path")
    .eq("testimonial_id", id)
    .maybeSingle()
  if (error) throw new Error(error.message)
  return data as TestimonialContact | null
}
