import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'ByDrop Alarm - Smart Alarm Clock with Wake-Up Challenges',
  description: 'Wake up refreshed with ByDrop Alarm. Smart alarm clock featuring wake-up challenges, sleep phase detection, focus timer, and more. Available on iOS and Android.',
  keywords: ['alarm clock', 'wake up', 'sleep', 'pomodoro', 'focus timer', 'smart alarm', 'wake up challenges'],
  authors: [{ name: 'ByDrop' }],
  creator: 'ByDrop',
  publisher: 'ByDrop',
  robots: 'index, follow',
  openGraph: {
    title: 'ByDrop Alarm - Smart Alarm Clock',
    description: 'Wake up refreshed with ByDrop Alarm. Smart alarm clock featuring wake-up challenges, sleep phase detection, focus timer, and more.',
    url: 'https://bydrop.alarm',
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
    description: 'Smart alarm clock with wake-up challenges, sleep phase detection, and focus timer.',
    images: ['/og-image.png'],
  },
  verification: {
    google: 'your-google-verification-code',
  },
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