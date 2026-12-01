import { toast } from "sonner"
import { quickUpdateProduct } from "@/app/admin/productos/actions"
import type { QuickPatch } from "@/lib/admin/list-rules"

/** Aplica un cambio rápido y avisa con failMessage (ya traducido) si falla. Devuelve si quedó guardado. */
export async function runQuickUpdate(productId: string, patch: QuickPatch, failMessage: string): Promise<boolean> {
  try {
    const result = await quickUpdateProduct(productId, patch)
    if (result.ok) return true
  } catch (error) {
    console.error("Error en el cambio rápido:", error)
  }
  toast.error(failMessage)
  return false
}
