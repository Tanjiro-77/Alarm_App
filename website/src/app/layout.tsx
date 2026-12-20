import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://bydropalarm.app').replace(/\/$/, '')
const googleVerification = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: 'ByDrop Alarm - Smart Alarm Clock with Wake-Up Challenges',
  description: 'Wake up refreshed with ByDrop Alarm. Smart alarm clock featuring wake-up challenges, wake-up analytics, focus timer, and more. Available on iOS and Android.',
  keywords: ['alarm clock', 'wake up', 'sleep', 'pomodoro', 'focus timer', 'smart alarm', 'wake up challenges'],
  authors: [{ name: 'ByDrop' }],
  creator: 'ByDrop',
  publisher: 'ByDrop',
  alternates: { canonical: '/' },
  robots: 'index, follow',
  openGraph: {
    title: 'ByDrop Alarm - Smart Alarm Clock',
    description: 'Wake up refreshed with ByDrop Alarm. Smart alarm clock featuring wake-up challenges, wake-up analytics, focus timer, and more.',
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
    description: 'Smart alarm clock with wake-up challenges, wake-up analytics, and focus timer.',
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
    <html lang="en">
      <body className={`${inter.className} antialiased`}>
        {children}
      </body>
    </html>
  )
}
