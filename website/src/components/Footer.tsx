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
          position: relative;
          overflow: clip;
          background: var(--glass-sheen), color-mix(in srgb, var(--bg-secondary) 84%, transparent);
          backdrop-filter: blur(22px) saturate(155%);
          -webkit-backdrop-filter: blur(22px) saturate(155%);
          border-top: 1px solid var(--border-refract);
          box-shadow: inset 0 1px 0 var(--rim-strong);
          color: var(--text-secondary);
          padding: 58px 0 30px;
        }
        .bfo-root::before {
          content: "";
          position: absolute;
          top: -1px;
          left: 8%;
          right: 8%;
          height: 1.5px;
          background: linear-gradient(90deg, transparent, var(--rim-strong) 22%, var(--accent) 44%, var(--accent-2) 56%, var(--rim-strong) 78%, transparent);
          opacity: 0.85;
          pointer-events: none;
        }
        .bfo-root::after {
          content: "";
          position: absolute;
          top: -120px;
          left: 50%;
          transform: translateX(-50%);
          width: min(760px, 90vw);
          height: 220px;
          background: radial-gradient(ellipse at center, color-mix(in srgb, var(--accent) 14%, transparent), transparent 72%);
          pointer-events: none;
        }
        .bfo-grid {
          position: relative;
          z-index: 1;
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
          width: 32px;
          height: 32px;
          border-radius: 10px;
          background: #0B0E17;
          border: 1px solid var(--border-refract);
          border-top-color: var(--rim-strong);
          box-shadow:
            inset 0 1px 0 var(--rim-strong),
            0 8px 18px -8px var(--accent-glow);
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
          max-width: 320px;
          font-size: 13.5px;
          line-height: 1.65;
          color: var(--text-muted);
          margin-bottom: 16px;
        }
        .bfo-creator {
          display: inline-flex;
          align-items: center;
          gap: 11px;
          max-width: 100%;
          padding: 8px 14px 8px 8px;
          margin-bottom: 16px;
          border-radius: 16px;
          border: 1px solid var(--border-refract);
          border-top-color: var(--rim-strong);
          background: var(--glass-sheen), var(--card-glass-elevated);
          box-shadow:
            inset 0 1px 0 var(--rim-strong),
            var(--glass-inner-shadow),
            0 12px 26px -16px rgba(2, 5, 14, 0.55);
          transition:
            transform 180ms cubic-bezier(0.22, 1, 0.36, 1),
            border-color 180ms ease,
            box-shadow 180ms ease,
            background 180ms ease;
        }
        [data-theme="daylight"] .bfo-creator {
          box-shadow:
            inset 0 1px 0 var(--rim-strong),
            var(--glass-inner-shadow),
            0 10px 22px -16px rgba(15, 23, 42, 0.16);
        }
        .bfo-creator:hover {
          transform: translateY(-2px);
          border-color: color-mix(in srgb, var(--accent) 52%, var(--border-refract));
          border-top-color: var(--rim-strong);
          background: var(--glass-sheen), color-mix(in srgb, var(--accent) 10%, var(--card-glass-elevated));
          box-shadow:
            inset 0 1px 0 var(--rim-strong),
            var(--glass-inner-shadow),
            0 16px 32px -16px var(--accent-glow);
        }
        .bfo-creator-avatar {
          width: 38px;
          height: 38px;
          border-radius: 9999px;
          object-fit: cover;
          object-position: center top;
          border: 1.5px solid color-mix(in srgb, var(--accent) 58%, var(--rim-strong));
          box-shadow: 0 0 14px -4px var(--accent-glow);
          flex-shrink: 0;
          display: block;
        }
        .bfo-creator-meta {
          display: flex;
          flex-direction: column;
          line-height: 1.25;
          min-width: 0;
        }
        .bfo-creator-eyebrow {
          font-size: 9.5px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.12em;
          color: var(--accent);
        }
        [data-theme="daylight"] .bfo-creator-eyebrow {
          color: color-mix(in srgb, var(--accent) 86%, #0f172a);
        }
        .bfo-creator-name {
          font-size: 13.5px;
          font-weight: 700;
          color: var(--text);
          letter-spacing: -0.01em;
          white-space: nowrap;
        }
        .bfo-creator-role {
          font-size: 11.5px;
          color: var(--text-muted);
          white-space: nowrap;
        }
        .bfo-creator-arrow {
          margin-left: 4px;
          color: var(--text-muted);
          flex-shrink: 0;
          transition: transform 180ms ease, color 180ms ease;
        }
        .bfo-creator:hover .bfo-creator-arrow {
          color: var(--accent);
          transform: translateX(3px);
        }
        .bfo-pills {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }
        .bfo-pill {
          padding: 6px 14px;
          border-radius: 9999px;
          border: 1px solid var(--border-refract);
          border-top-color: var(--rim-strong);
          background: var(--glass-sheen), var(--card-glass-elevated);
          box-shadow:
            inset 0 1px 0 var(--rim-strong),
            var(--glass-inner-shadow),
            0 8px 18px -12px rgba(2, 5, 14, 0.45);
          font-size: 12.5px;
          font-weight: 600;
          color: var(--text-secondary);
          transition:
            transform 160ms cubic-bezier(0.22, 1, 0.36, 1),
            border-color 160ms ease,
            color 160ms ease,
            background 160ms ease,
            box-shadow 160ms ease;
        }
        [data-theme="daylight"] .bfo-pill {
          box-shadow:
            inset 0 1px 0 var(--rim-strong),
            var(--glass-inner-shadow),
            0 8px 18px -12px rgba(15, 23, 42, 0.14);
        }
        .bfo-pill:hover {
          transform: translateY(-1.5px);
          border-color: color-mix(in srgb, var(--accent) 56%, var(--border-refract));
          border-top-color: var(--rim-strong);
          background: var(--glass-sheen), var(--accent-soft);
          box-shadow:
            inset 0 1px 0 var(--rim-strong),
            var(--glass-inner-shadow),
            0 10px 22px -12px var(--accent-glow);
          color: var(--text);
        }
        .bfo-h {
          font-size: 11px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.12em;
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
        .bfo-list a {
          transition: color 150ms ease;
        }
        .bfo-list a:hover {
          color: var(--accent);
        }
        .bfo-bottom {
          position: relative;
          z-index: 1;
          border-top: 1px solid var(--border-refract);
          padding-top: 22px;
          display: flex;
          flex-wrap: wrap;
          justify-content: space-between;
          gap: 12px;
          font-size: 12.5px;
          color: var(--text-muted);
        }
        @supports not (backdrop-filter: blur(1px)) {
          .bfo-root {
            background: var(--bg-secondary);
          }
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
                <img src="/logo.png" alt="" width={32} height={32} />
              </span>
              Mornix
            </Link>
            <p className="bfo-desc">
              Offline-first smart alarms, wake-up challenges, focus timers, and sleep tools crafted
              in serene Celestial Indigo glass.
            </p>
            <Link href="/about" className="bfo-creator" aria-label="Built by Arnav Khari, Solo Indie Developer">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className="bfo-creator-avatar"
                src="/developer-photo.jpg"
                alt="Arnav Khari"
                width={38}
                height={38}
              />
              <span className="bfo-creator-meta">
                <span className="bfo-creator-eyebrow">Built by</span>
                <span className="bfo-creator-name">Arnav Khari</span>
                <span className="bfo-creator-role">Solo Indie Developer</span>
              </span>
              <svg
                className="bfo-creator-arrow"
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="m9 18 6-6-6-6" />
              </svg>
            </Link>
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
              <li><Link href="/#whats-new">What&apos;s New</Link></li>
              <li><Link href="/#compare">Compare</Link></li>
              <li><Link href="/#developer">Developer</Link></li>
              <li><Link href="/#faq">FAQ</Link></li>
              <li><Link href="/#download">Download APK</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="bfo-h">About &amp; Legal</h3>
            <ul className="bfo-list">
              <li><Link href="/about">About</Link></li>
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
          <p>© {year} Mornix v1.0.2 · Built by Arnav Khari · All rights reserved.</p>
          <p>PhonePe Indus Appstore · Google Play Coming Soon · Zero ads.</p>
        </div>
      </div>
    </footer>
  )
}
