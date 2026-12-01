"use client"

import { useRef, useState, type FormEvent, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { saveProduct } from "@/app/admin/productos/actions"
import { MarkdownEditor } from "@/components/admin/markdown-editor"
import { NumberInput } from "@/components/admin/number-input"
import { PhotoManager, type PhotoDraft } from "@/components/admin/photo-manager"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { adminMessages } from "@/lib/admin/messages"
import { clampSteppedValue } from "@/lib/admin/number-input-rules"
import { slugify } from "@/lib/product-rules"
import {
  AGE_RANGES,
  parseProductInput,
  type ProductErrors,
  type ProductField,
  type ProductFormInput,
} from "@/lib/product-schema"
import type { ProductWithMedia } from "@/lib/types"

const messages = adminMessages.form
// Un input numérico entrega "" si no puede leer lo escrito: sin este chequeo, un campo
// opcional se guardaría vacío sin avisar
const NUMBER_FIELD_ERRORS = {
  price: adminMessages.errors.price,
  compareAtPrice: adminMessages.errors.compareAtPrice,
  stock: adminMessages.errors.stock,
  playersMin: adminMessages.errors.playersMin,
  playersMax: adminMessages.errors.playersMin,
  durationMinutes: adminMessages.errors.duration,
} as const

function unreadableNumberErrors(form: HTMLFormElement): ProductErrors | null {
  const result: ProductErrors = {}
  for (const [name, message] of Object.entries(NUMBER_FIELD_ERRORS)) {
    const input = form.querySelector<HTMLInputElement>(`#product-${name}`)
    if (input?.validity.badInput) result[name as keyof typeof NUMBER_FIELD_ERRORS] = message
  }
  return Object.keys(result).length > 0 ? result : null
}

// Radix Select no admite valores vacíos
const NONE = "__none__"
const NEW_CATEGORY = "__new__"

type Values = Omit<ProductFormInput, "id" | "media">

const toText = (value: string | number | null | undefined) => (value == null ? "" : String(value))

function initialValues(product: ProductWithMedia | null): Values {
  return {
    name: toText(product?.name),
    slug: toText(product?.slug),
    description: toText(product?.description),
    price: toText(product?.price),
    compareAtPrice: toText(product?.compare_at_price),
    stock: product ? String(product.stock) : "0",
    category: toText(product?.category),
    ageRange: toText(product?.age_range),
    playersMin: toText(product?.players_min),
    playersMax: toText(product?.players_max),
    durationMinutes: toText(product?.duration_minutes),
    sku: toText(product?.sku),
    contents: toText(product?.contents),
    tutorialUrl: toText(product?.tutorial_url),
    isActive: product?.is_active ?? true,
    featured: product?.featured ?? false,
  }
}

function initialPhotos(product: ProductWithMedia | null): PhotoDraft[] {
  if (!product) return []
  if (product.media.length > 0) {
    return product.media.map((photo) => ({ url: photo.url, alt: photo.alt ?? "" }))
  }
  // Sin filas en product_media: se conserva la imagen principal al guardar
  return product.image_url ? [{ url: product.image_url, alt: "" }] : []
}

interface FieldProps {
  name: ProductField
  label: string
  error?: string
  hint?: string
  children: ReactNode
}

function Field({ name, label, error, hint, children }: FieldProps) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={`product-${name}`}>{label}</Label>
      {children}
      {hint && <p className="text-xs text-true-gray">{hint}</p>}
      {error && (
        <p id={`product-${name}-error`} className="text-sm font-semibold text-red-600">
          {error}
        </p>
      )}
    </div>
  )
}

interface ProductFormProps {
  product: ProductWithMedia | null
  categories: string[]
}

