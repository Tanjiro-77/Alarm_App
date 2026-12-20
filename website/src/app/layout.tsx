import type { Metadata, Viewport } from 'next'
import './globals.css'

const rawSiteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL || 'https://bydrop-alarm.vercel.app'
)
  .trim()
  .replace(/\/$/, '')

const siteUrl = /^https?:\/\//i.test(rawSiteUrl)
  ? rawSiteUrl
  : `https://${rawSiteUrl}`

const googleVerification = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION

export const viewport: Viewport = {
  themeColor: '#06080f',
  colorScheme: 'dark',
  width: 'device-width',
  initialScale: 1,
}

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: 'ByDrop Alarm',
  title: {
    default: 'ByDrop Alarm - Smart Alarm Clock with Wake-Up Challenges',
    template: '%s | ByDrop Alarm',
  },
  description:
    'Wake up refreshed with ByDrop Alarm. Smart alarm clock featuring wake-up challenges, wake-up analytics, focus timer, and more. Available on iOS and Android.',
  keywords: [
    'alarm clock',
    'wake up',
    'sleep',
    'pomodoro',
    'focus timer',
    'smart alarm',
    'wake up challenges',
  ],
  authors: [{ name: 'ByDrop' }],
  creator: 'ByDrop',
  publisher: 'ByDrop',
  alternates: { canonical: '/' },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  openGraph: {
    title: 'ByDrop Alarm - Smart Alarm Clock',
    description:
      'Wake up refreshed with ByDrop Alarm. Smart alarm clock featuring wake-up challenges, wake-up analytics, focus timer, and more.',
    url: siteUrl,
    siteName: 'ByDrop Alarm',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'ByDrop Alarm App',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'ByDrop Alarm',
    description:
      'Smart alarm clock with wake-up challenges, wake-up analytics, and focus timer.',
    images: ['/og-image.png'],
  },
  ...(googleVerification
    ? { verification: { google: googleVerification } }
    : {}),
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className="min-h-screen bg-[#06080f] text-slate-200 antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[10000] focus:rounded-xl focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-slate-950"
        >
          Skip to main content
        </a>
        {children}
      </body>
    </html>
  )
}