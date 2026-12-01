"use client"

import { createContext, useCallback, useContext, useEffect, useState } from "react"
import { User, Session } from "@supabase/supabase-js"
import { createClient } from "@/lib/supabase/client"

interface AuthContextType {
  user: User | null
  session: Session | null
  isLoading: boolean
  // Relee la sesión de las cookies: necesario tras un login hecho en el servidor,
  // que no dispara onAuthStateChange en el navegador
  syncSession: () => Promise<void>
  // Cierra sesión desde el navegador: borra las cookies y dispara SIGNED_OUT,
  // sin re-renderizar en el servidor la página actual (que podría ser protegida)
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  session: null,
  isLoading: true,
  syncSession: async () => {},
  signOut: async () => {},
})

function hasSupabaseEnv() {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)
  )
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [isLoading, setIsLoading] = useState(hasSupabaseEnv)

  const syncSession = useCallback(async () => {
    if (!hasSupabaseEnv()) return
    try {
      const {
        data: { session },
      } = await createClient().auth.getSession()
      setSession(session)
      setUser(session?.user ?? null)
    } catch {
      // Si falla, el header mantiene el estado anterior
    }
  }, [])

  const signOut = useCallback(async () => {
    if (!hasSupabaseEnv()) return
    // onAuthStateChange limpia user y session al recibir SIGNED_OUT
    await createClient().auth.signOut()
  }, [])

  useEffect(() => {
    // Sin Supabase configurado no hay sesión que cargar (isLoading ya arranca en false)
    if (!hasSupabaseEnv()) return

    try {
      const supabase = createClient()

      // Cargar sesión inicial
      supabase.auth
        .getSession()
        .then(({ data: { session } }) => {
          setSession(session)
          setUser(session?.user ?? null)
          setIsLoading(false)
        })
        .catch(() => {
          setIsLoading(false)
        })

      // Escuchar cambios de sesión en tiempo real
      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((_event, session) => {
        setSession(session)
        setUser(session?.user ?? null)
        setIsLoading(false)
      })

      return () => subscription.unsubscribe()
    } catch {
      // Cliente inválido (p. ej. URL mal formada): no hay sesión que esperar.
      // Se difiere para no actualizar estado de forma síncrona dentro del effect
      queueMicrotask(() => setIsLoading(false))
    }
  }, [])

  return (
    <AuthContext.Provider value={{ user, session, isLoading, syncSession, signOut }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
