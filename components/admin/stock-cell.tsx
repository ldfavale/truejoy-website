"use client"

import { useRef, useState, useTransition } from "react"
import { Input } from "@/components/ui/input"
import { runQuickUpdate } from "@/components/admin/run-quick-update"
import { adminMessages } from "@/lib/admin/messages"
import { parseStockDraft } from "@/lib/admin/list-rules"

interface StockCellProps {
  productId: string
  stock: number
  label: string
}

export function StockCell({ productId, stock, label }: StockCellProps) {
  const [saved, setSaved] = useState(stock)
  const [draft, setDraft] = useState(String(stock))
  const [invalid, setInvalid] = useState(false)
  const [pending, startTransition] = useTransition()
  // Enter y blur pueden llegar antes de que el render marque el guardado en curso
  const inFlight = useRef(false)

  // Un cambio que llega del servidor reemplaza el borrador, sin remontar el input
  const [serverStock, setServerStock] = useState(stock)
  if (stock !== serverStock) {
    setServerStock(stock)
    setSaved(stock)
    setDraft(String(stock))
    setInvalid(false)
  }

  const commit = (badInput: boolean) => {
    if (inFlight.current) return
    const result = parseStockDraft(draft, saved, badInput)
    setInvalid(result.kind === "invalid")
    if (result.kind === "unchanged") setDraft(String(saved))
    if (result.kind !== "save") return

    inFlight.current = true
    startTransition(async () => {
      const ok = await runQuickUpdate(productId, { field: "stock", value: result.stock })
      inFlight.current = false
      if (ok) setSaved(result.stock)
      setDraft(String(ok ? result.stock : saved))
    })
  }

  const errorId = `stock-${productId}-error`

  return (
    <div className="flex flex-col gap-1">
      <Input
        type="number"
        min={0}
        step={1}
        className="w-24 bg-white"
        aria-label={label}
        aria-invalid={invalid}
        aria-describedby={invalid ? errorId : undefined}
        readOnly={pending}
        value={draft}
        onChange={(event) => {
          setDraft(event.target.value)
          setInvalid(false)
        }}
        onBlur={(event) => commit(event.currentTarget.validity.badInput)}
        onKeyDown={(event) => {
          if (event.key === "Enter") commit(event.currentTarget.validity.badInput)
          if (event.key === "Escape") {
            // Con texto ilegible el valor ya es "": hay que forzar el reemplazo en el input
            event.currentTarget.value = String(saved)
            setDraft(String(saved))
            setInvalid(false)
          }
        }}
        // La rueda del mouse no debe cambiar el valor: sin foco, solo hace scroll
        onWheel={(event) => event.currentTarget.blur()}
      />
      {invalid && (
        <p id={errorId} role="alert" className="max-w-40 whitespace-normal text-xs font-semibold text-red-600">
          {adminMessages.errors.stock}
        </p>
      )}
    </div>
  )
}
