'use client'

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Header from '@/components/Header'
import Footer from '@/components/Footer'

const LAST_UPDATED = 'December 29, 2026 · v1.0.2'
const PRIVACY_EMAIL = 'arnavkhari.77@gmail.com'

interface TocSection {
  id: string
  number: string
  title: string
  keywords: string
}

interface PermissionItem {
  title: string
  badge: string
  description: string
  icon: React.ReactNode
}

const SECTIONS: TocSection[] = [
  {
    id: 'data-we-collect',
    number: '01',
    title: 'Data We Collect',
    keywords:
      'local device alarms history timer stopwatch focus sleep world clock settings custom sounds diagnostics crash reports no personal location advertising contacts',
  },
  {
    id: 'how-we-use-data',
    number: '02',
    title: 'How We Use Your Data',
    keywords:
      'trigger alarms scheduled history statistics preferences wake-up challenges math memory shake qr nfc barcode sleep tracking focus timer',
  },
  {
    id: 'storage-security',
    number: '03',
    title: 'Data Storage & Security',
    keywords:
      'asyncstorage offline network weather open-meteo aqi android sandbox ios data protection encryption',
  },
  {
    id: 'permissions',
    number: '04',
    title: 'Permissions',
    keywords:
      'notifications exact alarms android wake lock full screen intent boot completed location gps camera qr barcode photo spot motion accelerometer pedometer shake steps nfc files media custom sounds backup record_audio microphone blocked revoke',
  },
  {
    id: 'third-party',
    number: '05',
    title: 'Third-Party Services',
    keywords: 'advertising tracking sdk sentry crash reports open-meteo openweathermap weather aqi',
  },
  {
    id: 'export-deletion',
    number: '06',
    title: 'Data Export & Deletion',
    keywords: 'control json export import backup delete uninstall remove local data',
  },
  {
    id: 'childrens-privacy',
    number: '07',
    title: "Children's Privacy",
    keywords: 'children under 13 minors personal information contact',
  },
  {
    id: 'policy-changes',
    number: '08',
    title: 'Changes to This Policy',
    keywords: 'updates changes date acceptance continued use',
  },
  {
    id: 'contact-us',
    number: '09',
    title: 'Contact Us',
    keywords: 'email arnavkhari.77@gmail.com questions support data practices',
  },
]

const LOCAL_DATA_ITEMS: string[] = [
  'Alarm configurations (times, labels, sounds, repeat patterns, missions & combos)',
  'Alarm history (dismissal times, snooze counts, streaks & wake analytics)',
  'Timer, stopwatch, and Pomodoro focus session statistics',
  'Sleep routine schedules, bedtime cycles, and world clock city selections',
  'App settings (theme, language, haptics, 24-hour format, onboarding state)',
  'Custom imported alarm sounds stored inside the app sandbox',
  'Photo Spot reference photos captured locally for wake verification',
]

const NOT_COLLECTED_ITEMS: string[] = [
  'Names, emails, accounts, or personal identification information',
  'Microphone recordings (RECORD_AUDIO is explicitly blocked)',
  'Advertising identifiers or cross-app tracking profiles',
  'Contact lists, messages, call logs, or background location history',
]

const USAGE_ITEMS: string[] = [
  'Schedule and trigger alarms reliably, including after device restarts',
  'Display alarm history, streaks, and wake consistency analytics',
  'Persist your chosen theme, sound library, timers, and sleep routines',
  'Power all 9 wake-up missions and Combo Mission chaining on-device',
  'Fetch optional keyless live weather, UV, and AQI when you request it',
]

const CHALLENGES: string[] = [
  'Math',
  'Memory',
  'Shake',
  'Typing',
  'Walk Steps',
  'Photo Spot',
  'QR Code',
  'NFC Tag',
  'Barcode',
  'Combo Chaining',
]

const EXPORT_ITEMS: string[] = [
  'Export all data as JSON from Settings → Export All Data',
  'Restore a backup file anytime via Settings → Import Data',
  'Delete individual alarms, timers, or history entries directly in-app',
  'Wipe everything locally via Settings → Reset All Data or by uninstalling',
]

