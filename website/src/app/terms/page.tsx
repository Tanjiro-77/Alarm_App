'use client'

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Header from '@/components/Header'
import Footer from '@/components/Footer'

const LAST_UPDATED = 'December 29, 2026 · v1.0.2'
const LEGAL_EMAIL = 'arnavkhari.77@gmail.com'

interface TocSection {
  id: string
  number: string
  title: string
  keywords: string
}

const SECTIONS: TocSection[] = [
  {
    id: 'acceptance',
    number: '01',
    title: 'Acceptance of Terms',
    keywords: 'agree download use app terms of service acceptance',
  },
  {
    id: 'license',
    number: '02',
    title: 'License',
    keywords: 'limited non-exclusive non-transferable revocable personal non-commercial devices',
  },
  {
    id: 'restrictions',
    number: '03',
    title: 'Restrictions',
    keywords: 'reverse engineer decompile disassemble modify derivative distribute sell illegal notices',
  },
  {
    id: 'alarm-reliability',
    number: '04',
    title: 'Alarm Reliability Disclaimer',
    keywords: 'important reliability doze battery optimization power off dead crashes notification permissions timezone dst backup critical wake-up',
  },
  {
    id: 'health-safety',
    number: '05',
    title: 'Health, Safety & Emergency Stop',
    keywords: 'motion sensors shake dismiss walk steps photo spot smart-alarm emergency stop 3-second hold medical device diagnosis treatment sleep disorders open-meteo weather',
  },
  {
    id: 'intellectual-property',
    number: '06',
    title: 'Intellectual Property',
    keywords: 'copyright trademark code design graphics built-in sounds licensed custom imported sounds property',
  },
  {
    id: 'no-warranty',
    number: '07',
    title: 'No Warranty',
    keywords: 'as is as available warranties merchantability fitness non-infringement',
  },
  {
    id: 'limitation-of-liability',
    number: '08',
    title: 'Limitation of Liability',
    keywords: 'damages indirect incidental special consequential punitive loss profits data',
  },
  {
    id: 'indemnification',
    number: '09',
    title: 'Indemnification',
    keywords: 'indemnify hold harmless claims damages expenses violation law',
  },
  {
    id: 'governing-law',
    number: '10',
    title: 'Governing Law',
    keywords: 'jurisdiction developer conflict of law principles',
  },
  {
    id: 'changes-to-terms',
    number: '11',
    title: 'Changes to Terms',
    keywords: 'modify update posted app continued use acceptance',
  },
  {
    id: 'contact',
    number: '12',
    title: 'Contact',
    keywords: 'email legal questions support contact',
  },
]

const RESTRICTION_ITEMS: string[] = [
  'Reverse engineer, decompile, or disassemble the App',
  'Modify, adapt, or create derivative works based on the App',
  'Distribute, sublicense, lease, or sell the App',
  'Use the App for any illegal or unauthorized purpose',
  'Remove any proprietary notices from the App',
]

const RELIABILITY_FACTORS: string[] = [
  'Operating system restrictions (Doze mode, battery optimization)',
  'Device power state (powered off, dead battery)',
  'System updates or crashes',
  'Notification permission changes',
  'Time zone or daylight saving changes',
]

