"use client"

import { useOptimistic, useTransition } from "react"
import { useTranslations } from "next-intl"
import { toast } from "sonner"
import { setTestimonialPublished } from "@/app/admin/testimonios/actions"
import { Switch } from "@/components/ui/switch"

export function TestimonialSwitch({ id, checked, label }: { id: string; checked: boolean; label: string }) {
  const t = useTranslations("admin.errors")
  const [pending, startTransition] = useTransition()
  // Al terminar la acción vuelve al valor del servidor: si falló, queda el anterior
  const [value, setValue] = useOptimistic(checked)

  return (
    <Switch
      checked={value}
      aria-label={label}
      disabled={pending}
      onCheckedChange={(next) =>
        startTransition(async () => {
          setValue(next)
          const result = await setTestimonialPublished(id, next).catch(() => ({ ok: false }))
          if (!result.ok) toast.error(t("quickSaveFailed"))
        })
      }
    />
  )
}
