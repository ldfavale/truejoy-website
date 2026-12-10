import type { Metadata } from "next"
import Link from "next/link"
import { Navbar } from "@/components/navbar"
import { getTranslations } from "next-intl/server"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("admin.metadata")
  return {
    title: t("title"),
    robots: { index: false, follow: false },
  }
}

export default async function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const t = await getTranslations("admin.nav")
  const sections = [
    { href: "/admin/productos", label: t("products") },
    { href: "/admin/testimonios", label: t("testimonials") },
  ]

  return (
    <div className="min-h-screen bg-true-cream">
      <Navbar />
      <main className="mx-auto max-w-5xl px-6 py-10">
        <nav aria-label={t("label")} className="mb-8 flex gap-6 border-b border-true-beige-border pb-3">
          {sections.map((section) => (
            <Link key={section.href} href={section.href} className="font-bold text-true-gray hover:text-true-orange">
              {section.label}
            </Link>
          ))}
        </nav>
        {children}
      </main>
    </div>
  )
}
