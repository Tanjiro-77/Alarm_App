'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import ThemeSwitcher from './ThemeSwitcher'

const NAV_LINKS = [
  { href: '/#features', label: 'Features' },
  { href: '/#compare', label: 'Compare' },
  { href: '/#download', label: 'Download' },
  { href: '/about', label: 'About' },
  { href: '/privacy', label: 'Privacy' },
]

export default function Header() {
  const pathname = usePathname()
  const [scrolled, setScrolled] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 18)
    window.addEventListener('scroll', handleScroll, { passive: true })
    handleScroll()
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  useEffect(() => {
    setMobileMenuOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!mobileMenuOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [mobileMenuOpen])

  const isElevated = scrolled || mobileMenuOpen

  return (
    <header className={`bhd-root ${isElevated ? 'bhd-elevated' : ''}`}>
      <style>{`
        .bhd-root {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          z-index: 60;
          padding: 12px 16px 0;
          transition: padding 220ms ease;
        }
        .bhd-shell {
          max-width: 1200px;
          margin: 0 auto;
          padding: 0 18px;
          border-radius: 9999px;
          border: 1px solid color-mix(in srgb, var(--border) 60%, transparent);
          background: color-mix(in srgb, var(--header-bg) 52%, transparent);
          backdrop-filter: blur(14px) saturate(140%);
          -webkit-backdrop-filter: blur(14px) saturate(140%);
          box-shadow: inset 0 1px 0 color-mix(in srgb, var(--rim) 55%, transparent);
          transition:
            background 240ms ease,
            border-color 240ms ease,
            border-radius 240ms ease,
            box-shadow 240ms ease,
            backdrop-filter 240ms ease;
        }
        .bhd-elevated .bhd-shell {
          background: var(--header-bg);
          backdrop-filter: blur(24px) saturate(175%);
          -webkit-backdrop-filter: blur(24px) saturate(175%);
          border-color: var(--border-strong);
          border-radius: 24px;
          box-shadow:
            inset 0 1px 0 var(--rim),
            0 20px 48px -22px rgba(2, 5, 14, 0.78),
            0 0 36px -22px var(--accent-glow);
        }
        .bhd-bar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          height: 58px;
          gap: 14px;
        }
        .bhd-brand {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          font-size: 17.5px;
          font-weight: 700;
          color: var(--text);
          letter-spacing: -0.025em;
          flex-shrink: 0;
        }
        .bhd-brand-mark {
          width: 34px;
          height: 34px;
          border-radius: 11px;
          background: #0B0E17;
          border: 1px solid var(--rim);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          box-shadow: 0 8px 20px -8px var(--accent-glow);
          flex-shrink: 0;
        }
        .bhd-brand-mark img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
        }
        .bhd-nav {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 4px;
          border-radius: 9999px;
          border: 1px solid var(--border);
          background: color-mix(in srgb, var(--surface-sunken) 65%, transparent);
        }
        .bhd-link {
          position: relative;
          font-size: 13.5px;
          font-weight: 500;
          color: var(--text-secondary);
          padding: 6px 14px;
          border-radius: 9999px;
          transition: color 160ms ease, background 180ms ease;
        }
        .bhd-link:hover {
          color: var(--text);
          background: color-mix(in srgb, var(--text) 7%, transparent);
        }
        .bhd-link.active {
          color: var(--text);
          background: var(--accent-soft);
          box-shadow: inset 0 1px 0 var(--rim);
        }
        .bhd-actions {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-shrink: 0;
        }
        .bhd-dl {
          padding: 9px 18px;
          font-size: 13px;
        }
        .bhd-menu-btn {
          display: none;
          align-items: center;
          justify-content: center;
          width: 38px;
          height: 38px;
          border-radius: 12px;
          border: 1px solid var(--border-strong);
          background: var(--card-glass);
          box-shadow: inset 0 1px 0 var(--rim);
          color: var(--text);
          cursor: pointer;
        }
        .bhd-mobile {
          display: none;
          padding: 12px 0 18px;
          border-top: 1px solid var(--border);
        }
        .bhd-mobile-list {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }
        .bhd-mobile-link {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 11px 14px;
          border-radius: 14px;
          font-size: 14.5px;
          font-weight: 500;
          color: var(--text-secondary);
          transition: background 160ms ease, color 160ms ease;
        }
        .bhd-mobile-link:hover,
        .bhd-mobile-link.active {
          background: var(--accent-soft);
          color: var(--text);
        }
        .bhd-mobile-row {
          margin-top: 10px;
          padding-top: 12px;
          border-top: 1px solid var(--border);
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
        }
        @media (max-width: 980px) {
          .bhd-bar { height: 56px; }
          .bhd-nav,
          .bhd-actions { display: none; }
          .bhd-menu-btn { display: inline-flex; }
          .bhd-mobile { display: block; }
        }
        @media (max-width: 480px) {
          .bhd-root { padding: 10px 12px 0; }
          .bhd-shell { padding: 0 14px; }
          .bhd-brand { font-size: 16px; }
          .bhd-brand-mark { width: 30px; height: 30px; border-radius: 9px; }
        }
        @media print {
          .bhd-root { display: none !important; }
        }
      `}</style>

      <nav className="bhd-shell" aria-label="Main navigation">
        <div className="bhd-bar">
          <Link href="/" className="bhd-brand" aria-label="Mornix Home">
            <span className="bhd-brand-mark" aria-hidden="true">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.png" alt="" width={34} height={34} />
            </span>
            <span>Mornix</span>
          </Link>

          <div className="bhd-nav">
            {NAV_LINKS.map((link) => {
              const isActive = pathname === link.href
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={isActive ? 'page' : undefined}
                  className={`bhd-link ${isActive ? 'active' : ''}`}
                >
                  {link.label}
                </Link>
              )
            })}
          </div>

          <div className="bhd-actions">
            <ThemeSwitcher compact />
            <Link href="/#download" className="bda-btn bda-btn-primary bhd-dl">
              Get App
            </Link>
          </div>

          <button
            type="button"
            className="bhd-menu-btn"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-menu"
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
          >
            {mobileMenuOpen ? (
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                <path d="M18 6 6 18M6 6l12 12" strokeLinecap="round" />
              </svg>
            ) : (
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
              </svg>
            )}
          </button>
        </div>

        {mobileMenuOpen && (
          <div id="mobile-menu" className="bhd-mobile">
            <div className="bhd-mobile-list">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`bhd-mobile-link ${pathname === link.href ? 'active' : ''}`}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <span>{link.label}</span>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" opacity="0.45" aria-hidden="true">
                    <path d="m9 18 6-6-6-6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </Link>
              ))}
              <div className="bhd-mobile-row">
                <ThemeSwitcher compact />
                <Link
                  href="/#download"
                  className="bda-btn bda-btn-primary bhd-dl"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Download
                </Link>
              </div>
            </div>
          </div>
        )}
      </nav>
    </header>
  )
}
