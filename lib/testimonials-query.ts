import { createClient } from "@/lib/supabase/server"
import type { Testimonial } from "@/lib/types"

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

/** Listado del panel: incluye ocultos. null = error. */
export async function listAdminTestimonials(): Promise<Testimonial[] | null> {
  const supabase = await createClient()
  const { data, error } = await supabase.from("testimonials").select("*").order("created_at", { ascending: true })
  if (error) {
    console.warn("Supabase query error:", error.message)
    return null
  }
  return data as Testimonial[]
}

export async function getAdminTestimonial(id: string): Promise<Testimonial | null> {
  const supabase = await createClient()
  const { data, error } = await supabase.from("testimonials").select("*").eq("id", id).maybeSingle()
  // Un error de consulta no es un 404: mostrar el formulario vacío sería engañoso
  if (error) throw new Error(error.message)
  return data as Testimonial | null
}
