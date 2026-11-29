import type { Metadata } from "next"
import { Navbar } from "@/components/navbar"
import { adminMessages } from "@/lib/admin/messages"

export const metadata: Metadata = {
  title: `${adminMessages.nav.panel} - True Joy`,
  robots: { index: false, follow: false },
}

export default function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="min-h-screen bg-true-cream">
      <Navbar />
      <main className="mx-auto max-w-5xl px-6 py-10">{children}</main>
    </div>
  )
}
