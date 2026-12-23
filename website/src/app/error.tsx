'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import Header from '@/components/Header'
import Footer from '@/components/Footer'

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('Application error:', error)
  }, [error])

  return (
    <>
      <Header />
      <style>{`
        .ber-root {
          position: relative;
          min-height: 82vh;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 120px 20px 96px;
          overflow: clip;
        }
        .ber-card {
          position: relative;
          width: 100%;
          max-width: 520px;
          border-radius: 28px;
          border: 1px solid var(--border-strong);
          background: var(--card-glass);
          backdrop-filter: blur(22px);
          -webkit-backdrop-filter: blur(22px);
          box-shadow: var(--shadow-card);
          padding: 44px 34px;
          text-align: center;
          overflow: hidden;
        }
        .ber-card::before {
          content: "";
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 3px;
          background: linear-gradient(90deg, var(--danger), var(--secondary));
        }
        .ber-icon {
          width: 68px;
          height: 68px;
          border-radius: 9999px;
          background: var(--danger-soft);
          border: 1px solid color-mix(in srgb, var(--danger) 40%, transparent);
          color: var(--danger);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 22px;
        }
        .ber-title {
          font-size: clamp(1.75rem, 4vw, 2.5rem);
          font-weight: 700;
          letter-spacing: -0.03em;
          color: var(--text);
          margin-bottom: 12px;
        }
        .ber-sub {
          color: var(--text-secondary);
          font-size: 15px;
          line-height: 1.65;
          max-width: 390px;
          margin: 0 auto 28px;
        }
        .ber-actions {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: center;
          gap: 12px;
        }
        @media (max-width: 520px) {
          .ber-card { padding: 32px 22px; }
          .ber-actions .bda-btn { width: 100%; }
        }
      `}</style>
      <main id="main-content" className="ber-root">
        <div className="ber-card">
          <div className="ber-icon" aria-hidden="true">
            <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="15" y1="9" x2="9" y2="15" />
              <line x1="9" y1="9" x2="15" y2="15" />
            </svg>
          </div>
          <h1 className="ber-title">Something went wrong</h1>
          <p className="ber-sub">
            We encountered an unexpected error. Please try again or return to the homepage.
          </p>
          <div className="ber-actions">
            <button type="button" onClick={reset} className="bda-btn bda-btn-primary">
              Try Again
            </button>
            <Link href="/" className="bda-btn bda-btn-ghost">
              Go Home
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </>
  )
}