const PERMISSIONS: PermissionItem[] = [
  {
    title: 'Notifications',
    badge: 'Core',
    description: 'Required for alarm triggers when app is closed.',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
        <path d="M13.73 21a2 2 0 0 1-3.46 0" />
      </svg>
    ),
  },
  {
    title: 'Exact Alarms, Wake Lock & Full-Screen Intent',
    badge: 'Core · Android',
    description: 'Used by Mornix’s native AlarmManager/ForegroundService engine for precise, lock-screen ringing and reboot rescheduling (RECEIVE_BOOT_COMPLETED, VIBRATE).',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <circle cx="12" cy="13" r="8" />
        <path d="M12 9v4l2.5 2.5" />
        <path d="M5 3 2 6" />
        <path d="m22 6-3-3" />
      </svg>
    ),
  },
  {
    title: 'Location (Optional Foreground)',
    badge: 'Weather',
    description: 'Used only when you request local live weather and AQI via Open-Meteo. Never stored on any Mornix server or tracked in the background.',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
        <circle cx="12" cy="10" r="3" />
      </svg>
    ),
  },
  {
    title: 'Camera',
    badge: 'On Demand',
    description: 'Used only for QR Code, Barcode, and Photo Spot wake-up missions, requested only when you start one. Images remain strictly on your device.',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
        <circle cx="12" cy="13" r="3" />
      </svg>
    ),
  },
  {
    title: 'Motion / Accelerometer / Steps',
    badge: 'Challenge',
    description: 'Used only for Shake Phone and Walk Steps wake-up missions and optional flip-to-snooze.',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <rect x="6" y="3" width="12" height="18" rx="2" />
        <path d="M2 8v8" />
        <path d="M22 8v8" />
      </svg>
    ),
  },
  {
    title: 'NFC',
    badge: 'On Demand',
    description: 'Used only for NFC tag dismiss challenges, and requested only when you start one.',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M6 8.32a7.43 7.43 0 0 1 0 7.36" />
        <path d="M9.46 6.21a11.76 11.76 0 0 1 0 11.58" />
        <path d="M12.91 4.1a15.91 15.91 0 0 1 .01 15.8" />
        <path d="M16.37 2a20.16 20.16 0 0 1 0 20" />
      </svg>
    ),
  },
  {
    title: 'Files / Media',
    badge: 'On Demand',
    description: 'Used only when importing custom alarm sounds or exporting a backup.',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" />
      </svg>
    ),
  },
]

