import type { Metadata } from "next"
import { Navbar } from "@/components/navbar"
import { getTranslations } from "next-intl/server"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("admin.metadata")
  return {
    title: t("title"),
    robots: { index: false, follow: false },
  }
}

export default function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="min-h-screen bg-true-cream">
      <Navbar />
      <main className="mx-auto max-w-5xl px-6 py-10">{children}</main>
    </div>
  )
}
