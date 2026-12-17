import { Analytics } from '@vercel/analytics/next'
import { Cormorant_Garamond } from 'next/font/google'
import type { Metadata, Viewport } from 'next'
import AntiDevtools from '@/components/AntiDevtools'
import { CARD_DESCRIPTION, CARD_TITLE, OG_IMAGE, SITE_NAME, SITE_URL } from '@/lib/site'
import './globals.css'

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600'],
  style: ['normal', 'italic'],
  variable: '--font-cormorant',
  display: 'swap',
})

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: CARD_TITLE,
    template: `%s | ${SITE_NAME}`,
  },
  description: CARD_DESCRIPTION,
  openGraph: {
    type: 'website',
    url: '/',
    siteName: SITE_NAME,
    locale: 'es_VE',
    title: CARD_TITLE,
    description: CARD_DESCRIPTION,
    images: [
      {
        url: OG_IMAGE,
        width: 1200,
        height: 630,
        alt: 'Sobre de Navidad sellado con el lacre de Avelujo',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: CARD_TITLE,
    description: CARD_DESCRIPTION,
    images: [OG_IMAGE],
  },
  icons: {
    icon: [
      {
        url: '/favicon-96x96.png',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: 'favicon-96x96.png',
        media: '(prefers-color-scheme: dark)',
      },
      {
        url: '/icon.svg',
        type: 'image/svg+xml',
      },
    ],
    apple: '/apple-touch-icon.png',
  },
}

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#5a0d18',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="es" className="scroll-smooth">
      <body
        className={`${cormorant.variable} antialiased bg-white`}
        suppressHydrationWarning={true}
      >
        <AntiDevtools />
        {children}
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
