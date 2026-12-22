import React from 'react'
import Link from 'next/link'

const SUPPORT_EMAIL = (
  process.env.NEXT_PUBLIC_SUPPORT_EMAIL || 'arnavkhari.77@gmail.com'
).trim()
const GITHUB_URL = (process.env.NEXT_PUBLIC_GITHUB_URL || '').trim().replace(/\/$/, '')
const TWITTER_URL = (process.env.NEXT_PUBLIC_TWITTER_URL || '').trim()

export default function Footer() {
  const year = new Date().getFullYear()

  return (
    <footer className="bfo-root" role="contentinfo">
      <style>{`
        .bfo-root {
          background: var(--bg-secondary);
          border-top: 1px solid var(--border);
          color: var(--text-secondary);
          padding: 58px 0 30px;
        }
        .bfo-grid {
          display: grid;
          grid-template-columns: minmax(240px, 1.5fr) repeat(3, minmax(0, 1fr));
          gap: 36px;
          padding-bottom: 40px;
        }
        .bfo-brand {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          font-size: 17px;
          font-weight: 700;
          color: var(--text);
          margin-bottom: 14px;
        }
        .bfo-mark {
          width: 30px;
          height: 30px;
          border-radius: 9px;
          background: #040713;
          border: 1px solid rgba(255, 255, 255, 0.14);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
        }
        .bfo-mark img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
        }
        .bfo-desc {
          max-width: 300px;
          font-size: 13.5px;
          line-height: 1.65;
          color: var(--text-muted);
          margin-bottom: 18px;
        }
        .bfo-pills {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }
        .bfo-pill {
          padding: 6px 13px;
          border-radius: 9999px;
          border: 1px solid var(--border-strong);
          background: var(--card);
          font-size: 12.5px;
          font-weight: 600;
          color: var(--text-secondary);
          transition: border-color 150ms ease, color 150ms ease;
        }
        .bfo-pill:hover {
          border-color: var(--accent);
          color: var(--text);
        }
        .bfo-h {
          font-size: 11.5px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.1em;
          color: var(--text);
          margin-bottom: 14px;
        }
        .bfo-list {
          list-style: none;
          display: flex;
          flex-direction: column;
          gap: 10px;
          font-size: 13.5px;
        }
        .bfo-list a:hover {
          color: var(--accent);
        }
        .bfo-bottom {
          border-top: 1px solid var(--border);
          padding-top: 22px;
          display: flex;
          flex-wrap: wrap;
          justify-content: space-between;
          gap: 12px;
          font-size: 12.5px;
          color: var(--text-muted);
        }
        @media (max-width: 860px) {
          .bfo-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
          .bfo-brand-col { grid-column: 1 / -1; }
        }
        @media (max-width: 520px) {
          .bfo-grid { grid-template-columns: 1fr; gap: 28px; }
          .bfo-bottom { flex-direction: column; text-align: center; }
        }
        @media print {
          .bfo-root { display: none !important; }
        }
      `}</style>

      <div className="bda-container">
        <div className="bfo-grid">
          <div className="bfo-brand-col">
            <Link href="/" className="bfo-brand">
              <span className="bfo-mark" aria-hidden="true">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/logo.png" alt="" width={30} height={30} />
              </span>
              Mornix
            </Link>
            <p className="bfo-desc">
              Offline-first smart alarms, wake-up challenges, focus timers, and sleep tools designed
              for better mornings.
            </p>
            <div className="bfo-pills">
              {TWITTER_URL && (
                <a href={TWITTER_URL} target="_blank" rel="noopener noreferrer" className="bfo-pill">
                  Twitter
                </a>
              )}
              {GITHUB_URL && (
                <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer" className="bfo-pill">
                  GitHub
                </a>
              )}
              <a href={`mailto:${SUPPORT_EMAIL}`} className="bfo-pill">
                Email
              </a>
            </div>
          </div>

          <div>
            <h3 className="bfo-h">Product</h3>
            <ul className="bfo-list">
              <li><Link href="/#features">Features</Link></li>
              <li><Link href="/#compare">Compare</Link></li>
              <li><Link href="/#download">Download</Link></li>
              <li><Link href="/about">About</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="bfo-h">Legal</h3>
            <ul className="bfo-list">
              <li><Link href="/privacy">Privacy Policy</Link></li>
              <li><Link href="/terms">Terms of Service</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="bfo-h">Support</h3>
            <ul className="bfo-list">
              <li><a href={`mailto:${SUPPORT_EMAIL}`}>Email Support</a></li>
              {GITHUB_URL && (
                <li>
                  <a href={`${GITHUB_URL}/issues`} target="_blank" rel="noopener noreferrer">
                    Report a Bug
                  </a>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="bfo-bottom">
          <p>© {year} Mornix v1.0.0 · All rights reserved.</p>
          <p>PhonePe Indus Appstore · Google Play Coming Soon · Zero ads.</p>
        </div>
      </div>
    </footer>
  )
}
