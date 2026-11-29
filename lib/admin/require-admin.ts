import { redirect } from "next/navigation"
import { isAdmin } from "@/lib/product-rules"
import { createClient } from "@/lib/supabase/server"

/** Segunda barrera además de proxy.ts: las páginas del panel no dependen solo del proxy. */
export async function requireAdmin() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect("/login")
  if (!isAdmin(user)) redirect("/")

  return supabase
}
