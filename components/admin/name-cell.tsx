"use client"

import { useEffect, useRef, useState, useTransition } from "react"
import { Pencil } from "lucide-react"
import { useTranslations } from "next-intl"
import { runQuickUpdate } from "@/components/admin/run-quick-update"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { parseNameDraft } from "@/lib/admin/list-rules"
import type { AdminErrorKey } from "@/lib/i18n/keys"

interface NameCellProps {
  productId: string
  name: string
}

export function NameCell({ productId, name }: NameCellProps) {
  const t = useTranslations()
  const [saved, setSaved] = useState(name)
  // Nombre enviado y todavía sin confirmar: se muestra de inmediato
  const [sending, setSending] = useState<string | null>(null)
  // null = en reposo
  const [draft, setDraft] = useState<string | null>(null)
  const [error, setError] = useState<AdminErrorKey | null>(null)
  const [pending, startTransition] = useTransition()
  // Enter y Esc desmontan el input, y eso puede disparar un blur: el ref evita cerrar dos veces
  const editing = useRef(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  // Solo con teclado se devuelve el foco al lápiz; al salir con blur no se roba el foco
  const restoreFocus = useRef(false)

  const [serverName, setServerName] = useState(name)
  if (name !== serverName) {
    setServerName(name)
    setSaved(name)
  }

  const isEditing = draft !== null
  const shown = sending ?? saved

  useEffect(() => {
    if (isEditing) {
      inputRef.current?.select()
    } else if (restoreFocus.current && !pending) {
      restoreFocus.current = false
      // Si mientras se guardaba el foco pasó a otro control, se respeta
      if (document.activeElement === document.body) buttonRef.current?.focus()
    }
  }, [isEditing, pending])

  const open = () => {
    editing.current = true
    setError(null)
    setDraft(saved)
  }

  const close = () => {
    editing.current = false
    setError(null)
    setDraft(null)
  }

  const commit = (fromKeyboard: boolean) => {
    if (!editing.current || draft === null) return
    const result = parseNameDraft(draft, saved)
    if (result.kind === "invalid") {
      setError(result.message)
      return
    }
    restoreFocus.current = fromKeyboard
    close()
    if (result.kind === "unchanged") return

    setSending(result.name)
    startTransition(async () => {
      const ok = await runQuickUpdate(productId, { field: "name", value: result.name }, t("admin.errors.quickSaveFailed"))
      if (ok) setSaved(result.name)
      setSending(null)
    })
  }

  if (draft === null) {
    return (
      <div className="group flex min-h-9 min-w-52 items-center gap-1">
        <span aria-busy={pending}>{shown}</span>
        {/* Visible al pasar el mouse o con foco; siempre visible en pantallas táctiles */}
        <Button
          ref={buttonRef}
          type="button"
          variant="ghost"
          size="icon"
          className="size-8 shrink-0 text-true-gray opacity-0 hover:text-true-orange focus-visible:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100"
          aria-label={t("admin.list.editNameLabel", { productName: shown })}
          disabled={pending}
          onClick={open}
        >
          <Pencil />
        </Button>
      </div>
    )
  }

  const hintId = `name-${productId}-hint`

  return (
    <div className="flex min-w-52 flex-col gap-1">
      <Input
        ref={inputRef}
        className="bg-white"
        aria-label={t("admin.list.nameLabel", { productName: saved })}
        aria-invalid={Boolean(error)}
        aria-describedby={hintId}
        value={draft}
        onChange={(event) => {
          setDraft(event.target.value)
          setError(null)
        }}
        onBlur={() => commit(false)}
        onKeyDown={(event) => {
          // Enter durante la composición de un acento (IME) no confirma
          if (event.nativeEvent.isComposing) return
          if (event.key === "Enter") commit(true)
          if (event.key === "Escape") {
            restoreFocus.current = true
            close()
          }
        }}
      />
      <p
        id={hintId}
        role={error ? "alert" : undefined}
        className={error ? "text-xs font-semibold text-red-600" : "text-xs font-normal text-true-gray"}
      >
        {error ? t(error) : t("admin.list.nameEditHint")}
      </p>
    </div>
  )
}
