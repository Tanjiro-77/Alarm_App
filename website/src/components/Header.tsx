'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import ThemeSwitcher from './ThemeSwitcher'

const NAV_LINKS = [
  { href: '/#features', label: 'Features' },
  { href: '/#whats-new', label: "What's New" },
  { href: '/#compare', label: 'Compare' },
  { href: '/#faq', label: 'FAQ' },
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
    <header
      className={`bhd-root ${isElevated ? 'bhd-elevated' : ''} ${mobileMenuOpen ? 'bhd-menu-open' : ''}`}
    >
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
          position: relative;
          overflow: hidden;
          max-width: 1240px;
          margin: 0 auto;
          padding: 0 16px;
          border-radius: 9999px;
          border: 1px solid var(--border-refract);
          border-top-color: var(--rim);
          background: var(--glass-sheen), color-mix(in srgb, var(--header-bg) 56%, transparent);
          backdrop-filter: blur(20px) saturate(165%);
          -webkit-backdrop-filter: blur(20px) saturate(165%);
          box-shadow:
            inset 0 1px 0 var(--rim-strong),
            var(--glass-inner-shadow),
            0 14px 36px -20px rgba(2, 5, 14, 0.48);
          transition:
            background 240ms ease,
            border-color 240ms ease,
            border-radius 240ms ease,
            box-shadow 240ms ease,
            backdrop-filter 240ms ease;
        }
        .bhd-shell::before {
          content: "";
          position: absolute;
          top: 0;
          left: 8%;
          right: 8%;
          height: 1px;
          background: linear-gradient(90deg, transparent, var(--rim-strong) 32%, var(--rim-strong) 68%, transparent);
          opacity: 0.78;
          pointer-events: none;
        }
        .bhd-elevated .bhd-shell {
          background: var(--glass-sheen), var(--header-bg);
          backdrop-filter: blur(28px) saturate(185%);
          -webkit-backdrop-filter: blur(28px) saturate(185%);
          border-color: var(--border-refract);
          border-top-color: var(--rim-strong);
          box-shadow:
            inset 0 1px 0 var(--rim-strong),
            inset 1px 0 0 color-mix(in srgb, var(--rim) 52%, transparent),
            var(--glass-inner-shadow),
            0 24px 56px -22px rgba(2, 5, 14, 0.68),
            0 0 42px -24px var(--accent-glow);
        }
        .bhd-menu-open .bhd-shell {
          border-radius: 26px;
        }
        [data-theme="daylight"] .bhd-shell {
          box-shadow:
            inset 0 1px 0 var(--rim-strong),
            var(--glass-inner-shadow),
            0 12px 32px -18px rgba(15, 23, 42, 0.14);
        }
        [data-theme="daylight"] .bhd-elevated .bhd-shell {
          box-shadow:
            inset 0 1px 0 var(--rim-strong),
            inset 1px 0 0 rgba(255, 255, 255, 0.8),
            var(--glass-inner-shadow),
            0 20px 46px -22px rgba(15, 23, 42, 0.2),
            0 0 36px -24px var(--accent-glow);
        }
        .bhd-bar {
          position: relative;
          z-index: 1;
          display: flex;
          align-items: center;
          justify-content: space-between;
          height: 58px;
          gap: 10px;
        }
        .bhd-brand {
          display: inline-flex;
          align-items: center;
          gap: 9px;
          font-size: 17px;
          font-weight: 700;
          color: var(--text);
          letter-spacing: -0.025em;
          flex-shrink: 0;
          white-space: nowrap;
        }
        .bhd-version-badge {
          display: inline-flex;
          align-items: center;
          padding: 2px 7px;
          border-radius: 9999px;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 0.04em;
          line-height: 1.3;
          color: var(--accent);
          background: var(--accent-soft);
          border: 1px solid color-mix(in srgb, var(--accent) 44%, var(--border-refract));
          box-shadow:
            inset 0 1px 0 var(--rim-strong),
            0 0 14px -4px var(--accent-glow);
          white-space: nowrap;
          flex-shrink: 0;
        }
        [data-theme="daylight"] .bhd-version-badge {
          color: color-mix(in srgb, var(--accent) 88%, #0f172a);
          box-shadow:
            inset 0 1px 0 var(--rim-strong),
            0 0 10px -4px var(--accent-glow);
        }
        .bhd-brand-mark {
          width: 34px;
          height: 34px;
          border-radius: 11px;
          background: #0B0E17;
          border: 1px solid var(--border-refract);
          border-top-color: var(--rim-strong);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          box-shadow:
            inset 0 1px 0 var(--rim-strong),
            0 8px 20px -8px var(--accent-glow);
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
          flex-wrap: nowrap;
          gap: 2px;
          padding: 3px;
          border-radius: 9999px;
          border: 1px solid var(--border-refract);
          background: color-mix(in srgb, var(--surface-sunken) 82%, transparent);
          box-shadow:
            inset 0 1px 2px rgba(0, 0, 0, 0.16),
            inset 0 -1px 0 color-mix(in srgb, var(--rim) 36%, transparent);
          min-width: 0;
        }
        [data-theme="daylight"] .bhd-nav {
          background: rgba(15, 23, 42, 0.045);
          box-shadow:
            inset 0 1px 2px rgba(15, 23, 42, 0.06),
            inset 0 -1px 0 rgba(255, 255, 255, 0.9);
        }
        .bhd-link {
          position: relative;
          font-size: 12.75px;
          font-weight: 500;
          color: var(--text-secondary);
          padding: 6px 11px;
          border-radius: 9999px;
          border: 1px solid transparent;
          white-space: nowrap;
          flex-shrink: 0;
          transition:
            color 160ms ease,
            background 180ms ease,
            border-color 180ms ease,
            box-shadow 180ms ease;
        }
        .bhd-link:hover {
          color: var(--text);
          background: color-mix(in srgb, var(--text) 7%, transparent);
        }
        .bhd-link.active {
          color: var(--text);
          font-weight: 600;
          background: var(--glass-sheen), var(--accent-soft);
          border-color: color-mix(in srgb, var(--accent) 44%, var(--border-refract));
          border-top-color: var(--rim-strong);
          box-shadow:
            inset 0 1px 0 var(--rim-strong),
            var(--glass-inner-shadow),
            0 0 18px -6px var(--accent-glow);
        }
        .bhd-link.active::after {
          content: "";
          position: absolute;
          left: 50%;
          bottom: 3px;
          transform: translateX(-50%);
          width: 14px;
          height: 2px;
          border-radius: 9999px;
          background: var(--gradient-accent);
          box-shadow: 0 0 8px var(--accent-glow);
        }
        .bhd-actions {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-shrink: 0;
        }
        .bhd-dl {
          padding: 8px 15px;
          font-size: 12.75px;
        }
        .bhd-menu-btn {
          display: none;
          align-items: center;
          justify-content: center;
          width: 38px;
          height: 38px;
          border-radius: 12px;
          border: 1px solid var(--border-refract);
          border-top-color: var(--rim-strong);
          background: var(--glass-sheen), var(--card-glass-elevated);
          box-shadow:
            inset 0 1px 0 var(--rim-strong),
            var(--glass-inner-shadow),
            0 8px 18px -12px rgba(2, 5, 14, 0.48);
          color: var(--text);
          cursor: pointer;
          transition: transform 160ms ease, border-color 160ms ease, background 160ms ease;
        }
        .bhd-menu-btn:hover {
          border-color: color-mix(in srgb, var(--accent) 48%, var(--border-refract));
        }
        .bhd-menu-btn:active {
          transform: scale(0.95);
        }
        .bhd-mobile {
          position: relative;
          z-index: 1;
          display: none;
          padding: 12px 0 18px;
          border-top: 1px solid var(--border-refract);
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
          border: 1px solid transparent;
          font-size: 14.5px;
          font-weight: 500;
          color: var(--text-secondary);
          transition: background 160ms ease, color 160ms ease, border-color 160ms ease, box-shadow 160ms ease;
        }
        .bhd-mobile-link:hover {
          background: color-mix(in srgb, var(--text) 6%, transparent);
          color: var(--text);
        }
        .bhd-mobile-link.active {
          background: var(--glass-sheen), var(--accent-soft);
          border-color: color-mix(in srgb, var(--accent) 40%, var(--border-refract));
          box-shadow: inset 0 1px 0 var(--rim-strong), 0 0 16px -8px var(--accent-glow);
          color: var(--text);
          font-weight: 600;
        }
        .bhd-mobile-row {
          margin-top: 10px;
          padding-top: 12px;
          border-top: 1px solid var(--border-refract);
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
        }
        @supports not (backdrop-filter: blur(1px)) {
          .bhd-shell,
          .bhd-elevated .bhd-shell {
            background: var(--card);
          }
        }
        @media (max-width: 1160px) {
          .bhd-link {
            font-size: 12.25px;
            padding: 6px 9px;
          }
          .bhd-dl {
            padding: 8px 13px;
            font-size: 12.25px;
          }
          .bhd-brand {
            font-size: 16px;
            gap: 8px;
          }
        }
        @media (max-width: 1023px) {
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
          .bhd-version-badge { font-size: 9.5px; padding: 2px 6px; }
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
            <span className="bhd-version-badge tabular-nums">v1.0.2</span>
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
