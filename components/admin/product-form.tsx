"use client"

import { useRef, useState, type FormEvent, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import { toast } from "sonner"
import { saveProduct } from "@/app/admin/productos/actions"
import { MarkdownEditor } from "@/components/admin/markdown-editor"
import { NumberInput } from "@/components/admin/number-input"
import { PhotoManager, type PhotoDraft } from "@/components/admin/photo-manager"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { adminError, type AdminErrorKey } from "@/lib/i18n/keys"
import { clampSteppedValue } from "@/lib/admin/number-input-rules"
import { slugify } from "@/lib/product-rules"
import { normalizeTags, toggleTag } from "@/lib/product-tags"
import {
  AGE_RANGES,
  parseProductInput,
  type ProductErrors,
  type ProductField,
  type ProductFormInput,
} from "@/lib/product-schema"
import type { ProductWithMedia } from "@/lib/types"

// Un input numérico entrega "" si no puede leer lo escrito: sin este chequeo, un campo
// opcional se guardaría vacío sin avisar
const NUMBER_FIELD_ERRORS = {
  price: adminError("price"),
  compareAtPrice: adminError("compareAtPrice"),
  stock: adminError("stock"),
  playersMin: adminError("playersMin"),
  playersMax: adminError("playersMin"),
  durationMinutes: adminError("duration"),
} as const

function unreadableNumberErrors(form: HTMLFormElement): ProductErrors | null {
  const result: ProductErrors = {}
  for (const [name, message] of Object.entries(NUMBER_FIELD_ERRORS)) {
    const input = form.querySelector<HTMLInputElement>(`#product-${name}`)
    if (input?.validity.badInput) result[name as keyof typeof NUMBER_FIELD_ERRORS] = message
  }
  return Object.keys(result).length > 0 ? result : null
}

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
    categories: product?.categories ?? [],
    ageRanges: product?.age_ranges ?? [],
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

interface CheckboxGroupProps {
  name: "categories" | "ageRanges"
  legend: string
  options: string[]
  selected: string[]
  optionLabel: (option: string) => string
  onToggle: (option: string) => void
  error?: string
  children?: ReactNode
}

function CheckboxGroup({ name, legend, options, selected, optionLabel, onToggle, error, children }: CheckboxGroupProps) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-sm font-medium">{legend}</legend>
      <div className="flex flex-wrap gap-x-5 gap-y-3">
        {options.map((option, index) => (
          <Label key={option} htmlFor={`product-${name}-${index}`} className="font-normal">
            <Checkbox
              id={`product-${name}-${index}`}
              checked={selected.includes(option)}
              onCheckedChange={() => onToggle(option)}
            />
            {optionLabel(option)}
          </Label>
        ))}
      </div>
      {children}
      {error && (
        <p id={`product-${name}-error`} className="text-sm font-semibold text-red-600">
          {error}
        </p>
      )}
    </fieldset>
  )
}

interface ProductFormProps {
  product: ProductWithMedia | null
  categories: string[]
}

