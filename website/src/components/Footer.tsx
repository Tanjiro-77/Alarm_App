import React from 'react'
import Link from 'next/link'

const SUPPORT_EMAIL = (
  process.env.NEXT_PUBLIC_SUPPORT_EMAIL || 'support@bydropalarm.app'
).trim()
const GITHUB_URL = (process.env.NEXT_PUBLIC_GITHUB_URL || '')
  .trim()
  .replace(/\/$/, '')
const TWITTER_URL = (process.env.NEXT_PUBLIC_TWITTER_URL || '').trim()

interface FooterLink {
  label: string
  href: string
  external?: boolean
}

export default function Footer() {
  const currentYear = new Date().getFullYear()

  const footerLinks: Record<string, FooterLink[]> = {
    Product: [
      { label: 'Features', href: '/#features' },
      { label: 'Wake-Up Challenges', href: '/#features' },
      { label: 'Download', href: '/#download' },
    ],
    Legal: [
      { label: 'Privacy Policy', href: '/privacy' },
      { label: 'Terms of Service', href: '/terms' },
    ],
    Support: [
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
    <footer className="bfo-root" role="contentinfo">
      <style>{`
        .bfo-root {
          position: relative;
          background: #06080f;
          color: #e2e8f0;
          border-top: 1px solid rgba(255, 255, 255, 0.08);
          font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        }
        .bfo-container {
          max-width: 1120px;
          margin: 0 auto;
          padding: 64px 20px 32px;
        }
        .bfo-grid {
          display: grid;
          grid-template-columns: minmax(240px, 1.5fr) repeat(3, minmax(0, 1fr));
          gap: 40px;
          padding-bottom: 48px;
        }
        .bfo-brand {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          font-size: 18px;
          font-weight: 700;
          color: #ffffff;
          text-decoration: none;
          letter-spacing: -0.02em;
          margin-bottom: 16px;
        }
        .bfo-desc {
          max-width: 300px;
          font-size: 14px;
          line-height: 1.65;
          color: #94a3b8;
          margin: 0 0 22px;
        }
        .bfo-socials {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
        }
        .bfo-social-pill {
          display: inline-flex;
          align-items: center;
          padding: 7px 14px;
          border-radius: 9999px;
          border: 1px solid rgba(255, 255, 255, 0.12);
          background: rgba(255, 255, 255, 0.03);
          color: #cbd5e1;
          font-size: 13px;
          font-weight: 500;
          text-decoration: none;
          transition: all 150ms ease;
        }
        .bfo-social-pill:hover {
          background: rgba(255, 59, 92, 0.16);
          border-color: rgba(255, 59, 92, 0.45);
          color: #ffffff;
        }
        .bfo-col-title {
          font-size: 12px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          color: #ffffff;
          margin: 0 0 16px;
        }
        .bfo-list {
          list-style: none;
          padding: 0;
          margin: 0;
          display: flex;
          flex-direction: column;
          gap: 11px;
        }
        .bfo-link {
          font-size: 14px;
          color: #94a3b8;
          text-decoration: none;
          transition: color 150ms ease;
        }
        .bfo-link:hover {
          color: #67e8f9;
        }
        .bfo-brand:focus-visible,
        .bfo-social-pill:focus-visible,
        .bfo-link:focus-visible {
          outline: 2px solid #22d3ee;
          outline-offset: 2px;
          border-radius: 6px;
        }
        .bfo-bottom {
          border-top: 1px solid rgba(255, 255, 255, 0.08);
          padding-top: 24px;
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          font-size: 13px;
          color: #64748b;
        }
        .bfo-bottom p {
          margin: 0;
        }
        @media (max-width: 900px) {
          .bfo-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
          .bfo-brand-col {
            grid-column: 1 / -1;
          }
        }
        @media (max-width: 540px) {
          .bfo-container {
            padding: 48px 20px 28px;
          }
          .bfo-grid {
            grid-template-columns: 1fr;
            gap: 32px;
          }
          .bfo-bottom {
            flex-direction: column;
            text-align: center;
          }
        }
        @media print {
          .bfo-root {
            display: none !important;
          }
        }
      `}</style>

      <div className="bfo-container">
        <div className="bfo-grid">
          <div className="bfo-brand-col">
            <Link href="/" className="bfo-brand" aria-label="ByDrop Alarm Home">
              <svg
                width="30"
                height="30"
                viewBox="0 0 32 32"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <rect width="32" height="32" rx="8" fill="#FF3B5C" />
                <path
                  d="M16 8V16M16 16L20 12M16 16L12 12"
                  stroke="white"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span>ByDrop Alarm</span>
            </Link>

            <p className="bfo-desc">
              Wake up refreshed with smart alarms, wake-up challenges, and focus timers. Your
              personal sleep &amp; productivity companion.
            </p>

            <div className="bfo-socials">
              {socialLinks.map((social) => (
                <a
                  key={social.name}
                  href={social.href}
                  className="bfo-social-pill"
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
              <h3 className="bfo-col-title">{category}</h3>
              <nav aria-label={`${category} links`}>
                <ul className="bfo-list">
                  {links.map((link) => (
                    <li key={link.label}>
                      {link.external ? (
                        <a
                          href={link.href}
                          className="bfo-link"
                          {...(link.href.startsWith('http')
                            ? { target: '_blank', rel: 'noopener noreferrer' }
                            : {})}
                        >
                          {link.label}
                        </a>
                      ) : (
                        <Link href={link.href} className="bfo-link">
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

        <div className="bfo-bottom">
          <p>© {currentYear} ByDrop Alarm. All rights reserved.</p>
          <p>Made with care for better mornings.</p>
        </div>
      </div>
    </footer>
  )
}