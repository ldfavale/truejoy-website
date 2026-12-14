"use client"

import { useOptimistic, useTransition } from "react"
import { useTranslations } from "next-intl"
import { toast } from "sonner"
import { setTestimonialPublished } from "@/app/admin/testimonios/actions"
import { Switch } from "@/components/ui/switch"

type TestimonialSwitchProps = {
  id: string
  checked: boolean
  label: string
  /** Si está, el interruptor queda bloqueado y esto explica por qué. */
  disabledReason?: string
}

export function TestimonialSwitch({ id, checked, label, disabledReason }: TestimonialSwitchProps) {
  const t = useTranslations("admin.errors")
  const tKey = useTranslations()
  const [pending, startTransition] = useTransition()
  // Al terminar la acción vuelve al valor del servidor: si falló, queda el anterior
  const [value, setValue] = useOptimistic(checked)

  return (
    <Switch
      checked={value}
      aria-label={label}
      title={disabledReason}
      disabled={pending || !!disabledReason}
      onCheckedChange={(next) =>
        startTransition(async () => {
          setValue(next)
          const result = await setTestimonialPublished(id, next).catch(() => ({ ok: false as const, message: undefined }))
          if (!result.ok) toast.error(result.message ? tKey(result.message) : t("quickSaveFailed"))
        })
      }
    />
  )
}