export function ProductForm({ product, categories }: ProductFormProps) {
  const router = useRouter()
  // El id se genera antes de subir fotos: define la carpeta en Storage
  const [productId] = useState(() => product?.id ?? crypto.randomUUID())
  // Versión que se está editando. No se actualiza con refrescos: así se detectan cambios ajenos
  const [updatedAt, setUpdatedAt] = useState(product?.updated_at ?? null)
  const [values, setValues] = useState(() => initialValues(product))
  const [photos, setPhotos] = useState(() => initialPhotos(product))
  const [slugTouched, setSlugTouched] = useState(Boolean(product))
  const [addingCategory, setAddingCategory] = useState(false)
  const [errors, setErrors] = useState<ProductErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  // El estado tarda un render en deshabilitar el botón: el ref frena un doble envío inmediato
  const inFlight = useRef(false)

  const set = <Key extends keyof Values>(key: Key, value: Values[Key]) =>
    setValues((current) => ({ ...current, [key]: value }))

  const inputProps = (name: Exclude<keyof Values, "isActive" | "featured">) => ({
    id: `product-${name}`,
    value: values[name],
    onChange: (event: { target: { value: string } }) => set(name, event.target.value),
    "aria-invalid": Boolean(errors[name]),
    "aria-describedby": errors[name] ? `product-${name}-error` : undefined,
  })

  const markdownProps = (name: "description" | "contents") => ({
    id: `product-${name}`,
    label: messages[name],
    value: values[name],
    onChange: (value: string) => set(name, value),
    "aria-invalid": Boolean(errors[name]),
    "aria-describedby": errors[name] ? `product-${name}-error` : undefined,
  })

  const showFailure = (fieldErrors: ProductErrors | undefined, message: string | undefined) => {
    setErrors(fieldErrors ?? {})
    setFormError(message ?? messages.fixErrors)
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (inFlight.current || uploading) return

    const unreadable = unreadableNumberErrors(event.currentTarget as HTMLFormElement)
    if (unreadable) return showFailure(unreadable, undefined)

    const input: ProductFormInput = { ...values, id: productId, media: photos }
    const parsed = parseProductInput(input)
    // Vacía se confundiría con "Sin categoría" y borraría la actual
    const categoryError =
      addingCategory && !values.category.trim()
        ? { category: adminMessages.errors.newCategoryRequired }
        : null
    if (!parsed.success) return showFailure({ ...parsed.errors, ...categoryError }, parsed.message)
    if (categoryError) return showFailure(categoryError, undefined)

    inFlight.current = true
    setSubmitting(true)
    setErrors({})
    setFormError(null)
    let leaving = false

    try {
      const result = await saveProduct(input, updatedAt)
      if (!result.ok) return showFailure(result.errors, result.message)

      toast.success(messages.saved)
      setUpdatedAt(result.updatedAt)
      set("tutorialUrl", result.tutorialUrl ?? "")
      if (!product) {
        // Se mantiene deshabilitado hasta cambiar de página, para no crear dos veces
        leaving = true
        router.replace(`/admin/productos/${result.id}`)
      }
    } catch (error) {
      console.error("Error al guardar el producto:", error)
      setFormError(adminMessages.errors.saveFailed)
    } finally {
      if (!leaving) {
        inFlight.current = false
        setSubmitting(false)
      }
    }
  }

  // Incluye el valor actual aunque no esté en las listas
  const categoryOptions = [...new Set([...categories, values.category].filter(Boolean))]
  const ageOptions = [...new Set<string>([...AGE_RANGES, values.ageRange].filter(Boolean))]

  return (
    <form onSubmit={handleSubmit} noValidate>
      <fieldset disabled={submitting} className="flex flex-col gap-8">
        <div className="grid gap-5 md:grid-cols-2">
          <Field name="name" label={messages.name} error={errors.name}>
            <Input
              {...inputProps("name")}
              onChange={(event) => {
                const name = event.target.value
                setValues((current) => ({ ...current, name, slug: slugTouched ? current.slug : slugify(name) }))
              }}
            />
          </Field>
          <Field name="slug" label={messages.slug} error={errors.slug} hint={product ? messages.slugHint : undefined}>
            <Input
              {...inputProps("slug")}
              onChange={(event) => {
                // Si se vacía el campo, vuelve la sugerencia automática
                setSlugTouched(event.target.value !== "")
                set("slug", event.target.value)
              }}
            />
          </Field>
          <div className="md:col-span-2">
            <Field name="description" label={messages.description} error={errors.description}>
              <MarkdownEditor {...markdownProps("description")} rows={5} />
            </Field>
          </div>
          <Field name="price" label={messages.price} error={errors.price}>
            <NumberInput {...inputProps("price")} min={1} step={1} />
          </Field>
          <Field name="compareAtPrice" label={messages.compareAtPrice} error={errors.compareAtPrice}>
            <NumberInput {...inputProps("compareAtPrice")} min={1} step={1} />
          </Field>
          <Field name="stock" label={messages.stock} error={errors.stock}>
            <NumberInput {...inputProps("stock")} min={0} step={1} />
          </Field>
          <Field name="sku" label={messages.sku} error={errors.sku}>
            <Input {...inputProps("sku")} />
          </Field>

          <Field name="category" label={messages.category} error={errors.category}>
            <Select
              disabled={submitting}
              value={addingCategory ? NEW_CATEGORY : values.category || NONE}
              onValueChange={(value) => {
                // Radix puede emitir "" al sincronizar opciones
                if (!value) return
                setAddingCategory(value === NEW_CATEGORY)
                set("category", value === NEW_CATEGORY || value === NONE ? "" : value)
              }}
            >
              <SelectTrigger id="product-category" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE}>{messages.noCategory}</SelectItem>
                {(addingCategory ? categories : categoryOptions).map((category) => (
                  <SelectItem key={category} value={category}>
                    {category}
                  </SelectItem>
                ))}
                <SelectItem value={NEW_CATEGORY}>{messages.newCategory}</SelectItem>
              </SelectContent>
            </Select>
            {addingCategory && (
              <Input
                aria-label={messages.newCategoryName}
                placeholder={messages.newCategoryName}
                value={values.category}
                onChange={(event) => set("category", event.target.value)}
              />
            )}
          </Field>
          <Field name="ageRange" label={messages.ageRange} error={errors.ageRange}>
            <Select
              disabled={submitting}
              value={values.ageRange || NONE}
              onValueChange={(value) => value && set("ageRange", value === NONE ? "" : value)}
            >
              <SelectTrigger id="product-ageRange" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE}>{messages.noAgeRange}</SelectItem>
                {ageOptions.map((range) => (
                  <SelectItem key={range} value={range}>
                    {range} {messages.ageSuffix}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <Field name="playersMin" label={messages.playersMin} error={errors.playersMin}>
            <NumberInput {...inputProps("playersMin")} min={1} step={1} />
          </Field>
          <Field name="playersMax" label={messages.playersMax} error={errors.playersMax}>
            <NumberInput {...inputProps("playersMax")} min={1} step={1} />
          </Field>
          <Field name="durationMinutes" label={messages.duration} error={errors.durationMinutes}>
            <NumberInput
              {...inputProps("durationMinutes")}
              // min 0 para que las flechas vayan de 5 en 5; el mínimo real es 1
              min={0}
              step={5}
              onChange={(event) => {
                // Las flechas emiten un evento sin inputType; al escribir sí lo trae
                const fromStepper = !("inputType" in event.nativeEvent)
                set("durationMinutes", clampSteppedValue(event.target.value, 1, fromStepper))
              }}
            />
          </Field>
          <Field name="tutorialUrl" label={messages.tutorialUrl} error={errors.tutorialUrl}>
            <Input {...inputProps("tutorialUrl")} type="url" placeholder="https://youtu.be/…" />
          </Field>
          <div className="md:col-span-2">
            <Field name="contents" label={messages.contents} error={errors.contents}>
              <MarkdownEditor {...markdownProps("contents")} rows={3} />
            </Field>
          </div>
        </div>

        <PhotoManager
          productId={productId}
          productName={values.name}
          photos={photos}
          onChange={setPhotos}
          uploading={uploading}
          onUploadingChange={setUploading}
          error={errors.media}
        />

        <div className="flex flex-col gap-4">
          {(["isActive", "featured"] as const).map((name) => (
            <div key={name} className="flex items-center gap-3">
              <Switch id={`product-${name}`} checked={values[name]} onCheckedChange={(checked) => set(name, checked)} />
              <div>
                <Label htmlFor={`product-${name}`}>{messages[name]}</Label>
                <p className="text-xs text-true-gray">{messages[`${name}Hint`]}</p>
              </div>
            </div>
          ))}
        </div>

        {formError && (
          <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
            {formError}
          </p>
        )}

        <Button
          type="submit"
          disabled={submitting || uploading}
          className="self-start rounded-full bg-true-orange px-8 text-white hover:bg-true-orange-hover"
        >
          {submitting ? messages.saving : messages.save}
        </Button>
      </fieldset>
    </form>
  )
}
