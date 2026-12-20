'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

const NAV_LINKS = [
  { href: '/#features', label: 'Features' },
  { href: '/#download', label: 'Download' },
  { href: '/privacy', label: 'Privacy' },
  { href: '/terms', label: 'Terms' },
]

export default function Header() {
  const pathname = usePathname()
  const [scrolled, setScrolled] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20)
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    handleScroll()
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  // Close mobile menu on route change
  useEffect(() => {
    setMobileMenuOpen(false)
  }, [pathname])

  // Close mobile menu on Escape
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
          z-index: 50;
          border-bottom: 1px solid transparent;
          background: transparent;
          transition: background 220ms ease, border-color 220ms ease, backdrop-filter 220ms ease;
          font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        }
        .bhd-elevated {
          background: rgba(6, 8, 15, 0.86);
          backdrop-filter: blur(18px);
          -webkit-backdrop-filter: blur(18px);
          border-bottom-color: rgba(255, 255, 255, 0.08);
        }
        .bhd-container {
          max-width: 1120px;
          margin: 0 auto;
          padding: 0 20px;
        }
        .bhd-bar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          height: 72px;
        }
        .bhd-brand {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          font-size: 18px;
          font-weight: 700;
          color: #ffffff;
          text-decoration: none;
          letter-spacing: -0.02em;
        }
        .bhd-desktop-nav {
          display: flex;
          align-items: center;
          gap: 28px;
        }
        .bhd-link {
          font-size: 14px;
          font-weight: 500;
          color: #94a3b8;
          text-decoration: none;
          transition: color 150ms ease;
        }
        .bhd-link:hover,
        .bhd-link.active {
          color: #ffffff;
        }
        .bhd-link.active {
          font-weight: 600;
        }
        .bhd-cta {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 9px 18px;
          border-radius: 12px;
          background: linear-gradient(90deg, #ff3b5c, #f43f5e);
          color: #ffffff;
          font-size: 13.5px;
          font-weight: 700;
          text-decoration: none;
          margin-left: 6px;
          transition: opacity 150ms ease, transform 150ms ease;
        }
        .bhd-cta:hover {
          opacity: 0.92;
          transform: translateY(-1px);
        }
        .bhd-menu-btn {
          display: none;
          align-items: center;
          justify-content: center;
          width: 40px;
          height: 40px;
          border-radius: 10px;
          border: 1px solid rgba(255, 255, 255, 0.1);
          background: rgba(255, 255, 255, 0.04);
          color: #f8fafc;
          cursor: pointer;
          transition: background 150ms ease, border-color 150ms ease;
        }
        .bhd-menu-btn:hover {
          background: rgba(255, 255, 255, 0.1);
          border-color: rgba(255, 255, 255, 0.2);
        }
        .bhd-mobile-menu {
          display: none;
          padding: 12px 0 20px;
          border-top: 1px solid rgba(255, 255, 255, 0.08);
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
          color: #cbd5e1;
          text-decoration: none;
          transition: background 150ms ease, color 150ms ease;
        }
        .bhd-mobile-link:hover,
        .bhd-mobile-link.active {
          background: rgba(255, 255, 255, 0.06);
          color: #ffffff;
        }
        .bhd-mobile-cta {
          margin-top: 8px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 12px 18px;
          border-radius: 12px;
          background: linear-gradient(90deg, #ff3b5c, #f43f5e);
          color: #ffffff;
          font-size: 14.5px;
          font-weight: 700;
          text-decoration: none;
        }
        .bhd-brand:focus-visible,
        .bhd-link:focus-visible,
        .bhd-cta:focus-visible,
        .bhd-menu-btn:focus-visible,
        .bhd-mobile-link:focus-visible,
        .bhd-mobile-cta:focus-visible {
          outline: 2px solid #22d3ee;
          outline-offset: 2px;
          border-radius: 8px;
        }
        @media (max-width: 900px) {
          .bhd-bar {
            height: 64px;
          }
          .bhd-desktop-nav {
            display: none;
          }
          .bhd-menu-btn {
            display: inline-flex;
          }
          .bhd-mobile-menu {
            display: block;
          }
        }
        @media print {
          .bhd-root {
            display: none !important;
          }
        }
      `}</style>

      <nav className="bhd-container" aria-label="Main navigation">
        <div className="bhd-bar">
          {/* Logo */}
          <Link href="/" className="bhd-brand" aria-label="ByDrop Alarm Home">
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

          {/* Desktop Navigation */}
          <div className="bhd-desktop-nav">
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
            <Link href="/#download" className="bhd-cta">
              Download
            </Link>
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            className="bhd-menu-btn"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-menu"
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
          >
            {mobileMenuOpen ? (
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            ) : (
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path d="M3 12h18M3 6h18M3 18h18" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </button>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div id="mobile-menu" className="bhd-mobile-menu">
            <div className="bhd-mobile-list">
              {NAV_LINKS.map((link) => {
                const isActive = pathname === link.href
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    aria-current={isActive ? 'page' : undefined}
                    className={`bhd-mobile-link ${isActive ? 'active' : ''}`}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    {link.label}
                  </Link>
                )
              })}
              <Link
                href="/#download"
                className="bhd-mobile-cta"
                onClick={() => setMobileMenuOpen(false)}
              >
                Download App
              </Link>
            </div>
          </div>
        )}
      </nav>
    </header>
  )
}