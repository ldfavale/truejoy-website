"use client"

import { useRouter } from "next/navigation"
import { useAuth } from "@/context/auth-context"

// Cierra sesión desde el navegador para que el header se actualice al instante
// y vuelve al inicio, descartando lo renderizado con la sesión anterior
export function SignOutForm({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const { signOut } = useAuth()

  async function handleSignOut() {
    await signOut()
    router.replace("/")
    router.refresh()
  }

  return <form action={handleSignOut}>{children}</form>
}
