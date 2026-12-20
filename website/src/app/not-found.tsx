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
          min-height: 78vh;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #06080f;
          color: #e2e8f0;
          padding: 120px 20px 96px;
          overflow: clip;
          font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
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
          background: rgba(99, 102, 241, 0.16);
        }
        .bnf-glow-2 {
          bottom: -140px;
          right: -120px;
          width: 380px;
          height: 380px;
          background: rgba(255, 59, 92, 0.12);
        }
        .bnf-card {
          position: relative;
          z-index: 1;
          width: 100%;
          max-width: 540px;
          border-radius: 28px;
          border: 1px solid rgba(255, 255, 255, 0.09);
          background: linear-gradient(180deg, rgba(255, 255, 255, 0.045), rgba(255, 255, 255, 0.015));
          backdrop-filter: blur(20px);
          padding: 44px 36px;
          text-align: center;
          box-shadow: 0 24px 80px -24px rgba(0, 0, 0, 0.75);
        }
        .bnf-icon-wrap {
          width: 68px;
          height: 68px;
          border-radius: 20px;
          border: 1px solid rgba(129, 140, 248, 0.3);
          background: rgba(99, 102, 241, 0.14);
          color: #a5b4fc;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 20px;
        }
        .bnf-code {
          font-size: clamp(3.5rem, 8vw, 5rem);
          font-weight: 800;
          letter-spacing: -0.04em;
          line-height: 1;
          margin: 0 0 12px;
          background: linear-gradient(90deg, #ff4d79, #818cf8, #22d3ee);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }
        .bnf-title {
          font-size: clamp(1.4rem, 3vw, 1.85rem);
          font-weight: 700;
          letter-spacing: -0.02em;
          color: #ffffff;
          margin: 0 0 12px;
        }
        .bnf-sub {
          font-size: 15.5px;
          line-height: 1.65;
          color: #94a3b8;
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
        .bnf-btn-primary {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          min-width: 156px;
          padding: 12px 22px;
          border-radius: 14px;
          background: linear-gradient(90deg, #ff3b5c, #f43f5e);
          color: #ffffff;
          font-size: 14px;
          font-weight: 700;
          text-decoration: none;
          transition: opacity 150ms ease, transform 150ms ease;
        }
        .bnf-btn-primary:hover {
          opacity: 0.92;
          transform: translateY(-1px);
        }
        .bnf-btn-secondary {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          min-width: 156px;
          padding: 12px 22px;
          border-radius: 14px;
          border: 1px solid rgba(255, 255, 255, 0.14);
          background: rgba(255, 255, 255, 0.04);
          color: #e2e8f0;
          font-size: 14px;
          font-weight: 600;
          text-decoration: none;
          transition: background 150ms ease, border-color 150ms ease;
        }
        .bnf-btn-secondary:hover {
          background: rgba(255, 255, 255, 0.1);
          border-color: rgba(255, 255, 255, 0.24);
          color: #ffffff;
        }
        .bnf-links {
          margin-top: 26px;
          padding-top: 20px;
          border-top: 1px solid rgba(255, 255, 255, 0.08);
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 18px;
          font-size: 13px;
        }
        .bnf-link {
          color: #94a3b8;
          text-decoration: none;
          transition: color 150ms ease;
        }
        .bnf-link:hover {
          color: #67e8f9;
        }
        .bnf-btn-primary:focus-visible,
        .bnf-btn-secondary:focus-visible,
        .bnf-link:focus-visible {
          outline: 2px solid #22d3ee;
          outline-offset: 2px;
        }
        @media (max-width: 520px) {
          .bnf-card {
            padding: 32px 22px;
          }
          .bnf-btn-primary,
          .bnf-btn-secondary {
            width: 100%;
          }
        }
      `}</style>

      <main id="main-content" className="bnf-root">
        <div className="bnf-glow-1" aria-hidden="true" />
        <div className="bnf-glow-2" aria-hidden="true" />

        <section className="bnf-card" aria-labelledby="not-found-heading">
          <div className="bnf-icon-wrap" aria-hidden="true">
            <svg
              width="32"
              height="32"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
          </div>

          <p className="bnf-code" aria-hidden="true">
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
            <Link href="/" className="bnf-btn-primary">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M19 12H5M12 19l-7-7 7-7" />
              </svg>
              Go Home
            </Link>
            <Link href="/#download" className="bnf-btn-secondary">
              Download App
            </Link>
          </div>

          <nav className="bnf-links" aria-label="Helpful links">
            <Link href="/privacy" className="bnf-link">
              Privacy Policy
            </Link>
            <span style={{ color: '#334155' }} aria-hidden="true">
              •
            </span>
            <Link href="/terms" className="bnf-link">
              Terms of Service
            </Link>
          </nav>
        </section>
      </main>

      <Footer />
    </>
  )
}