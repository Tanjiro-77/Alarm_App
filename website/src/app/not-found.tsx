import React from 'react'
import Link from 'next/link'
import Header from '@/components/Header'
import Footer from '@/components/Footer'

export default function NotFound() {
  return (
    <>
      <Header />

      <style>{`
        .bnf-root {
          position: relative;
          min-height: 82vh;
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--text);
          padding: 120px 20px 96px;
          overflow: clip;
        }
        .bnf-glow-1, .bnf-glow-2 {
          position: fixed;
          border-radius: 9999px;
          pointer-events: none;
          filter: blur(130px);
          z-index: 0;
        }
        .bnf-glow-1 {
          top: -150px;
          left: 50%;
          transform: translateX(-50%);
          width: 640px;
          height: 360px;
          background: var(--accent);
          opacity: 0.22;
        }
        .bnf-glow-2 {
          bottom: -140px;
          right: -120px;
          width: 400px;
          height: 400px;
          background: var(--accent-2);
          opacity: 0.2;
        }
        .bnf-card {
          position: relative;
          z-index: 1;
          width: 100%;
          max-width: 540px;
          border-radius: 28px;
          border: 1px solid var(--border-strong);
          background: var(--card-glass);
          backdrop-filter: blur(22px);
          -webkit-backdrop-filter: blur(22px);
          padding: 44px 36px;
          text-align: center;
          box-shadow: var(--shadow-card);
          overflow: hidden;
        }
        .bnf-card::before {
          content: "";
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 3px;
          background: var(--gradient-accent);
        }
        .bnf-icon-wrap {
          width: 68px;
          height: 68px;
          border-radius: 20px;
          border: 1px solid color-mix(in srgb, var(--accent) 40%, transparent);
          background: var(--accent-soft);
          color: var(--accent);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 20px;
        }
        .bnf-code {
          font-size: clamp(3.5rem, 8vw, 5.2rem);
          font-weight: 700;
          letter-spacing: -0.04em;
          line-height: 1;
          margin-bottom: 12px;
        }
        .bnf-title {
          font-size: clamp(1.4rem, 3vw, 1.85rem);
          font-weight: 700;
          letter-spacing: -0.02em;
          color: var(--text);
          margin-bottom: 12px;
        }
        .bnf-sub {
          font-size: 15.5px;
          line-height: 1.65;
          color: var(--text-secondary);
          margin: 0 auto 28px;
          max-width: 410px;
        }
        .bnf-actions {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: center;
          gap: 12px;
        }
        .bnf-links {
          margin-top: 26px;
          padding-top: 20px;
          border-top: 1px solid var(--border);
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 18px;
          font-size: 13px;
        }
        .bnf-link {
          color: var(--text-secondary);
          transition: color 150ms ease;
        }
        .bnf-link:hover {
          color: var(--accent);
        }
        @media (max-width: 520px) {
          .bnf-card { padding: 32px 22px; }
          .bnf-actions .bda-btn { width: 100%; }
        }
      `}</style>

      <main id="main-content" className="bnf-root">
        <div className="bnf-glow-1" aria-hidden="true" />
        <div className="bnf-glow-2" aria-hidden="true" />

        <section className="bnf-card" aria-labelledby="not-found-heading">
          <div className="bnf-icon-wrap" aria-hidden="true">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
          </div>

          <p className="bnf-code bda-text-gradient" aria-hidden="true">
            404
          </p>
          <h1 id="not-found-heading" className="bnf-title">
            Page Not Found
          </h1>
          <p className="bnf-sub">
            Sorry, we couldn&apos;t find the page you&apos;re looking for. It may have been moved
            or no longer exists.
          </p>

          <div className="bnf-actions">
            <Link href="/" className="bda-btn bda-btn-primary">
              Go Home
            </Link>
            <Link href="/#download" className="bda-btn bda-btn-ghost">
              Download App
            </Link>
          </div>

          <nav className="bnf-links" aria-label="Helpful links">
            <Link href="/privacy" className="bnf-link">Privacy Policy</Link>
            <span style={{ color: 'var(--text-muted)' }} aria-hidden="true">•</span>
            <Link href="/terms" className="bnf-link">Terms of Service</Link>
          </nav>
        </section>
      </main>

      <Footer />
    </>
  )
}
