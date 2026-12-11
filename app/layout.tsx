import type { Metadata } from 'next'
import { Manjari, Dancing_Script } from 'next/font/google'
import localFont from 'next/font/local'
import { Analytics } from '@vercel/analytics/next'
import { NextIntlClientProvider } from 'next-intl'
import { getLocale, getTranslations } from 'next-intl/server'
import { CartProvider } from '@/context/cart-context'
import { AuthProvider } from '@/context/auth-context'
import { Toaster } from '@/components/ui/sonner'
import { MotionProvider } from '@/components/motion-provider'
import { DEFAULT_OG_IMAGE, SITE_OPEN_GRAPH, SITE_URL } from '@/lib/seo'
import './globals.css'

const manjari = Manjari({
  subsets: ['latin'],
  weight: ['100', '400', '700'],
  variable: '--font-manjari',
  display: 'swap',
})

const dancingScript = Dancing_Script({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-dancing',
  display: 'swap',
})

const ttMilksScript = localFont({
  src: [
    {
      path: '../public/fonts/TT Milks Script Trial ExtraLight.otf',
      weight: '200',
      style: 'normal',
    },
    {
      path: '../public/fonts/TT Milks Script Trial Light.otf',
      weight: '300',
      style: 'normal',
    },
    {
      path: '../public/fonts/TT Milks Script Trial Regular.otf',
      weight: '400',
      style: 'normal',
    },
    {
      path: '../public/fonts/TT Milks Script Trial Bold.otf',
      weight: '700',
      style: 'normal',
    },
    {
      path: '../public/fonts/TT Milks Script Trial ExtraBold.otf',
      weight: '800',
      style: 'normal',
    },
  ],
  variable: '--font-tt-milks-script',
  display: 'swap',
})

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('common.metadata')
  return {
    metadataBase: new URL(SITE_URL),
    title: t('title'),
    description: t('description'),
    openGraph: { ...SITE_OPEN_GRAPH, images: [DEFAULT_OG_IMAGE] },
    generator: 'v0.app',
  }
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const locale = await getLocale()

  return (
    <html lang={locale} className={`${manjari.variable} ${dancingScript.variable} ${ttMilksScript.variable} bg-background`}>
      <body className="font-sans antialiased">
        {/* Hereda idioma, mensajes y formatos de i18n/request.ts */}
        <NextIntlClientProvider>
          <AuthProvider>
            <CartProvider>
              <MotionProvider>{children}</MotionProvider>
              <Toaster position="top-center" richColors />
              {process.env.NODE_ENV === 'production' && <Analytics />}
            </CartProvider>
          </AuthProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
