import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import './globals.css'

const ubuntu = localFont({
  src: [
    { path: './fonts/Ubuntu_400Regular.ttf', weight: '400', style: 'normal' },
    { path: './fonts/Ubuntu_500Medium.ttf', weight: '500', style: 'normal' },
    { path: './fonts/Ubuntu_700Bold.ttf', weight: '700', style: 'normal' },
  ],
  variable: '--font-ubuntu',
  display: 'swap',
})

const rawSiteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL || 'https://mornix-swart.vercel.app'
)
  .trim()
  .replace(/\/$/, '')

const siteUrl = /^https?:\/\//i.test(rawSiteUrl)
  ? rawSiteUrl
  : `https://${rawSiteUrl}`

const googleVerification = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION

export const viewport: Viewport = {
  themeColor: '#0B0E17',
  colorScheme: 'dark light',
  width: 'device-width',
  initialScale: 1,
}

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: 'Mornix',
  title: {
    default: 'Mornix — Smart Alarm Clock with Wake-Up Challenges',
    template: '%s | Mornix',
  },
  description:
    'Wake up refreshed with Mornix for Android. Crafted in Celestial Indigo glass with 6 wake-up challenges, 16 alarm & 10 sleep sounds, Pomodoro focus timer, 90-min sleep cycles, wake-up analytics, and 6 handcrafted themes.',
  keywords: [
    'alarm clock',
    'wake up challenge',
    'math alarm',
    'nfc alarm',
    'qr alarm',
    'sleep cycles',
    'pomodoro timer',
    'smart alarm',
  ],
  authors: [{ name: 'Mornix' }],
  creator: 'Mornix',
  publisher: 'Mornix',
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
    title: 'Mornix — Smart Alarm Clock',
    description:
      'Offline-first smart alarm clock with 6 wake-up challenges, smart wake windows, focus timer, sleep sounds, wake-up analytics, and 6 themes.',
    url: siteUrl,
    siteName: 'Mornix',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Mornix App',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Mornix',
    description:
      'Smart alarm clock with 6 wake-up challenges, wake-up analytics, sleep sounds, focus timer, and 6 themes.',
    images: ['/og-image.png'],
  },
  ...(googleVerification
    ? { verification: { google: googleVerification } }
    : {}),
}

const themeBootScript = `
(function(){
  try {
    var allowed = ['obsidian','midnight','dusk','graphite','crimson','daylight'];
    var t = localStorage.getItem('bda-web-theme');
    if (t && allowed.indexOf(t) !== -1) {
      document.documentElement.dataset.theme = t;
    }
  } catch (e) {}
})();
`

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" data-theme="obsidian" className={ubuntu.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
      </head>
      <body>
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        {children}
      </body>
    </html>
  )
}
