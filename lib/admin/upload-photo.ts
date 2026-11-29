// Subida directa navegador → Storage: una función de Vercel limita el body a 4,5 MB.
import { buildStoragePath, PRODUCT_IMAGES_BUCKET } from "@/lib/product-rules"
import { createClient } from "@/lib/supabase/client"

export async function uploadProductPhoto(productId: string, file: File): Promise<string> {
  const bucket = createClient().storage.from(PRODUCT_IMAGES_BUCKET)
  const path = buildStoragePath(productId, crypto.randomUUID(), file.type)

  const { error } = await bucket.upload(path, file, {
    contentType: file.type,
    cacheControl: "31536000",
  })
  if (error) throw error

  return bucket.getPublicUrl(path).data.publicUrl
}