export default function PrivacyPage() {
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [activeSection, setActiveSection] = useState<string>('data-we-collect')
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

  // Complete pending scroll if a dimmed TOC item cleared the search filter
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
          background: var(--success);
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
          border: 1px solid rgba(52, 211, 153, 0.3);
          background: rgba(16, 185, 129, 0.12);
          color: #6ee7b7;
          font-size: 12px;
          font-weight: 600;
          letter-spacing: 0.03em;
        }
        .bp-dot {
          width: 8px;
          height: 8px;
          border-radius: 9999px;
          background: #34d399;
          box-shadow: 0 0 10px #34d399;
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
          padding: 9px 12px;
          border-radius: 12px;
          border: 1px solid transparent;
          background: transparent;
          color: #94a3b8;
          font-size: 13.5px;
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
          margin: 0 0 20px;
        }
        .bp-p:last-child {
          margin-bottom: 0;
        }
        .bp-two-col {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 16px;
          margin-bottom: 20px;
        }
        .bp-box-green {
          border-radius: 18px;
          border: 1px solid rgba(52, 211, 153, 0.25);
          background: rgba(16, 185, 129, 0.06);
          padding: 20px;
        }
        .bp-box-red {
          border-radius: 18px;
          border: 1px solid rgba(251, 113, 133, 0.25);
          background: rgba(244, 63, 94, 0.06);
          padding: 20px;
        }
        .bp-box-title {
          font-size: 12px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.07em;
          margin: 0 0 14px;
        }
        .bp-list {
          list-style: none;
          padding: 0;
          margin: 0;
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .bp-list li {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          font-size: 14px;
          line-height: 1.5;
          color: #cbd5e1;
        }
        .bp-callout {
          border-radius: 16px;
          border: 1px solid rgba(34, 211, 238, 0.25);
          background: rgba(6, 182, 212, 0.07);
          padding: 16px 18px;
          font-size: 14px;
          line-height: 1.65;
          color: #cbd5e1;
        }
        .bp-usage-list {
          list-style: none;
          padding: 0;
          margin: 0 0 20px;
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .bp-usage-list li {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          padding: 12px 16px;
          border-radius: 14px;
          border: 1px solid rgba(255, 255, 255, 0.06);
          background: rgba(0, 0, 0, 0.3);
          font-size: 14px;
          color: #e2e8f0;
        }
        .bp-tags {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 8px;
        }
        .bp-tag {
          padding: 5px 12px;
          border-radius: 9999px;
          border: 1px solid rgba(129, 140, 248, 0.3);
          background: rgba(99, 102, 241, 0.14);
          color: #c7d2fe;
          font-size: 12px;
          font-weight: 600;
        }
        .bp-perm-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 14px;
          margin-bottom: 20px;
        }
        .bp-perm-card {
          border-radius: 18px;
          border: 1px solid rgba(255, 255, 255, 0.08);
          background: rgba(0, 0, 0, 0.32);
          padding: 20px;
          transition: border-color 150ms ease, transform 150ms ease;
        }
        .bp-perm-card:hover {
          border-color: rgba(34, 211, 238, 0.35);
          transform: translateY(-2px);
        }
        .bp-perm-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 14px;
        }
        .bp-perm-icon {
          width: 38px;
          height: 38px;
          border-radius: 12px;
          background: rgba(99, 102, 241, 0.16);
          color: #67e8f9;
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }
        .bp-perm-badge {
          padding: 3px 10px;
          border-radius: 9999px;
          border: 1px solid rgba(255, 255, 255, 0.1);
          background: rgba(255, 255, 255, 0.05);
          color: #cbd5e1;
          font-size: 11px;
          font-weight: 600;
        }
        .bp-perm-title {
          font-size: 15px;
          font-weight: 700;
          color: #ffffff;
          margin: 0 0 6px;
        }
        .bp-perm-desc {
          font-size: 13.5px;
          line-height: 1.55;
          color: #94a3b8;
          margin: 0;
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
          .bp-stats, .bp-two-col, .bp-perm-grid {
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
          .bp-perm-card,
          .bp-box-green,
          .bp-box-red,
          .bp-callout,
          .bp-usage-list li {
            background: #ffffff !important;
            color: #0f172a !important;
            border-color: #cbd5e1 !important;
            box-shadow: none !important;
            break-inside: avoid;
          }
          .bp-title,
          .bp-title-grad,
          .bp-h2,
          .bp-stat-val,
          .bp-perm-title {
            color: #0f172a !important;
            -webkit-text-fill-color: #0f172a !important;
          }
          .bp-subtitle,
          .bp-p,
          .bp-list li,
          .bp-perm-desc {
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
                100% Local-First Architecture
              </div>

              <div className="bp-actions">
                <button
                  type="button"
                  className="bp-btn"
                  onClick={() =>
                    copyToClipboard(
                      typeof window !== 'undefined'
                        ? window.location.href
                        : 'https://mornix-swart.vercel.app/privacy',
                      'Policy link copied to clipboard'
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

            <h1 id="privacy-heading" className="bp-title">
              Privacy <span className="bp-title-grad">Policy</span>
            </h1>

            <p className="bp-subtitle">
              Mornix is designed with privacy as a core principle. We collect minimal data, and all data stays on
              your device.
            </p>

            <div className="bp-stats">
              <div className="bp-stat-card">
                <p className="bp-stat-label">Last Updated</p>
                <p className="bp-stat-val">{LAST_UPDATED}</p>
              </div>
              <div className="bp-stat-card">
                <p className="bp-stat-label">Data Storage</p>
                <p className="bp-stat-val" style={{ color: '#6ee7b7' }}>
                  On-Device Sandbox Only
                </p>
              </div>
              <div className="bp-stat-card">
                <p className="bp-stat-label">Ad &amp; Tracking SDKs</p>
                <p className="bp-stat-val" style={{ color: '#67e8f9' }}>
                  Zero Included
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
                placeholder="Search policy (e.g. NFC, Sentry, JSON, camera, offline)..."
                aria-label="Search privacy policy"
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
                    Nothing matched &ldquo;{searchQuery}&rdquo;. Try searching for &ldquo;camera&rdquo;,
                    &ldquo;offline&rdquo;, or &ldquo;JSON&rdquo;.
                  </p>
                  <button type="button" className="bp-btn" onClick={() => setSearchQuery('')}>
                    Reset search
                  </button>
                </div>
              )}

              {/* 01. Data We Collect */}
              {isSectionVisible('data-we-collect') && (
                <section id="data-we-collect" className="bp-card">
                  <div className="bp-card-head">
                    <span className="bp-num-badge">01</span>
                    <h2 className="bp-h2">Data We Collect</h2>
                  </div>
                  <p className="bp-p">
                    Mornix is designed with privacy as a core principle. We collect minimal data, and all data
                    stays on your device.
                  </p>

                  <div className="bp-two-col">
                    <div className="bp-box-green">
                      <h3 className="bp-box-title" style={{ color: '#6ee7b7' }}>
                        Stored Locally on Your Device
                      </h3>
                      <ul className="bp-list">
                        {LOCAL_DATA_ITEMS.map((item) => (
                          <li key={item}>
                            <span style={{ color: '#34d399', fontWeight: 700 }}>•</span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="bp-box-red">
                      <h3 className="bp-box-title" style={{ color: '#fda4af' }}>
                        Data We Do NOT Collect
                      </h3>
                      <ul className="bp-list">
                        {NOT_COLLECTED_ITEMS.map((item) => (
                          <li key={item}>
                            <span style={{ color: '#fb7185', fontWeight: 700 }}>✕</span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="bp-callout">
                    <strong style={{ color: '#a5f3fc' }}>Optional diagnostics:</strong> Crash reports and anonymous
                    usage events are sent only if you explicitly enable them in Settings. They contain no alarm labels,
                    contacts, precise location, or account identifiers, and can be turned off at any time.
                  </div>
                </section>
              )}

              {/* 02. How We Use Your Data */}
              {isSectionVisible('how-we-use-data') && (
                <section id="how-we-use-data" className="bp-card">
                  <div className="bp-card-head">
                    <span className="bp-num-badge">02</span>
                    <h2 className="bp-h2">How We Use Your Data</h2>
                  </div>
                  <p className="bp-p">All data is used solely to provide alarm functionality:</p>

                  <ul className="bp-usage-list">
                    {USAGE_ITEMS.map((item) => (
                      <li key={item}>
                        <span style={{ color: '#22d3ee', fontWeight: 700 }}>✓</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="bp-tags">
                    <span style={{ fontSize: 12, color: '#64748b', fontWeight: 600, marginRight: 4 }}>
                      CHALLENGES:
                    </span>
                    {CHALLENGES.map((c) => (
                      <span key={c} className="bp-tag">
                        {c}
                      </span>
                    ))}
                  </div>
                </section>
              )}

              {/* 03. Data Storage & Security */}
              {isSectionVisible('storage-security') && (
                <section id="storage-security" className="bp-card">
                  <div className="bp-card-head">
                    <span className="bp-num-badge">03</span>
                    <h2 className="bp-h2">Data Storage &amp; Security</h2>
                  </div>
                  <p className="bp-p">
                    All alarms, history, timers, settings and custom sounds are stored locally on your device via
                    AsyncStorage. Core alarm functionality works offline. Network requests happen only for optional
                    features: weather lookups (coordinates or searched city sent directly to Open-Meteo when you
                    load live weather &amp; AQI — never stored by Mornix on any server) and strictly opt-in crash/usage
                    diagnostics when you enable them in Settings.
                  </p>
                  <div className="bp-two-col" style={{ marginBottom: 0 }}>
                    <div className="bp-stat-card">
                      <p className="bp-stat-label" style={{ color: '#6ee7b7' }}>
                        Android
                      </p>
                      <p className="bp-perm-desc" style={{ color: '#cbd5e1' }}>
                        Data is stored in the app&apos;s private sandbox, isolated from other apps on your device.
                      </p>
                    </div>
                    <div className="bp-stat-card">
                      <p className="bp-stat-label" style={{ color: '#67e8f9' }}>
                        iOS
                      </p>
                      <p className="bp-perm-desc" style={{ color: '#cbd5e1' }}>
                        Data is stored in the app&apos;s sandbox with Data Protection enabled.
                      </p>
                    </div>
                  </div>
                </section>
              )}

              {/* 04. Permissions */}
              {isSectionVisible('permissions') && (
                <section id="permissions" className="bp-card">
                  <div className="bp-card-head">
                    <span className="bp-num-badge">04</span>
                    <h2 className="bp-h2">Permissions</h2>
                  </div>
                  <p className="bp-p">The app requests the following permissions:</p>

                  <div className="bp-perm-grid">
                    {PERMISSIONS.map((perm) => (
                      <div key={perm.title} className="bp-perm-card">
                        <div className="bp-perm-top">
                          <span className="bp-perm-icon" aria-hidden="true">
                            {perm.icon}
                          </span>
                          <span className="bp-perm-badge">{perm.badge}</span>
                        </div>
                        <h3 className="bp-perm-title">{perm.title}</h3>
                        <p className="bp-perm-desc">{perm.description}</p>
                      </div>
                    ))}
                  </div>

                  <div className="bp-callout">
                    <strong style={{ color: '#6ee7b7' }}>Microphone explicitly blocked:</strong>{' '}
                    <code>android.permission.RECORD_AUDIO</code> is blocked in Mornix&apos;s Android build
                    configuration. Mornix never records audio or listens while you sleep.
                  </div>

                  <p className="bp-p" style={{ fontSize: 14, color: '#94a3b8' }}>
                    You can revoke any optional permission at any time in your device settings. Core alarm
                    functionality continues to operate with system notifications.
                  </p>
                </section>
              )}

              {/* 05. Third-Party Services */}
              {isSectionVisible('third-party') && (
                <section id="third-party" className="bp-card">
                  <div className="bp-card-head">
                    <span className="bp-num-badge">05</span>
                    <h2 className="bp-h2">Third-Party Services</h2>
                  </div>
                  <p className="bp-p">
                    The app contains <strong style={{ color: '#f8fafc' }}>zero ads</strong>, zero ad networks, and zero
                    third-party tracking SDKs. Keyless live weather, UV, and air quality (PM2.5/PM10), when you choose to
                    load them, are fetched directly from <strong style={{ color: '#f8fafc' }}>Open-Meteo</strong> without
                    an API key (custom builds may optionally configure OpenWeatherMap instead). Only if you explicitly
                    enable <strong style={{ color: '#f8fafc' }}>Share Anonymous Diagnostics</strong> in Settings — and a
                    transport is configured — crash reports may be processed by Sentry or the configured endpoint. No
                    personal data is sold, rented, or shared with advertisers or data brokers.
                  </p>
                </section>
              )}

              {/* 06. Data Export & Deletion */}
              {isSectionVisible('export-deletion') && (
                <section id="export-deletion" className="bp-card">
                  <div className="bp-card-head">
                    <span className="bp-num-badge">06</span>
                    <h2 className="bp-h2">Data Export &amp; Deletion</h2>
                  </div>
                  <p className="bp-p">You have full control over your data:</p>
                  <div className="bp-two-col" style={{ marginBottom: 0 }}>
                    {EXPORT_ITEMS.map((item) => (
                      <div key={item} className="bp-stat-card" style={{ display: 'flex', gap: 10 }}>
                        <span style={{ color: '#22d3ee', fontWeight: 700 }}>•</span>
                        <span style={{ fontSize: 14, color: '#cbd5e1', lineHeight: 1.5 }}>{item}</span>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* 07. Children's Privacy */}
              {isSectionVisible('childrens-privacy') && (
                <section id="childrens-privacy" className="bp-card">
                  <div className="bp-card-head">
                    <span className="bp-num-badge">07</span>
                    <h2 className="bp-h2">Children&apos;s Privacy</h2>
                  </div>
                  <p className="bp-p">
                    Mornix is not directed at children under 13. We do not knowingly collect personal information
                    from children. If you believe a child has provided personal information, please contact us.
                  </p>
                </section>
              )}

              {/* 08. Changes to This Policy */}
              {isSectionVisible('policy-changes') && (
                <section id="policy-changes" className="bp-card">
                  <div className="bp-card-head">
                    <span className="bp-num-badge">08</span>
                    <h2 className="bp-h2">Changes to This Policy</h2>
                  </div>
                  <p className="bp-p">
                    We may update this privacy policy from time to time. Changes will be posted in the app with the
                    updated date. Continued use of the app constitutes acceptance of the updated policy.
                  </p>
                </section>
              )}

              {/* 09. Contact Us */}
              {isSectionVisible('contact-us') && (
                <section id="contact-us" className="bp-contact-card">
                  <div className="bp-card-head">
                    <span className="bp-num-badge" style={{ color: '#ffffff', borderColor: 'rgba(255,255,255,0.25)' }}>
                      09
                    </span>
                    <h2 className="bp-h2">Contact Us</h2>
                  </div>
                  <p className="bp-p" style={{ color: '#e2e8f0' }}>
                    If you have questions about this privacy policy or the app&apos;s data practices, contact us at:
                  </p>
                  <div className="bp-cta-row">
                    <a href={`mailto:${PRIVACY_EMAIL}`} className="bp-cta-primary">
                      {PRIVACY_EMAIL}
                    </a>
                    <button
                      type="button"
                      className="bp-btn"
                      style={{ padding: '12px 18px', background: 'rgba(0,0,0,0.35)', color: '#ffffff' }}
                      onClick={() => copyToClipboard(PRIVACY_EMAIL, 'Email copied to clipboard')}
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