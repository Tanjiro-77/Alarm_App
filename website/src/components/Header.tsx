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
          max-width: 1180px;
          margin: 0 auto;
          padding: 0 20px;
          border-radius: 9999px;
          border: 1px solid transparent;
          background: transparent;
          transition: background 240ms ease, border-color 240ms ease, box-shadow 240ms ease, backdrop-filter 240ms ease;
        }
        .bhd-elevated .bhd-shell {
          background: var(--header-bg);
          backdrop-filter: blur(22px) saturate(180%);
          -webkit-backdrop-filter: blur(22px) saturate(180%);
          border-color: var(--border-strong);
          border-radius: 26px;
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 18px 42px -20px rgba(0, 0, 0, 0.72);
        }
        .bhd-bar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          height: 60px;
          gap: 16px;
        }
        .bhd-brand {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          font-size: 17.5px;
          font-weight: 700;
          color: var(--text);
          letter-spacing: -0.02em;
        }
        .bhd-brand-mark {
          width: 32px;
          height: 32px;
          border-radius: 10px;
          background: #040713;
          border: 1px solid rgba(255, 255, 255, 0.14);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          box-shadow: 0 6px 18px -6px var(--accent-glow);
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
          gap: 24px;
        }
        .bhd-link {
          position: relative;
          font-size: 14px;
          font-weight: 500;
          color: var(--text-secondary);
          transition: color 150ms ease;
          padding: 4px 0;
        }
        .bhd-link::after {
          content: "";
          position: absolute;
          left: 0;
          bottom: -2px;
          width: 100%;
          height: 2px;
          border-radius: 2px;
          background: var(--gradient-accent);
          transform: scaleX(0);
          transform-origin: right;
          transition: transform 240ms cubic-bezier(0.22, 1, 0.36, 1);
        }
        .bhd-link:hover,
        .bhd-link.active {
          color: var(--text);
        }
        .bhd-link:hover::after,
        .bhd-link.active::after {
          transform: scaleX(1);
          transform-origin: left;
        }
        .bhd-actions {
          display: flex;
          align-items: center;
          gap: 12px;
        }
        .bhd-dl {
          padding: 9px 18px;
          font-size: 13.5px;
        }
        .bhd-menu-btn {
          display: none;
          align-items: center;
          justify-content: center;
          width: 40px;
          height: 40px;
          border-radius: 12px;
          border: 1px solid var(--border-strong);
          background: var(--card);
          color: var(--text);
          cursor: pointer;
        }
        .bhd-mobile {
          display: none;
          padding: 12px 0 22px;
          border-top: 1px solid var(--border);
        }
        .bhd-mobile-list {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }
        .bhd-mobile-link {
          display: block;
          padding: 11px 14px;
          border-radius: 12px;
          font-size: 15px;
          font-weight: 500;
          color: var(--text-secondary);
        }
        .bhd-mobile-link:hover,
        .bhd-mobile-link.active {
          background: var(--accent-soft);
          color: var(--text);
        }
        .bhd-mobile-row {
          margin-top: 12px;
          padding-top: 12px;
          border-top: 1px solid var(--border);
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }
        @media (max-width: 900px) {
          .bhd-bar { height: 64px; }
          .bhd-nav,
          .bhd-actions { display: none; }
          .bhd-menu-btn { display: inline-flex; }
          .bhd-mobile { display: block; }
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
              <img src="/logo.png" alt="" width={32} height={32} />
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
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 6 6 18M6 6l12 12" strokeLinecap="round" />
              </svg>
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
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
                  {link.label}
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
