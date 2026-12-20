import Link from 'next/link'

const SUPPORT_EMAIL = process.env.NEXT_PUBLIC_SUPPORT_EMAIL || 'hello@bydropalarm.app'
const GITHUB_URL = process.env.NEXT_PUBLIC_GITHUB_URL || ''
const TWITTER_URL = process.env.NEXT_PUBLIC_TWITTER_URL || ''

export default function Footer() {
  const currentYear = new Date().getFullYear()

  const footerLinks: Record<string, { label: string; href: string; external?: boolean }[]> = {
    product: [
      { label: 'Features', href: '/#features' },
      { label: 'Wake-Up Challenges', href: '/#features' },
      { label: 'Download', href: '/#download' },
    ],
    legal: [
      { label: 'Privacy Policy', href: '/privacy' },
      { label: 'Terms of Service', href: '/terms' },
    ],
    support: [
      { label: 'Email Support', href: `mailto:${SUPPORT_EMAIL}`, external: true },
      ...(GITHUB_URL
        ? [{ label: 'Report a Bug', href: `${GITHUB_URL}/issues`, external: true }]
        : []),
    ],
  }

  const socialLinks = [
    ...(TWITTER_URL ? [{ name: 'Twitter', href: TWITTER_URL }] : []),
    ...(GITHUB_URL ? [{ name: 'GitHub', href: GITHUB_URL }] : []),
    { name: 'Email', href: `mailto:${SUPPORT_EMAIL}` },
  ]

  return (
    <footer className="border-t border-[var(--border)] bg-[var(--card)]" role="contentinfo">
      <div className="container">
        <div className="grid grid-4 gap-12 py-16 lg:py-24">
          <div className="lg:col-span-2">
            <Link href="/" className="flex items-center gap-2 text-xl font-bold text-[var(--foreground)] mb-6" aria-label="ByDrop Alarm Home">
              <svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                <rect width="32" height="32" rx="8" fill="#FF3B5C"/>
                <path d="M16 8V16M16 16L20 12M16 16L12 12" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              <span>ByDrop Alarm</span>
            </Link>
            <p className="text-[var(--muted-foreground)] max-w-xs mb-6 leading-relaxed">
              Wake up refreshed with smart alarms, wake-up challenges, and focus timers.
              Your personal sleep & productivity companion.
            </p>
            <div className="flex gap-4">
              {socialLinks.map((social) => (
                <a
                  key={social.name}
                  href={social.href}
                  className="inline-flex items-center rounded-full border border-[var(--border)] px-4 py-2 text-sm text-[var(--muted-foreground)] hover:bg-[var(--primary)] hover:text-[var(--primary-foreground)] transition-all duration-200"
                  aria-label={social.name}
                  {...(social.href.startsWith('http')
                    ? { target: '_blank', rel: 'noopener noreferrer' }
                    : {})}
                >
                  {social.name}
                </a>
              ))}
            </div>
          </div>

          {Object.entries(footerLinks).map(([category, links]) => (
            <div key={category}>
              <h4 className="font-semibold text-[var(--foreground)] mb-4 capitalize">{category}</h4>
              <nav aria-label={`${category} links`}>
                <ul className="space-y-3">
                  {links.map((link) => (
                    <li key={link.label}>
                      {link.external ? (
                        <a
                          href={link.href}
                          className="text-[var(--muted-foreground)] hover:text-[var(--primary)] transition-colors text-sm"
                        >
                          {link.label}
                        </a>
                      ) : (
                        <Link
                          href={link.href}
                          className="text-[var(--muted-foreground)] hover:text-[var(--primary)] transition-colors text-sm"
                        >
                          {link.label}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </nav>
            </div>
          ))}
        </div>

        <div className="border-t border-[var(--border)] pt-8 pb-8">
          <div className="flex flex-col lg:flex-row items-center justify-between gap-4">
            <p className="text-[var(--muted-foreground)] text-sm">
              © {currentYear} ByDrop Alarm. All rights reserved.
            </p>
            <p className="text-[var(--muted-foreground)] text-sm">
              Made with care for better mornings.
            </p>
          </div>
        </div>
      </div>
    </footer>
  )
}
