"use client"

import { useState, type ChangeEvent } from "react"
import { ArrowLeft, ArrowRight, GripVertical, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ProductImage } from "@/components/product-image"
import { adminMessages } from "@/lib/admin/messages"
import { uploadProductPhoto } from "@/lib/admin/upload-photo"
import { ACCEPTED_PHOTO_TYPES, MAX_PHOTOS, photoAlt, validatePhotoFile } from "@/lib/product-rules"

const messages = adminMessages.photos

export interface PhotoDraft {
  url: string
  alt: string
}

interface PhotoManagerProps {
  productId: string
  productName: string
  photos: PhotoDraft[]
  onChange: (update: (photos: PhotoDraft[]) => PhotoDraft[]) => void
  uploading: boolean
  onUploadingChange: (uploading: boolean) => void
  error?: string
}

function move(photos: PhotoDraft[], from: number, to: number): PhotoDraft[] {
  if (to < 0 || to >= photos.length || from === to) return photos
  const next = [...photos]
  next.splice(to, 0, ...next.splice(from, 1))
  return next
}

export function PhotoManager({
  productId,
  productName,
  photos,
  onChange,
  uploading,
  onUploadingChange,
  error,
}: PhotoManagerProps) {
  const [fileErrors, setFileErrors] = useState<string[]>([])
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null)

  const handleFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget
    const files = Array.from(input.files ?? [])
    input.value = "" // permite volver a elegir el mismo archivo
    if (files.length === 0) return

    setFileErrors([])
    onUploadingChange(true)
    const problems = new Set<string>()
    let count = photos.length

    // De a una, para respetar el orden de selección y el máximo
    for (const file of files) {
      const invalid = validatePhotoFile(file, count)
      if (invalid) {
        problems.add(invalid)
        continue
      }
      try {
        const url = await uploadProductPhoto(productId, file)
        onChange((current) => [...current, { url, alt: "" }])
        count += 1
      } catch (uploadError) {
        console.error("Error al subir la imagen:", uploadError)
        problems.add(adminMessages.errors.uploadFailed)
      }
    }

    setFileErrors([...problems])
    onUploadingChange(false)
  }

  const allErrors = error ? [error, ...fileErrors] : fileErrors

  return (
    <section className="flex flex-col gap-4" aria-labelledby="photos-title">
      <div>
        <h2 id="photos-title" className="text-lg font-bold text-true-navy">
          {messages.title} ({photos.length}/{MAX_PHOTOS})
        </h2>
        <p className="text-sm text-true-gray">{messages.hint}</p>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="product-photos">{uploading ? messages.uploading : messages.add}</Label>
        <Input
          id="product-photos"
          type="file"
          multiple
          accept={ACCEPTED_PHOTO_TYPES.join(",")}
          onChange={handleFiles}
          disabled={uploading}
        />
      </div>

      {allErrors.length > 0 && (
        <ul role="alert" className="text-sm font-semibold text-red-600">
          {allErrors.map((message) => (
            <li key={message}>{message}</li>
          ))}
        </ul>
      )}

      {photos.length > 0 && (
        <ol className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {photos.map((photo, index) => (
            <li
              key={photo.url}
              data-testid="photo-card"
              draggable
              onDragStart={(event) => {
                setDraggedIndex(index)
                event.dataTransfer.effectAllowed = "move"
                // Firefox no inicia el arrastre sin datos
                event.dataTransfer.setData("text/plain", photo.url)
              }}
              onDragOver={(event) => {
                if (draggedIndex !== null) event.preventDefault()
              }}
              onDrop={(event) => {
                event.preventDefault()
                if (draggedIndex !== null) onChange((current) => move(current, draggedIndex, index))
                setDraggedIndex(null)
              }}
              onDragEnd={() => setDraggedIndex(null)}
              className="flex flex-col gap-2 rounded-2xl border border-true-beige-border bg-white p-2"
            >
              <div className="relative aspect-square cursor-grab overflow-hidden rounded-xl bg-true-beige">
                <ProductImage
                  src={photo.url}
                  alt={photoAlt(productName, index, photos.length, photo.alt)}
                  fill
                  sizes="200px"
                  draggable={false}
                  className="object-cover"
                />
                <span className="absolute right-1 top-1 rounded-full bg-white/90 p-1 text-true-navy" title={messages.drag}>
                  <GripVertical className="h-4 w-4" aria-hidden />
                </span>
                {index === 0 && (
                  <span className="absolute left-1 top-1 rounded-full bg-true-orange px-2 py-0.5 text-[10px] font-bold text-white">
                    {messages.main}
                  </span>
                )}
              </div>

              <Input
                aria-label={`${messages.alt} ${index + 1}`}
                placeholder={messages.alt}
                value={photo.alt}
                // Mientras se edita el texto no se arrastra la tarjeta
                draggable
                onDragStart={(event) => {
                  event.preventDefault()
                  event.stopPropagation()
                }}
                onChange={(event) => {
                  const alt = event.target.value
                  onChange((current) => current.map((item) => (item.url === photo.url ? { ...item, alt } : item)))
                }}
              />

              {/* Botones: el arrastre nativo no funciona en pantallas táctiles ni con teclado */}
              <div className="flex justify-between">
                <Button type="button" variant="outline" size="icon" disabled={index === 0} aria-label={messages.moveBack} onClick={() => onChange((current) => move(current, index, index - 1))}>
                  <ArrowLeft />
                </Button>
                <Button type="button" variant="outline" size="icon" aria-label={messages.remove} onClick={() => onChange((current) => current.filter((item) => item.url !== photo.url))}>
                  <Trash2 className="text-red-600" />
                </Button>
                <Button type="button" variant="outline" size="icon" disabled={index === photos.length - 1} aria-label={messages.moveForward} onClick={() => onChange((current) => move(current, index, index + 1))}>
                  <ArrowRight />
                </Button>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
