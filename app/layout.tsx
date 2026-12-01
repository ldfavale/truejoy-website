import type { Metadata } from 'next'
import { Manjari, Dancing_Script } from 'next/font/google'
import localFont from 'next/font/local'
import { Analytics } from '@vercel/analytics/next'
import { NextIntlClientProvider } from 'next-intl'
import { getLocale, getTranslations } from 'next-intl/server'
import { CartProvider } from '@/context/cart-context'
import { AuthProvider } from '@/context/auth-context'
import { Toaster } from '@/components/ui/sonner'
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
    title: t('title'),
    description: t('description'),
    generator: 'v0.app',
    icons: {
      icon: [
        {
          url: '/icon-light-32x32.png',
          media: '(prefers-color-scheme: light)',
        },
        {
          url: '/icon-dark-32x32.png',
          media: '(prefers-color-scheme: dark)',
        },
        {
          url: '/icon.svg',
          type: 'image/svg+xml',
        },
      ],
      apple: '/apple-icon.png',
    },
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
              {children}
              <Toaster position="top-center" richColors />
              {process.env.NODE_ENV === 'production' && <Analytics />}
            </CartProvider>
          </AuthProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
