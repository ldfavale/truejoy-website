"use client"

import { useOptimistic, useTransition } from "react"
import { useTranslations } from "next-intl"
import { Switch } from "@/components/ui/switch"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { runQuickUpdate } from "@/components/admin/run-quick-update"

interface QuickSwitchProps {
  productId: string
  field: "is_active" | "featured"
  checked: boolean
  label: string
  /** Si está presente, el switch queda deshabilitado y se explica por qué */
  disabledReason?: string
}

export function QuickSwitch({ productId, field, checked, label, disabledReason }: QuickSwitchProps) {
  const t = useTranslations("admin")
  const [pending, startTransition] = useTransition()
  // Al terminar la acción vuelve al valor del servidor: si falló, queda el anterior
  const [value, setValue] = useOptimistic(checked)

  const control = (
    <Switch
      checked={value}
      aria-label={label}
      disabled={pending || Boolean(disabledReason)}
      onCheckedChange={(next) =>
        startTransition(async () => {
          setValue(next)
          await runQuickUpdate(productId, { field, value: next }, t("errors.quickSaveFailed"))
        })
      }
    />
  )

  if (!disabledReason) return control

  return (
    <Tooltip>
      {/* Un control deshabilitado no emite eventos: el tooltip va en el contenedor */}
      <TooltipTrigger asChild>
        <span tabIndex={0} className="inline-flex" aria-label={t("list.disabledSwitchLabel", { label, reason: disabledReason })}>
          {control}
        </span>
      </TooltipTrigger>
      <TooltipContent>{disabledReason}</TooltipContent>
    </Tooltip>
  )
}