export default function TermsPage() {
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [activeSection, setActiveSection] = useState<string>('acceptance')
  const [scrollProgress, setScrollProgress] = useState<number>(0)
  const [mobileTocOpen, setMobileTocOpen] = useState<boolean>(false)
  const [toast, setToast] = useState<string | null>(null)
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const pendingScrollRef = useRef<string | null>(null)

  const showToast = useCallback((message: string) => {
    setToast(message)
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current)
    }
    toastTimerRef.current = setTimeout(() => {
      setToast(null)
    }, 2600)
  }, [])

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current)
      }
    }
  }, [])

  useEffect(() => {
    const handleScroll = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight
      const progress =
        docHeight > 0 ? Math.min(100, Math.max(0, (window.scrollY / docHeight) * 100)) : 0
      setScrollProgress(progress)

      const offset = 150
      let current = SECTIONS[0].id
      for (const sec of SECTIONS) {
        const el = document.getElementById(sec.id)
        if (el) {
          const top = el.getBoundingClientRect().top
          if (top <= offset) {
            current = sec.id
          }
        }
      }
      setActiveSection(current)
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    handleScroll()
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const visibleSectionIds = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return new Set<string>(SECTIONS.map((s) => s.id))
    return new Set<string>(
      SECTIONS.filter(
        (s) =>
          s.title.toLowerCase().includes(q) ||
          s.keywords.toLowerCase().includes(q) ||
          s.number.includes(q)
      ).map((s) => s.id)
    )
  }, [searchQuery])

  const isSectionVisible = (id: string): boolean => visibleSectionIds.has(id)

  const scrollElementIntoView = useCallback((id: string) => {
    const el = document.getElementById(id)
    if (!el) return
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const y = el.getBoundingClientRect().top + window.scrollY - 100
    window.scrollTo({ top: y, behavior: prefersReduced ? 'auto' : 'smooth' })
    setActiveSection(id)
    setMobileTocOpen(false)
  }, [])

  useEffect(() => {
    if (pendingScrollRef.current && visibleSectionIds.has(pendingScrollRef.current)) {
      const targetId = pendingScrollRef.current
      pendingScrollRef.current = null
      requestAnimationFrame(() => scrollElementIntoView(targetId))
    }
  }, [visibleSectionIds, scrollElementIntoView])

  const scrollToSection = (id: string) => {
    if (!visibleSectionIds.has(id)) {
      pendingScrollRef.current = id
      setSearchQuery('')
      return
    }
    scrollElementIntoView(id)
  }

  const copyToClipboard = async (text: string, successMsg: string) => {
    try {
      await navigator.clipboard.writeText(text)
      showToast(successMsg)
    } catch {
      showToast('Could not copy to clipboard')
    }
  }

  return (
    <>
      <Header />

      <style>{`
        .bp-progress-track {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          height: 3px;
          z-index: 9999;
          pointer-events: none;
        }
        .bp-progress-bar {
          height: 100%;
          background: var(--gradient-accent-wide);
          transition: width 120ms ease-out;
        }
        .bp-root {
          position: relative;
          min-height: 100vh;
          background: var(--bg);
          color: var(--text);
          padding: 112px 20px 96px;
          overflow-x: clip;
        }
        .bp-glow-1, .bp-glow-2, .bp-glow-3 {
          position: fixed;
          border-radius: 9999px;
          pointer-events: none;
          filter: blur(130px);
          z-index: 0;
        }
        .bp-glow-1 {
          top: -180px;
          left: 50%;
          transform: translateX(-50%);
          width: 780px;
          height: 420px;
          background: var(--accent);
          opacity: 0.18;
        }
        .bp-glow-2 {
          top: 35%;
          right: -180px;
          width: 380px;
          height: 380px;
          background: var(--accent-2);
          opacity: 0.16;
        }
        .bp-glow-3 {
          bottom: -120px;
          left: -160px;
          width: 380px;
          height: 380px;
          background: var(--secondary);
          opacity: 0.1;
        }
        .bp-container {
          position: relative;
          z-index: 1;
          max-width: 1120px;
          margin: 0 auto;
        }
        .bp-hero {
          border-radius: 28px;
          border: 1px solid var(--border-strong);
          background: var(--card-glass);
          backdrop-filter: blur(22px);
          -webkit-backdrop-filter: blur(22px);
          padding: 40px;
          margin-bottom: 40px;
          box-shadow: var(--shadow-card);
        }
        .bp-hero-top {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          margin-bottom: 24px;
        }
        .bp-pill {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 6px 14px;
          border-radius: 9999px;
          border: 1px solid rgba(129, 140, 248, 0.35);
          background: rgba(99, 102, 241, 0.14);
          color: #c7d2fe;
          font-size: 12px;
          font-weight: 600;
          letter-spacing: 0.03em;
        }
        .bp-dot {
          width: 8px;
          height: 8px;
          border-radius: 9999px;
          background: #818cf8;
          box-shadow: 0 0 10px #818cf8;
        }
        .bp-actions {
          display: flex;
          align-items: center;
          gap: 10px;
        }
        .bp-btn {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 8px 14px;
          border-radius: 12px;
          border: 1px solid var(--border-strong);
          background: var(--card);
          color: var(--text-secondary);
          font-size: 13px;
          font-weight: 500;
          cursor: pointer;
          transition: all 150ms ease;
        }
        .bp-btn:hover {
          background: var(--accent-soft);
          color: var(--text);
          border-color: var(--accent);
        }
        .bp-btn:focus-visible,
        .bp-toc-item:focus-visible,
        .bp-cta-primary:focus-visible,
        .bp-search-clear:focus-visible {
          outline: 2px solid #22d3ee;
          outline-offset: 2px;
        }
        .bp-title {
          font-size: clamp(2.25rem, 5vw, 3.75rem);
          font-weight: 700;
          letter-spacing: -0.03em;
          line-height: 1.1;
          color: var(--text);
          margin: 0 0 16px;
        }
        .bp-title-grad {
          background: var(--gradient-accent-wide);
          -webkit-background-clip: text;
          background-clip: text;
          -webkit-text-fill-color: transparent;
        }
        .bp-subtitle {
          max-width: 680px;
          font-size: 17px;
          line-height: 1.65;
          color: var(--text-secondary);
          margin: 0 0 28px;
        }
        .bp-stats {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 14px;
          margin-bottom: 28px;
        }
        .bp-stat-card {
          border-radius: 16px;
          border: 1px solid var(--border);
          background: var(--surface-sunken);
          padding: 16px 18px;
        }
        .bp-stat-label {
          font-size: 11px;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          color: var(--text-muted);
          margin: 0 0 6px;
          font-weight: 600;
        }
        .bp-stat-val {
          font-size: 15px;
          font-weight: 700;
          color: var(--text);
          margin: 0;
        }
        .bp-search-wrap {
          position: relative;
          max-width: 560px;
        }
        .bp-search-icon {
          position: absolute;
          left: 16px;
          top: 50%;
          transform: translateY(-50%);
          color: #64748b;
          pointer-events: none;
        }
        .bp-search-input {
          width: 100%;
          box-sizing: border-box;
          border-radius: 16px;
          border: 1px solid var(--border-strong);
          background: var(--surface-sunken);
          color: var(--text);
          font-size: 14px;
          padding: 13px 40px 13px 44px;
          outline: none;
          transition: border-color 150ms ease, box-shadow 150ms ease;
        }
        .bp-search-input::placeholder {
          color: var(--text-muted);
        }
        .bp-search-input:focus {
          border-color: var(--accent);
          box-shadow: 0 0 0 3px var(--accent-soft);
        }
        .bp-search-clear {
          position: absolute;
          right: 12px;
          top: 50%;
          transform: translateY(-50%);
          background: transparent;
          border: none;
          color: #94a3b8;
          cursor: pointer;
          font-size: 14px;
          padding: 4px 6px;
          border-radius: 6px;
        }
        .bp-layout {
          display: grid;
          grid-template-columns: 270px minmax(0, 1fr);
          gap: 36px;
          align-items: start;
        }
        .bp-toc {
          position: sticky;
          top: 96px;
          border-radius: 20px;
          border: 1px solid var(--border-strong);
          background: var(--card-glass);
          backdrop-filter: blur(18px);
          -webkit-backdrop-filter: blur(18px);
          box-shadow: var(--shadow-card);
          padding: 16px;
        }
        .bp-toc-title {
          font-size: 11px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.1em;
          color: #64748b;
          padding: 0 10px 12px;
          margin: 0;
        }
        .bp-toc-list {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }
        .bp-toc-item {
          display: flex;
          align-items: center;
          gap: 10px;
          width: 100%;
          text-align: left;
          padding: 8px 12px;
          border-radius: 12px;
          border: 1px solid transparent;
          background: transparent;
          color: #94a3b8;
          font-size: 13px;
          cursor: pointer;
          transition: all 150ms ease;
        }
        .bp-toc-item:hover {
          background: rgba(255, 255, 255, 0.05);
          color: #f1f5f9;
        }
        .bp-toc-item.active {
          background: var(--accent-soft);
          border-color: color-mix(in srgb, var(--accent) 42%, transparent);
          color: var(--text);
          font-weight: 600;
        }
        .bp-toc-item.dimmed {
          opacity: 0.4;
        }
        .bp-toc-num {
          font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
          font-size: 12px;
          color: var(--text-muted);
        }
        .bp-toc-item.active .bp-toc-num {
          color: var(--accent);
        }
        .bp-mobile-toc {
          display: none;
          margin-bottom: 24px;
        }
        .bp-sections {
          display: flex;
          flex-direction: column;
          gap: 24px;
        }
        .bp-card {
          scroll-margin-top: 96px;
          border-radius: 24px;
          border: 1px solid var(--border);
          background: var(--card-glass);
          backdrop-filter: blur(18px);
          -webkit-backdrop-filter: blur(18px);
          box-shadow: var(--shadow-card);
          padding: 32px;
        }
        .bp-card-head {
          display: flex;
          align-items: center;
          gap: 14px;
          margin-bottom: 18px;
        }
        .bp-num-badge {
          width: 34px;
          height: 34px;
          border-radius: 10px;
          border: 1px solid rgba(129, 140, 248, 0.35);
          background: rgba(99, 102, 241, 0.16);
          color: #a5b4fc;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
          font-size: 12px;
          font-weight: 700;
          flex-shrink: 0;
        }
        .bp-h2 {
          font-size: 22px;
          font-weight: 700;
          color: var(--text);
          margin: 0;
        }
        .bp-p {
          font-size: 15px;
          line-height: 1.7;
          color: var(--text-secondary);
          margin: 0 0 18px;
        }
        .bp-p:last-child {
          margin-bottom: 0;
        }
        .bp-legal-caps {
          font-size: 13.5px;
          line-height: 1.75;
          letter-spacing: 0.015em;
          color: #cbd5e1;
          margin: 0;
          padding: 18px 20px;
          border-radius: 16px;
          border: 1px solid rgba(255, 255, 255, 0.07);
          background: rgba(0, 0, 0, 0.32);
        }
        .bp-item-list {
          list-style: none;
          padding: 0;
          margin: 0 0 18px;
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .bp-item-list:last-child {
          margin-bottom: 0;
        }
        .bp-item-list li {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          padding: 12px 16px;
          border-radius: 14px;
          border: 1px solid rgba(255, 255, 255, 0.06);
          background: rgba(0, 0, 0, 0.3);
          font-size: 14px;
          line-height: 1.55;
          color: #e2e8f0;
        }
        .bp-warning {
          border-radius: 16px;
          border: 1px solid rgba(245, 158, 11, 0.35);
          background: rgba(245, 158, 11, 0.08);
          padding: 16px 18px;
          font-size: 14px;
          line-height: 1.65;
          color: #fde68a;
        }
        .bp-contact-card {
          scroll-margin-top: 96px;
          border-radius: 24px;
          border: 1px solid color-mix(in srgb, var(--accent) 38%, var(--border-strong));
          background:
            radial-gradient(90% 90% at 0% 0%, color-mix(in srgb, var(--accent) 18%, transparent), transparent 62%),
            radial-gradient(90% 90% at 100% 100%, color-mix(in srgb, var(--accent-2) 16%, transparent), transparent 62%),
            var(--card-glass);
          box-shadow: var(--shadow-card);
          padding: 32px;
        }
        .bp-cta-row {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
        }
        .bp-cta-primary {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 12px 22px;
          border-radius: 14px;
          background: #ffffff;
          color: #0f172a;
          font-size: 14px;
          font-weight: 700;
          text-decoration: none;
          transition: opacity 150ms ease;
        }
        .bp-cta-primary:hover {
          opacity: 0.92;
        }
        .bp-toast {
          position: fixed;
          bottom: 24px;
          right: 24px;
          z-index: 9999;
          padding: 12px 18px;
          border-radius: 14px;
          border: 1px solid rgba(34, 211, 238, 0.35);
          background: rgba(11, 17, 29, 0.96);
          color: #cffafe;
          font-size: 13.5px;
          font-weight: 600;
          box-shadow: 0 20px 40px rgba(0, 0, 0, 0.5);
        }
        @media (max-width: 960px) {
          .bp-layout {
            grid-template-columns: 1fr;
          }
          .bp-toc {
            display: none;
          }
          .bp-mobile-toc {
            display: block;
          }
        }
        @media (max-width: 680px) {
          .bp-hero {
            padding: 24px;
          }
          .bp-card, .bp-contact-card {
            padding: 22px;
          }
          .bp-stats {
            grid-template-columns: 1fr;
          }
        }
        @media print {
          .bp-progress-track,
          .bp-glow-1,
          .bp-glow-2,
          .bp-glow-3,
          .bp-actions,
          .bp-search-wrap,
          .bp-toc,
          .bp-mobile-toc,
          .bp-toast {
            display: none !important;
          }
          .bp-root {
            background: #ffffff !important;
            color: #0f172a !important;
            padding: 0 !important;
          }
          .bp-layout {
            grid-template-columns: 1fr !important;
          }
          .bp-hero,
          .bp-card,
          .bp-contact-card,
          .bp-stat-card,
          .bp-item-list li,
          .bp-warning,
          .bp-legal-caps {
            background: #ffffff !important;
            color: #0f172a !important;
            border-color: #cbd5e1 !important;
            box-shadow: none !important;
            break-inside: avoid;
          }
          .bp-title,
          .bp-title-grad,
          .bp-h2,
          .bp-stat-val {
            color: #0f172a !important;
            -webkit-text-fill-color: #0f172a !important;
          }
          .bp-subtitle,
          .bp-p {
            color: #334155 !important;
          }
        }
      `}</style>

      <div className="bp-progress-track" aria-hidden="true">
        <div className="bp-progress-bar" style={{ width: `${scrollProgress}%` }} />
      </div>

      <main id="main-content" className="bp-root">
        <div className="bp-glow-1" aria-hidden="true" />
        <div className="bp-glow-2" aria-hidden="true" />
        <div className="bp-glow-3" aria-hidden="true" />

        <div className="bp-container">
          {/* Hero */}
          <header className="bp-hero">
            <div className="bp-hero-top">
              <div className="bp-pill">
                <span className="bp-dot" />
                Personal &amp; Non-Commercial License
              </div>

              <div className="bp-actions">
                <button
                  type="button"
                  className="bp-btn"
                  onClick={() =>
                    copyToClipboard(
                      typeof window !== 'undefined'
                        ? window.location.href
                        : 'https://mornix-swart.vercel.app/terms',
                      'Terms link copied to clipboard'
                    )
                  }
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="9" y="9" width="13" height="13" rx="2" />
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                  </svg>
                  Copy Link
                </button>
                <button type="button" className="bp-btn" onClick={() => window.print()}>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="6 9 6 2 18 2 18 9" />
                    <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                    <rect x="6" y="14" width="12" height="8" />
                  </svg>
                  Print
                </button>
              </div>
            </div>

            <h1 id="terms-heading" className="bp-title">
              Terms of <span className="bp-title-grad">Service</span>
            </h1>

            <p className="bp-subtitle">
              Please read these Terms of Service carefully before downloading or using Mornix.
            </p>

            <div className="bp-stats">
              <div className="bp-stat-card">
                <p className="bp-stat-label">Last Updated</p>
                <p className="bp-stat-val">{LAST_UPDATED}</p>
              </div>
              <div className="bp-stat-card">
                <p className="bp-stat-label">License Scope</p>
                <p className="bp-stat-val" style={{ color: '#c7d2fe' }}>
                  Personal Use Only
                </p>
              </div>
              <div className="bp-stat-card">
                <p className="bp-stat-label">Critical Wake-Ups</p>
                <p className="bp-stat-val" style={{ color: '#fde68a' }}>
                  Keep a Backup Alarm
                </p>
              </div>
            </div>

            <div className="bp-search-wrap">
              <svg
                className="bp-search-icon"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
              <input
                type="text"
                className="bp-search-input"
                value={searchQuery}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearchQuery(e.target.value)}
                placeholder="Search terms (e.g. reliability, warranty, license, sensors)..."
                aria-label="Search terms of service"
              />
              {searchQuery && (
                <button
                  type="button"
                  className="bp-search-clear"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                >
                  ✕
                </button>
              )}
            </div>
          </header>

          {/* Mobile TOC */}
          <div className="bp-mobile-toc">
            <button
              type="button"
              className="bp-btn"
              aria-expanded={mobileTocOpen}
              style={{ width: '100%', justifyContent: 'space-between', padding: '12px 16px' }}
              onClick={() => setMobileTocOpen((prev) => !prev)}
            >
              <span>Jump to section</span>
              <span style={{ color: '#67e8f9' }}>{mobileTocOpen ? 'Hide ▲' : 'Show ▼'}</span>
            </button>
            {mobileTocOpen && (
              <div className="bp-toc" style={{ display: 'block', position: 'static', marginTop: 10 }}>
                <div className="bp-toc-list">
                  {SECTIONS.map((sec) => (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => scrollToSection(sec.id)}
                      aria-current={activeSection === sec.id ? 'true' : undefined}
                      className={`bp-toc-item ${activeSection === sec.id ? 'active' : ''}`}
                    >
                      <span className="bp-toc-num">{sec.number}</span>
                      <span>{sec.title}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* 2-Column Content */}
          <div className="bp-layout">
            <aside className="bp-toc">
              <p className="bp-toc-title">Contents</p>
              <nav className="bp-toc-list" aria-label="Table of contents">
                {SECTIONS.map((sec) => (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => scrollToSection(sec.id)}
                    aria-current={activeSection === sec.id ? 'true' : undefined}
                    className={`bp-toc-item ${activeSection === sec.id ? 'active' : ''} ${
                      !isSectionVisible(sec.id) ? 'dimmed' : ''
                    }`}
                  >
                    <span className="bp-toc-num">{sec.number}</span>
                    <span>{sec.title}</span>
                  </button>
                ))}
              </nav>
            </aside>

            <article className="bp-sections">
              {visibleSectionIds.size === 0 && (
                <div className="bp-card" style={{ textAlign: 'center' }}>
                  <h2 className="bp-h2" style={{ marginBottom: 10 }}>
                    No matching sections
                  </h2>
                  <p className="bp-p">
                    Nothing matched &ldquo;{searchQuery}&rdquo;. Try searching for &ldquo;reliability&rdquo;,
                    &ldquo;license&rdquo;, or &ldquo;warranty&rdquo;.
                  </p>
                  <button type="button" className="bp-btn" onClick={() => setSearchQuery('')}>
                    Reset search
                  </button>
                </div>
              )}

              {/* 01. Acceptance of Terms */}
              {isSectionVisible('acceptance') && (
                <section id="acceptance" className="bp-card">
                  <div className="bp-card-head">
                    <span className="bp-num-badge">01</span>
                    <h2 className="bp-h2">Acceptance of Terms</h2>
                  </div>
                  <p className="bp-p">
                    By downloading and using Mornix (&ldquo;the App&rdquo;), you agree to these Terms of Service
                    (&ldquo;Terms&rdquo;). If you do not agree, do not use the App.
                  </p>
                </section>
              )}

              {/* 02. License */}
              {isSectionVisible('license') && (
                <section id="license" className="bp-card">
                  <div className="bp-card-head">
                    <span className="bp-num-badge">02</span>
                    <h2 className="bp-h2">License</h2>
                  </div>
                  <p className="bp-p">
                    Subject to these Terms, we grant you a limited, non-exclusive, non-transferable, revocable license
                    to use the App (including builds distributed via Google Play Store, PhonePe Indus Appstore, or
                    official GitHub Release Android APKs) on devices you own or control for personal, non-commercial
                    purposes.
                  </p>
                </section>
              )}

              {/* 03. Restrictions */}
              {isSectionVisible('restrictions') && (
                <section id="restrictions" className="bp-card">
                  <div className="bp-card-head">
                    <span className="bp-num-badge">03</span>
                    <h2 className="bp-h2">Restrictions</h2>
                  </div>
                  <p className="bp-p">You agree not to:</p>
                  <ul className="bp-item-list">
                    {RESTRICTION_ITEMS.map((item) => (
                      <li key={item}>
                        <span style={{ color: '#fb7185', fontWeight: 700 }}>✕</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {/* 04. Alarm Reliability Disclaimer */}
              {isSectionVisible('alarm-reliability') && (
                <section id="alarm-reliability" className="bp-card">
                  <div className="bp-card-head">
                    <span className="bp-num-badge">04</span>
                    <h2 className="bp-h2">Alarm Reliability Disclaimer</h2>
                  </div>
                  <p className="bp-p">
                    <strong style={{ color: '#ffffff' }}>IMPORTANT:</strong> Mornix is a software application
                    that relies on the operating system&apos;s alarm and notification systems. While we strive for
                    reliability, we cannot guarantee 100% alarm delivery due to factors including but not limited to:
                  </p>
                  <ul className="bp-item-list">
                    {RELIABILITY_FACTORS.map((item) => (
                      <li key={item}>
                        <span style={{ color: '#f59e0b', fontWeight: 700 }}>•</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="bp-warning">
                    <strong>Do not rely solely on this app for critical wake-up needs</strong> (medical, safety,
                    transportation, etc.). Always have a backup alarm method.
                  </div>
                </section>
              )}

              {/* 05. Health & Safety */}
              {isSectionVisible('health-safety') && (
                <section id="health-safety" className="bp-card">
                  <div className="bp-card-head">
                    <span className="bp-num-badge">05</span>
                    <h2 className="bp-h2">Health &amp; Safety</h2>
                  </div>
                  <p className="bp-p">
                    Motion and step sensors are used only for optional Shake Phone and Walk Steps wake-up missions and
                    optional flip-to-snooze. If you enable a physical or camera mission (QR Code, Barcode, NFC Tag, or
                    Photo Spot), Mornix provides a <strong style={{ color: '#f8fafc' }}>3-second hold Emergency Stop</strong>{' '}
                    so you are never locked out of silencing an alarm in an urgent situation. Weather and AQI data
                    displayed via Open-Meteo is informational only and may lag or vary from official advisories.
                    Mornix is not a medical device and should not be used for diagnosis or treatment. Consult a
                    healthcare professional for sleep disorders.
                  </p>
                </section>
              )}

              {/* 06. Intellectual Property */}
              {isSectionVisible('intellectual-property') && (
                <section id="intellectual-property" className="bp-card">
                  <div className="bp-card-head">
                    <span className="bp-num-badge">06</span>
                    <h2 className="bp-h2">Intellectual Property</h2>
                  </div>
                  <p className="bp-p">
                    The App, including all code, design, text, graphics, and sounds, is owned by or licensed to Mornix
                    Alarm and protected by copyright, trademark, and other intellectual property laws. The built-in
                    alarm sounds are licensed from their respective creators. Custom sounds you import remain your
                    property.
                  </p>
                </section>
              )}

              {/* 07. No Warranty */}
              {isSectionVisible('no-warranty') && (
                <section id="no-warranty" className="bp-card">
                  <div className="bp-card-head">
                    <span className="bp-num-badge">07</span>
                    <h2 className="bp-h2">No Warranty</h2>
                  </div>
                  <p className="bp-legal-caps">
                    THE APP IS PROVIDED &ldquo;AS IS&rdquo; AND &ldquo;AS AVAILABLE&rdquo; WITHOUT WARRANTIES OF ANY
                    KIND, EITHER EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO IMPLIED WARRANTIES OF
                    MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, AND NON-INFRINGEMENT.
                  </p>
                </section>
              )}

              {/* 08. Limitation of Liability */}
              {isSectionVisible('limitation-of-liability') && (
                <section id="limitation-of-liability" className="bp-card">
                  <div className="bp-card-head">
                    <span className="bp-num-badge">08</span>
                    <h2 className="bp-h2">Limitation of Liability</h2>
                  </div>
                  <p className="bp-legal-caps">
                    TO THE MAXIMUM EXTENT PERMITTED BY LAW, IN NO EVENT SHALL MORNIX BE LIABLE FOR ANY INDIRECT,
                    INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, INCLUDING WITHOUT LIMITATION, LOSS OF
                    PROFITS, DATA, OR USE, ARISING OUT OF OR RELATED TO YOUR USE OF THE APP.
                  </p>
                </section>
              )}

              {/* 09. Indemnification */}
              {isSectionVisible('indemnification') && (
                <section id="indemnification" className="bp-card">
                  <div className="bp-card-head">
                    <span className="bp-num-badge">09</span>
                    <h2 className="bp-h2">Indemnification</h2>
                  </div>
                  <p className="bp-p">
                    You agree to indemnify and hold harmless Mornix from any claims, damages, or expenses arising
                    from your use of the App in violation of these Terms or applicable law.
                  </p>
                </section>
              )}

              {/* 10. Governing Law */}
              {isSectionVisible('governing-law') && (
                <section id="governing-law" className="bp-card">
                  <div className="bp-card-head">
                    <span className="bp-num-badge">10</span>
                    <h2 className="bp-h2">Governing Law</h2>
                  </div>
                  <p className="bp-p">
                    These Terms shall be governed by the laws of the jurisdiction where the developer is based, without
                    regard to conflict of law principles.
                  </p>
                </section>
              )}

              {/* 11. Changes to Terms */}
              {isSectionVisible('changes-to-terms') && (
                <section id="changes-to-terms" className="bp-card">
                  <div className="bp-card-head">
                    <span className="bp-num-badge">11</span>
                    <h2 className="bp-h2">Changes to Terms</h2>
                  </div>
                  <p className="bp-p">
                    We may modify these Terms at any time. Updated Terms will be posted in the App. Your continued use
                    constitutes acceptance of the new Terms.
                  </p>
                </section>
              )}

              {/* 12. Contact */}
              {isSectionVisible('contact') && (
                <section id="contact" className="bp-contact-card">
                  <div className="bp-card-head">
                    <span
                      className="bp-num-badge"
                      style={{ color: '#ffffff', borderColor: 'rgba(255,255,255,0.25)' }}
                    >
                      12
                    </span>
                    <h2 className="bp-h2">Contact</h2>
                  </div>
                  <p className="bp-p" style={{ color: '#e2e8f0' }}>
                    For questions about these Terms, contact:
                  </p>
                  <div className="bp-cta-row">
                    <a href={`mailto:${LEGAL_EMAIL}`} className="bp-cta-primary">
                      {LEGAL_EMAIL}
                    </a>
                    <button
                      type="button"
                      className="bp-btn"
                      style={{ padding: '12px 18px', background: 'rgba(0,0,0,0.35)', color: '#ffffff' }}
                      onClick={() => copyToClipboard(LEGAL_EMAIL, 'Email copied to clipboard')}
                    >
                      Copy Email
                    </button>
                  </div>
                </section>
              )}
            </article>
          </div>
        </div>

        {toast && (
          <div role="status" aria-live="polite" className="bp-toast">
            {toast}
          </div>
        )}
      </main>

      <Footer />
    </>
  )
}