export function ProductForm({ product, categories }: ProductFormProps) {
  const router = useRouter()
  const t = useTranslations("admin.form")
  // Claves de error (reglas puras y server action): se traducen al mostrarlas
  const tError = useTranslations()
  const errorText = (key: AdminErrorKey | undefined) => (key ? tError(key) : undefined)
  // El id se genera antes de subir fotos: define la carpeta en Storage
  const [productId] = useState(() => product?.id ?? crypto.randomUUID())
  // Versión que se está editando. No se actualiza con refrescos: así se detectan cambios ajenos
  const [updatedAt, setUpdatedAt] = useState(product?.updated_at ?? null)
  const [values, setValues] = useState(() => initialValues(product))
  const [photos, setPhotos] = useState(() => initialPhotos(product))
  const [slugTouched, setSlugTouched] = useState(Boolean(product))
  const [newCategory, setNewCategory] = useState("")
  const [errors, setErrors] = useState<ProductErrors>({})
  const [formError, setFormError] = useState<AdminErrorKey | "admin.form.fixErrors" | null>(null)
  const [uploading, setUploading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  // El estado tarda un render en deshabilitar el botón: el ref frena un doble envío inmediato
  const inFlight = useRef(false)

  const set = <Key extends keyof Values>(key: Key, value: Values[Key]) =>
    setValues((current) => ({ ...current, [key]: value }))

  const inputProps = (name: Exclude<keyof Values, "isActive" | "featured" | "categories" | "ageRanges">) => ({
    id: `product-${name}`,
    value: values[name],
    onChange: (event: { target: { value: string } }) => set(name, event.target.value),
    "aria-invalid": Boolean(errors[name]),
    "aria-describedby": errors[name] ? `product-${name}-error` : undefined,
  })

  const markdownProps = (name: "description" | "contents") => ({
    id: `product-${name}`,
    label: t(name),
    value: values[name],
    onChange: (value: string) => set(name, value),
    "aria-invalid": Boolean(errors[name]),
    "aria-describedby": errors[name] ? `product-${name}-error` : undefined,
  })

  const showFailure = (fieldErrors: ProductErrors | undefined, message: AdminErrorKey | undefined) => {
    setErrors(fieldErrors ?? {})
    setFormError(message ?? "admin.form.fixErrors")
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (inFlight.current || uploading) return

    const unreadable = unreadableNumberErrors(event.currentTarget as HTMLFormElement)
    if (unreadable) return showFailure(unreadable, undefined)

    // Una categoría escrita y sin agregar también se guarda
    const categories = normalizeTags([...values.categories, newCategory])
    const input: ProductFormInput = { ...values, categories, id: productId, media: photos }
    const parsed = parseProductInput(input)
    if (!parsed.success) return showFailure(parsed.errors, parsed.message)

    inFlight.current = true
    setSubmitting(true)
    setErrors({})
    setFormError(null)
    let leaving = false

    try {
      const result = await saveProduct(input, updatedAt)
      if (!result.ok) return showFailure(result.errors, result.message)

      toast.success(t("saved"))
      set("categories", categories)
      setNewCategory("")
      setUpdatedAt(result.updatedAt)
      set("tutorialUrl", result.tutorialUrl ?? "")
      if (!product) {
        // Se mantiene deshabilitado hasta cambiar de página, para no crear dos veces
        leaving = true
        router.replace(`/admin/productos/${result.id}`)
      }
    } catch (error) {
      console.error("Error al guardar el producto:", error)
      setFormError("admin.errors.saveFailed")
    } finally {
      if (!leaving) {
        inFlight.current = false
        setSubmitting(false)
      }
    }
  }

  // Incluye los valores actuales aunque no estén en las listas
  const categoryOptions = normalizeTags([...categories, ...values.categories])
  const ageOptions = normalizeTags([...AGE_RANGES, ...values.ageRanges])

  const addCategory = () => {
    set("categories", normalizeTags([...values.categories, newCategory]))
    setNewCategory("")
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <fieldset disabled={submitting} className="flex flex-col gap-8">
        <div className="grid gap-5 md:grid-cols-2">
          <Field name="name" label={t("name")} error={errorText(errors.name)}>
            <Input
              {...inputProps("name")}
              onChange={(event) => {
                const name = event.target.value
                setValues((current) => ({ ...current, name, slug: slugTouched ? current.slug : slugify(name) }))
              }}
            />
          </Field>
          <Field name="slug" label={t("slug")} error={errorText(errors.slug)} hint={product ? t("slugHint") : undefined}>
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
            <Field name="description" label={t("description")} error={errorText(errors.description)}>
              <MarkdownEditor {...markdownProps("description")} rows={5} />
            </Field>
          </div>
          <Field name="price" label={t("price")} error={errorText(errors.price)}>
            <NumberInput {...inputProps("price")} min={1} step={1} />
          </Field>
          <Field name="compareAtPrice" label={t("compareAtPrice")} error={errorText(errors.compareAtPrice)}>
            <NumberInput {...inputProps("compareAtPrice")} min={1} step={1} />
          </Field>
          <Field name="stock" label={t("stock")} error={errorText(errors.stock)}>
            <NumberInput {...inputProps("stock")} min={0} step={1} />
          </Field>
          <Field name="sku" label={t("sku")} error={errorText(errors.sku)}>
            <Input {...inputProps("sku")} />
          </Field>

          <CheckboxGroup
            name="categories"
            legend={t("categories")}
            options={categoryOptions}
            selected={values.categories}
            optionLabel={(category) => category}
            onToggle={(category) => set("categories", toggleTag(values.categories, category))}
            error={errorText(errors.categories)}
          >
            <div className="flex gap-2">
              <Input
                aria-label={t("newCategoryName")}
                placeholder={t("newCategoryName")}
                value={newCategory}
                onChange={(event) => setNewCategory(event.target.value)}
                onKeyDown={(event) => {
                  // Enter agrega la categoría en vez de guardar el producto
                  if (event.key !== "Enter") return
                  event.preventDefault()
                  addCategory()
                }}
              />
              <Button type="button" variant="outline" onClick={addCategory} disabled={!newCategory.trim()}>
                {t("addCategory")}
              </Button>
            </div>
          </CheckboxGroup>
          <CheckboxGroup
            name="ageRanges"
            legend={t("ageRanges")}
            options={ageOptions}
            selected={values.ageRanges}
            optionLabel={(range) => t("ageOption", { range })}
            onToggle={(range) => set("ageRanges", toggleTag(values.ageRanges, range))}
            error={errorText(errors.ageRanges)}
          />

          <Field name="playersMin" label={t("playersMin")} error={errorText(errors.playersMin)}>
            <NumberInput {...inputProps("playersMin")} min={1} step={1} />
          </Field>
          <Field name="playersMax" label={t("playersMax")} error={errorText(errors.playersMax)}>
            <NumberInput {...inputProps("playersMax")} min={1} step={1} />
          </Field>
          <Field name="durationMinutes" label={t("duration")} error={errorText(errors.durationMinutes)}>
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
          <Field name="tutorialUrl" label={t("tutorialUrl")} error={errorText(errors.tutorialUrl)}>
            <Input {...inputProps("tutorialUrl")} type="url" placeholder={t("tutorialUrlPlaceholder")} />
          </Field>
          <div className="md:col-span-2">
            <Field name="contents" label={t("contents")} error={errorText(errors.contents)}>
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
          error={errorText(errors.media)}
        />

        <div className="flex flex-col gap-4">
          {(["isActive", "featured"] as const).map((name) => (
            <div key={name} className="flex items-center gap-3">
              <Switch id={`product-${name}`} checked={values[name]} onCheckedChange={(checked) => set(name, checked)} />
              <div>
                <Label htmlFor={`product-${name}`}>{t(name)}</Label>
                <p className="text-xs text-true-gray">{t(`${name}Hint`)}</p>
              </div>
            </div>
          ))}
        </div>

        {formError && (
          <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
            {tError(formError)}
          </p>
        )}

        <Button
          type="submit"
          disabled={submitting || uploading}
          className="self-start rounded-full bg-true-orange px-8 text-white hover:bg-true-orange-hover"
        >
          {submitting ? t("saving") : t("save")}
        </Button>
      </fieldset>
    </form>
  )
}
