"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import { Trash2 } from "lucide-react"
import { toast } from "sonner"
import { deleteTestimonial } from "@/app/admin/testimonios/actions"
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"

type TestimonialDeleteButtonProps = {
  id: string
  label: string
  /** Destino tras borrar (la ficha vuelve al listado); sin él solo se refresca la página. */
  redirectTo?: string
  /** Texto visible junto al ícono; en el listado va solo el ícono. */
  showText?: boolean
}

export function TestimonialDeleteButton({ id, label, redirectTo, showText = false }: TestimonialDeleteButtonProps) {
  const t = useTranslations("admin.testimonials")
  const tError = useTranslations()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [pending, startTransition] = useTransition()

  const handleDelete = () =>
    startTransition(async () => {
      const result = await deleteTestimonial(id).catch(() => ({ ok: false as const, message: undefined }))
      if (!result.ok) {
        toast.error(tError(result.message ?? "admin.errors.testimonialDeleteFailed"))
        return
      }
      toast.success(t("deleted"))
      setOpen(false)
      if (redirectTo) router.push(redirectTo)
      else router.refresh()
    })

  return (
    <AlertDialog open={open} onOpenChange={(next) => !pending && setOpen(next)}>
      <AlertDialogTrigger asChild>
        <Button type="button" variant="ghost" size={showText ? "sm" : "icon"} aria-label={label} className="text-red-600 hover:text-red-700">
          <Trash2 />
          {showText && t("delete")}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("deleteTitle")}</AlertDialogTitle>
          <AlertDialogDescription>{t("deleteBody")}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>{t("deleteCancel")}</AlertDialogCancel>
          {/* Button y no AlertDialogAction: esta acción cierra el diálogo recién al terminar */}
          <Button type="button" onClick={handleDelete} disabled={pending} className="bg-red-600 text-white hover:bg-red-700">
            {pending ? t("deleting") : t("deleteConfirm")}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
