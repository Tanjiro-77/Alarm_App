import type { Metadata } from 'next'
import Link from 'next/link'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import FeedbackComposer from '@/components/FeedbackComposer'

export const metadata: Metadata = {
  title: 'About Mornix',
  description:
    'Discover Mornix — an offline-first, zero-ad Android alarm clock with 9 wake-up missions, combo chaining, Wake-Up Check, Sound Power-Up, and keyless live Weather + AQI + 7-day forecast.',
  alternates: { canonical: '/about' },
}

const SUPPORT_EMAIL = (
  process.env.NEXT_PUBLIC_SUPPORT_EMAIL || 'arnavkhari.77@gmail.com'
).trim()

const HERO_STATS = [
  { value: '9', label: 'Wake-Up Missions', sub: 'Plus combo chaining', accent: '#6394FF' },
  { value: '26', label: 'Sound Profiles', sub: '16 alarm · 10 sleep', accent: '#F0B262' },
  { value: '7-Day', label: 'Weather & AQI', sub: 'Keyless Open-Meteo', accent: '#4CC39B' },
  { value: '0', label: 'Ads Forever', sub: 'Zero trackers or paywalls', accent: '#9A84FF' },
]

const PLEDGE_ITEMS = [
  'Zero Ads Forever',
  'No Subscriptions',
  'Zero Trackers',
  '100% Offline Core',
  'No Forced Accounts',
  'Full JSON Backup',
]

const MISSIONS = [
  {
    id: 'math',
    name: 'Math Problems',
    category: 'Mind',
    tag: 'Easy · Med · Hard',
    desc: 'Solve crisp arithmetic generated fresh every morning before dismissal unlocks.',
    accent: '#3B82F6',
  },
  {
    id: 'memory',
    name: 'Memory Sequence',
    category: 'Mind',
    tag: 'Easy · Med · Hard',
    desc: 'Repeat a growing sequence of colors to pull your brain straight out of fog.',
    accent: '#8B5CF6',
  },
  {
    id: 'typing',
    name: 'Typing Affirmation',
    category: 'Mind',
    tag: 'Easy · Med · Hard',
    desc: 'Type a morning affirmation accurately to prove full alertness and focus.',
    accent: '#F43F5E',
  },
  {
    id: 'shake',
    name: 'Shake Phone',
    category: 'Motion',
    tag: 'Light · Med · Intense',
    desc: 'Accelerometer-powered shaking turns passive snoozing into real movement.',
    accent: '#F59E0B',
  },
  {
    id: 'steps',
    name: 'Walk Steps',
    category: 'Motion',
    tag: '15 · 30 · 50 Steps',
    desc: 'Get out of bed and walk your target step count to silence the alarm.',
    accent: '#14B8A6',
  },
  {
    id: 'photo',
    name: 'Photo Spot',
    category: 'Physical',
    tag: 'Sink · Desk · Window',
    desc: 'Capture a photo of your real morning spot to confirm you are on your feet.',
    accent: '#0EA5E9',
  },
  {
    id: 'qr',
    name: 'Scan QR Code',
    category: 'Physical',
    tag: 'Physical Proof',
    desc: 'Place a printed QR code in your kitchen or bathroom and scan to dismiss.',
    accent: '#10B981',
  },
  {
    id: 'nfc',
    name: 'Tap NFC Tag',
    category: 'Physical',
    tag: 'Instant Tap',
    desc: 'Stick an NFC tag by your coffee maker or mirror for one-tap room verification.',
    accent: '#06B6D4',
  },
  {
    id: 'barcode',
    name: 'Scan Barcode',
    category: 'Physical',
    tag: 'Everyday Object',
    desc: 'Register your toothpaste, shampoo, or cereal box barcode and scan to finish.',
    accent: '#EC4899',
  },
]

const RELIABILITY_BENTO = [
  {
    key: 'wakeup-check',
    badge: 'ANTI-RELAPSE',
    accent: '#4CC39B',
    title: 'Wake-Up Check',
    lead: 'Dismissed the alarm? Mornix checks back in.',
    text: 'A follow-up check verifies you actually stayed awake instead of slipping right back under the covers.',
    wide: true,
  },
  {
    key: 'power-up',
    badge: 'DEEP SLEEPERS',
    accent: '#F0B262',
    title: 'Sound Power-Up',
    lead: 'Volume climbs until you respond.',
    text: 'Gentle start or full-impact warning sirens — Sound Power-Up escalates intensity so heavy sleepers never sleep through a ring.',
    wide: true,
  },
  {
    key: 'exact',
    badge: 'OS-LEVEL',
    accent: '#6394FF',
    title: 'Exact-Alarm Engine',
    text: 'Built around exact Android alarm scheduling, wake lock, priority channels, and full-screen intent to ring reliably even when locked or closed.',
  },
  {
    key: 'boot',
    badge: 'REBOOT SAFE',
    accent: '#9A84FF',
    title: 'Boot Restore',
    text: 'Alarms automatically re-register after device restarts so a surprise overnight update never breaks your morning schedule.',
  },
  {
    key: 'audio',
    badge: '26 PROFILES',
    accent: '#F06A7E',
    title: 'Built-In Offline Audio',
    text: '16 alarm profiles — from gentle sunrise chimes & 432 Hz zen bowl to extreme sirens & vibration-only — plus 10 ambient sleep tracks.',
  },
  {
    key: 'velocity',
    badge: 'SMOOTH GLASS',
    accent: '#38BDF8',
    title: '60× Leaner Clock Architecture',
    text: 'Isolated minute-clock updates, lazy frozen tabs, and 6 handcrafted Liquid Glass themes keep every interaction fluid and battery-friendly.',
  },
]

const WEATHER_DAYS = [
  { day: 'Today', label: 'Clear', accent: '#F0B262' },
  { day: 'Day 2', label: 'Breeze', accent: '#6394FF' },
  { day: 'Day 3', label: 'Partly', accent: '#9A84FF' },
  { day: 'Day 4', label: 'Sunny', accent: '#F0B262' },
  { day: 'Day 5', label: 'Clouds', accent: '#60A5FA' },
  { day: 'Day 6', label: 'Clear', accent: '#4CC39B' },
  { day: 'Day 7', label: 'Mild', accent: '#38BDF8' },
]

const JOURNEY = [
  {
    num: '01',
    tag: 'Foundation',
    accent: '#6394FF',
    metric: 'Exact Scheduling',
    title: 'Unmissable Alarm Core',
    text: 'Engineered exact-alarm scheduling, wake locks, full-screen intent, and boot restore so Mornix rings reliably on locked or rebooted phones.',
  },
  {
    num: '02',
    tag: 'Wake Verification',
    accent: '#F0B262',
    metric: '9 Modes + Combos',
    title: '9 Missions & Combo Chaining',
    text: 'Expanded from core puzzles to Math, Memory, Typing, Shake, Walk Steps, Photo Spot, QR, NFC, and Barcode — chainable back-to-back.',
  },
  {
    num: '03',
    tag: 'Daily Companion',
    accent: '#4CC39B',
    metric: 'Zero API Keys',
    title: 'Sleep, Weather, AQI & Forecast',
    text: 'Added 90-minute sleep cycles, 10 offline ambient sounds, Pomodoro focus timers, Wake-Up Score heatmaps, and keyless Open-Meteo weather + AQI.',
  },
  {
    num: '04',
    tag: 'v1.0.2 Launch',
    accent: '#9A84FF',
    metric: 'Liquid Glass UI',
    title: 'Zero Ads & Indus Appstore',
    text: 'Refined the floating Liquid Glass dock, Wake-Up Check, Sound Power-Up, 6 themes, and signed Android build for PhonePe Indus Appstore.',
  },
]

const PERMISSIONS = [
  {
    name: 'Notifications & Exact Alarms',
    status: 'Required',
    accent: '#6394FF',
    detail: 'Needed strictly so your alarms ring on time when the screen is locked or the app is closed.',
  },
  {
    name: 'Camera',
    status: 'Optional',
    accent: '#F0B262',
    detail: 'Used only during QR Code, Barcode, or Photo Spot missions. Photos are handled strictly on-device.',
  },
  {
    name: 'Location',
    status: 'Optional',
    accent: '#4CC39B',
    detail: 'Used only to fetch keyless local weather, AQI, and 7-day forecast from Open-Meteo. Never stored in ads or profiles.',
  },
  {
    name: 'Motion & Sensors',
    status: 'Optional',
    accent: '#14B8A6',
    detail: 'Powers Shake Phone and Walk Steps wake-up missions locally on your phone.',
  },
  {
    name: 'NFC',
    status: 'Optional',
    accent: '#06B6D4',
    detail: 'Used only when you choose the Tap NFC Tag dismissal mission.',
  },
]

const STACK = [
  { name: 'React Native', role: '0.88.2 Native UI', category: 'Core', accent: '#6394FF' },
  { name: 'Expo SDK 58', role: 'Android Runtime', category: 'Runtime', accent: '#9A84FF' },
  { name: 'Expo Router', role: 'Typed Navigation', category: 'Routing', accent: '#60A5FA' },
  { name: 'Expo Audio', role: '16 Alarm + 10 Sleep', category: 'Sound', accent: '#4CC39B' },
  { name: 'Open-Meteo', role: 'Keyless Weather & AQI', category: 'Weather', accent: '#F0B262' },
  { name: 'Sensors & NFC', role: 'QR, Steps, Photo & Tag', category: 'Missions', accent: '#F06A7E' },
  { name: 'Next.js 14', role: 'Product Website', category: 'Web', accent: '#C084FC' },
  { name: 'Indus Appstore', role: 'PhonePe Distribution', category: 'Store', accent: '#8B7EF8' },
]

function MissionIcon({ id }: { id: string }) {
  switch (id) {
    case 'math':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <rect x="4" y="2" width="16" height="20" rx="3" />
          <line x1="8" y1="7" x2="16" y2="7" />
          <line x1="8" y1="12" x2="10" y2="12" />
          <line x1="14" y1="12" x2="16" y2="12" />
          <line x1="8" y1="16" x2="10" y2="16" />
          <line x1="14" y1="16" x2="16" y2="16" />
        </svg>
      )
    case 'memory':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="3" width="7" height="7" rx="2" />
          <rect x="14" y="3" width="7" height="7" rx="2" />
          <rect x="3" y="14" width="7" height="7" rx="2" />
          <rect x="14" y="14" width="7" height="7" rx="2" />
        </svg>
      )
    case 'typing':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <rect x="2" y="5" width="20" height="14" rx="3" />
          <path d="M6 9h.01M10 9h.01M14 9h.01M18 9h.01M6 13h.01M18 13h.01M8 15h8" />
        </svg>
      )
    case 'shake':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <rect x="7" y="4" width="10" height="16" rx="2" />
          <path d="M3 9c-1 2-1 4 0 6M21 9c1 2 1 4 0 6" />
        </svg>
      )
    case 'steps':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="13" cy="5" r="2" />
          <path d="M9 21l2-6-3-3 3-3 3 3 3 1M14 15l2 6" />
        </svg>
      )
    case 'photo':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
          <circle cx="12" cy="13" r="4" />
        </svg>
      )
    case 'qr':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="3" width="7" height="7" rx="1" />
          <rect x="3" y="14" width="7" height="7" rx="1" />
          <path d="M14 14h3v3h-3zM20 14v.01M17 20h4M20 17v3" />
        </svg>
      )
    case 'nfc':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 8.32a7.43 7.43 0 0 1 0 7.36M9.46 6.21a11.76 11.76 0 0 1 0 11.58M12.91 4.1a15.91 15.91 0 0 1 .01 15.8M16.37 2a20.16 20.16 0 0 1 0 20" />
        </svg>
      )
    default:
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 5v14M7 5v14M10 5v14M14 5v14M17 5v14M21 5v14" />
        </svg>
      )
  }
}

function ReliabilityIcon({ id }: { id: string }) {
  switch (id) {
    case 'wakeup-check':
      return (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      )
    case 'power-up':
      return (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
          <path d="M15.54 8.46a5 5 0 0 1 0 7.07M19.07 4.93a10 10 0 0 1 0 14.14" />
        </svg>
      )
    case 'exact':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="13" r="8" />
          <path d="M12 9v4l2.5 2.5M5 3L2 6M22 6l-3-3" />
        </svg>
      )
    case 'boot':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 12a9 9 0 1 1-3-6.7L21 8" />
          <path d="M21 3v5h-5" />
        </svg>
      )
    case 'audio':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 18V5l12-2v13" />
          <circle cx="6" cy="18" r="3" />
          <circle cx="18" cy="16" r="3" />
        </svg>
      )
    default:
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 14l4-4" />
          <path d="M3.34 19a10 10 0 1 1 17.32 0" />
        </svg>
      )
  }
}

export default function AboutPage() {
  return (
    <>
      <Header />
      <main id="main-content" className="lg-root">
        <style>{`
          .lg-root {
            position: relative;
            min-height: 100vh;
            padding: 120px 0 104px;
            overflow: clip;
          }
          .lg-grid-bg {
            position: absolute;
            inset: 0 0 auto 0;
            height: 760px;
            pointer-events: none;
            background-image:
              linear-gradient(color-mix(in srgb, var(--text) 4%, transparent) 1px, transparent 1px),
              linear-gradient(90deg, color-mix(in srgb, var(--text) 4%, transparent) 1px, transparent 1px);
            background-size: 48px 48px;
            mask-image: radial-gradient(ellipse 78% 68% at 50% 14%, #000 18%, transparent 100%);
            -webkit-mask-image: radial-gradient(ellipse 78% 68% at 50% 14%, #000 18%, transparent 100%);
          }
          .lg-orb-a,
          .lg-orb-b,
          .lg-orb-c {
            position: absolute;
            border-radius: 9999px;
            filter: blur(130px);
            pointer-events: none;
          }
          .lg-orb-a {
            width: 620px;
            height: 400px;
            top: -150px;
            left: 50%;
            transform: translateX(-50%);
            background: var(--accent);
            opacity: 0.30;
          }
          .lg-orb-b {
            width: 480px;
            height: 360px;
            top: 480px;
            right: -130px;
            background: var(--accent-2);
            opacity: 0.20;
          }
          .lg-orb-c {
            width: 460px;
            height: 360px;
            top: 1480px;
            left: -140px;
            background: #4CC39B;
            opacity: 0.14;
          }

          .lg-wrap {
            position: relative;
            z-index: 1;
            display: flex;
            flex-direction: column;
            gap: 88px;
          }

          /* ── Shared Apple Liquid Glass Surface ── */
          .lg-glass {
            position: relative;
            border-radius: 30px;
            border: 1px solid color-mix(in srgb, var(--border-strong) 88%, transparent);
            background:
              linear-gradient(
                145deg,
                color-mix(in srgb, var(--rim) 16%, transparent) 0%,
                transparent 42%,
                color-mix(in srgb, var(--accent) 4%, transparent) 100%
              ),
              var(--card-glass);
            backdrop-filter: blur(26px) saturate(165%);
            -webkit-backdrop-filter: blur(26px) saturate(165%);
            box-shadow:
              inset 0 1px 0 color-mix(in srgb, var(--rim) 90%, transparent),
              inset 0 -1px 0 color-mix(in srgb, var(--text) 4%, transparent),
              0 28px 72px -34px rgba(2, 6, 18, 0.72);
            overflow: hidden;
          }
          [data-theme="daylight"] .lg-glass {
            box-shadow:
              inset 0 1.5px 0 rgba(255, 255, 255, 0.98),
              inset 0 -1px 0 rgba(15, 23, 42, 0.04),
              0 24px 60px -30px rgba(15, 23, 42, 0.16);
          }
          .lg-specular-rim {
            position: absolute;
            top: 0;
            left: 28px;
            right: 28px;
            height: 1.5px;
            background: linear-gradient(
              90deg,
              transparent,
              color-mix(in srgb, var(--rim) 100%, #fff),
              transparent
            );
            opacity: 0.78;
            pointer-events: none;
          }

          /* ── Section Heads ── */
          .lg-sec-head {
            text-align: center;
            max-width: 720px;
            margin: 0 auto 36px;
          }
          .lg-eyebrow {
            display: inline-flex;
            align-items: center;
            gap: 8px;
            padding: 5px 13px;
            border-radius: 9999px;
            border: 1px solid color-mix(in srgb, var(--accent) 34%, var(--border-strong));
            background: color-mix(in srgb, var(--accent) 11%, transparent);
            box-shadow: inset 0 1px 0 var(--rim);
            font-size: 10.5px;
            font-weight: 700;
            letter-spacing: 0.14em;
            text-transform: uppercase;
            color: var(--accent);
          }
          .lg-sec-title {
            font-size: clamp(2rem, 4vw, 3rem);
            font-weight: 700;
            letter-spacing: -0.036em;
            line-height: 1.08;
            color: var(--text);
            margin-top: 14px;
          }
          .lg-sec-sub {
            font-size: clamp(0.98rem, 1.3vw, 1.08rem);
            line-height: 1.66;
            color: var(--text-secondary);
            margin-top: 12px;
          }

          /* ── 1. Launch Hero ── */
          .lg-hero {
            padding: 56px 46px 42px;
            border-radius: 38px;
            text-align: center;
            background:
              radial-gradient(85% 65% at 50% 0%, color-mix(in srgb, var(--accent) 22%, transparent), transparent 62%),
              radial-gradient(60% 60% at 90% 100%, color-mix(in srgb, var(--accent-2) 15%, transparent), transparent 65%),
              var(--card-glass);
          }
          .lg-crest-wrap {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            position: relative;
            width: 102px;
            height: 102px;
            border-radius: 30px;
            padding: 8px;
            border: 1px solid color-mix(in srgb, var(--accent) 42%, var(--rim));
            background: linear-gradient(
              145deg,
              color-mix(in srgb, var(--accent) 24%, transparent),
              color-mix(in srgb, var(--accent-2) 14%, transparent)
            );
            box-shadow:
              inset 0 1.5px 0 rgba(255, 255, 255, 0.42),
              0 24px 64px -16px var(--accent-glow);
            margin-bottom: 22px;
          }
          .lg-crest {
            width: 100%;
            height: 100%;
            border-radius: 23px;
            overflow: hidden;
            background: #040713;
            border: 1px solid rgba(255, 255, 255, 0.16);
          }
          .lg-crest img {
            width: 100%;
            height: 100%;
            object-fit: cover;
            display: block;
          }
          .lg-hero-pills {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            justify-content: center;
            gap: 10px;
            margin-bottom: 18px;
          }
          .lg-pill-muted {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            padding: 6px 13px;
            border-radius: 9999px;
            border: 1px solid var(--border-strong);
            background: color-mix(in srgb, var(--text) 4%, transparent);
            box-shadow: inset 0 1px 0 var(--rim);
            font-size: 11.5px;
            font-weight: 600;
            color: var(--text-secondary);
          }
          .lg-hero-title {
            font-size: clamp(2.55rem, 6vw, 4.55rem);
            font-weight: 700;
            line-height: 1.02;
            letter-spacing: -0.042em;
            color: var(--text);
            max-width: 860px;
            margin: 0 auto 18px;
          }
          .lg-hero-sub {
            font-size: clamp(1.02rem, 1.5vw, 1.2rem);
            line-height: 1.66;
            color: var(--text-secondary);
            max-width: 680px;
            margin: 0 auto 30px;
          }
          .lg-hero-actions {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            justify-content: center;
            gap: 12px;
            margin-bottom: 38px;
          }
          .lg-metric-strip {
            display: grid;
            grid-template-columns: repeat(4, minmax(0, 1fr));
            gap: 12px;
            padding: 16px;
            border-radius: 26px;
            border: 1px solid var(--border);
            background: color-mix(in srgb, var(--surface-sunken) 80%, transparent);
            box-shadow: inset 0 1px 0 color-mix(in srgb, var(--rim) 55%, transparent);
          }
          .lg-metric-cell {
            padding: 14px 12px;
            border-radius: 18px;
            border: 1px solid transparent;
            transition: background 200ms ease, border-color 200ms ease;
          }
          .lg-metric-cell:hover {
            background: color-mix(in srgb, var(--m-accent) 9%, transparent);
            border-color: color-mix(in srgb, var(--m-accent) 30%, transparent);
          }
          .lg-metric-val {
            font-size: clamp(1.8rem, 3vw, 2.35rem);
            font-weight: 700;
            letter-spacing: -0.035em;
            line-height: 1.05;
            font-variant-numeric: tabular-nums;
          }
          .lg-metric-lbl {
            font-size: 13px;
            font-weight: 700;
            color: var(--text);
            margin-top: 5px;
          }
          .lg-metric-sub {
            font-size: 11.5px;
            color: var(--text-muted);
            margin-top: 2px;
          }

          /* ── 2. Manifesto Strip ── */
          .lg-pledge-strip {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            justify-content: center;
            gap: 10px;
            padding: 18px 22px;
            border-radius: 9999px;
          }
          .lg-pledge-pill {
            display: inline-flex;
            align-items: center;
            gap: 7px;
            padding: 8px 15px;
            border-radius: 9999px;
            border: 1px solid color-mix(in srgb, #4CC39B 34%, var(--border));
            background: color-mix(in srgb, #4CC39B 10%, transparent);
            box-shadow: inset 0 1px 0 var(--rim);
            font-size: 12.5px;
            font-weight: 700;
            color: var(--text);
            white-space: nowrap;
          }
          .lg-pledge-check {
            width: 17px;
            height: 17px;
            border-radius: 9999px;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            background: color-mix(in srgb, #4CC39B 22%, transparent);
            color: #4CC39B;
            flex-shrink: 0;
          }

          /* ── 3. 9 Wake-Up Missions Grid + Combo Strip ── */
          .lg-missions-grid {
            display: grid;
            grid-template-columns: repeat(3, minmax(0, 1fr));
            gap: 15px;
          }
          .lg-mission-card {
            padding: 24px;
            border-radius: 26px;
            background:
              radial-gradient(90% 80% at 0% 0%, color-mix(in srgb, var(--ms-accent) 16%, transparent), transparent 64%),
              var(--card-glass);
            display: flex;
            flex-direction: column;
            gap: 11px;
            transition: transform 240ms cubic-bezier(0.22, 1, 0.36, 1), border-color 220ms ease, box-shadow 240ms ease;
          }
          .lg-mission-card:hover {
            transform: translateY(-4px);
            border-color: color-mix(in srgb, var(--ms-accent) 56%, var(--border-strong));
            box-shadow:
              inset 0 1px 0 var(--rim),
              0 24px 52px -28px color-mix(in srgb, var(--ms-accent) 52%, transparent);
          }
          .lg-mission-top {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 10px;
          }
          .lg-mission-icon {
            width: 44px;
            height: 44px;
            border-radius: 15px;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            color: var(--ms-accent);
            background: color-mix(in srgb, var(--ms-accent) 16%, transparent);
            border: 1px solid color-mix(in srgb, var(--ms-accent) 42%, transparent);
            box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.25);
          }
          .lg-mission-cat {
            font-size: 10px;
            font-weight: 700;
            letter-spacing: 0.1em;
            text-transform: uppercase;
            padding: 4px 10px;
            border-radius: 9999px;
            color: var(--ms-accent);
            background: color-mix(in srgb, var(--ms-accent) 13%, transparent);
            border: 1px solid color-mix(in srgb, var(--ms-accent) 32%, transparent);
          }
          .lg-mission-card h3 {
            font-size: 18px;
            font-weight: 700;
            letter-spacing: -0.02em;
            color: var(--text);
          }
          .lg-mission-card p {
            font-size: 13.5px;
            line-height: 1.62;
            color: var(--text-secondary);
            flex: 1;
          }
          .lg-mission-tag {
            font-size: 11px;
            font-weight: 700;
            color: var(--ms-accent);
            padding-top: 10px;
            border-top: 1px solid color-mix(in srgb, var(--ms-accent) 18%, var(--border));
          }

          .lg-combo-bar {
            margin-top: 18px;
            padding: 24px 28px;
            border-radius: 26px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 24px;
            background:
              linear-gradient(90deg, color-mix(in srgb, var(--accent) 14%, transparent), color-mix(in srgb, var(--accent-2) 12%, transparent)),
              var(--card-glass);
          }
          .lg-combo-copy {
            max-width: 440px;
          }
          .lg-combo-copy h3 {
            font-size: 19px;
            font-weight: 700;
            letter-spacing: -0.02em;
            color: var(--text);
          }
          .lg-combo-copy p {
            font-size: 13.5px;
            color: var(--text-secondary);
            margin-top: 4px;
            line-height: 1.55;
          }
          .lg-combo-flow {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 10px;
          }
          .lg-combo-node {
            display: inline-flex;
            align-items: center;
            gap: 7px;
            padding: 10px 16px;
            border-radius: 9999px;
            font-size: 12.5px;
            font-weight: 700;
            color: var(--text);
            border: 1px solid color-mix(in srgb, var(--cn-accent) 46%, var(--border));
            background: color-mix(in srgb, var(--cn-accent) 16%, transparent);
            box-shadow: inset 0 1px 0 var(--rim);
          }
          .lg-combo-arrow {
            color: var(--text-muted);
            font-weight: 700;
            font-size: 15px;
          }

          /* ── 4. Heavy-Sleeper Reliability Bento ── */
          .lg-bento {
            display: grid;
            grid-template-columns: repeat(4, minmax(0, 1fr));
            gap: 15px;
          }
          .lg-bento-card {
            padding: 26px;
            border-radius: 26px;
            background:
              radial-gradient(95% 85% at 0% 0%, color-mix(in srgb, var(--b-accent) 15%, transparent), transparent 64%),
              var(--card-glass);
            display: flex;
            flex-direction: column;
            gap: 10px;
            transition: transform 240ms cubic-bezier(0.22, 1, 0.36, 1), border-color 220ms ease;
          }
          .lg-bento-card.is-wide {
            grid-column: span 2;
            padding: 30px;
          }
          .lg-bento-card:hover {
            transform: translateY(-3px);
            border-color: color-mix(in srgb, var(--b-accent) 52%, var(--border-strong));
          }
          .lg-bento-top {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 10px;
            margin-bottom: 4px;
          }
          .lg-bento-icon {
            width: 44px;
            height: 44px;
            border-radius: 14px;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            color: var(--b-accent);
            background: color-mix(in srgb, var(--b-accent) 16%, transparent);
            border: 1px solid color-mix(in srgb, var(--b-accent) 42%, transparent);
            box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.25);
          }
          .lg-bento-badge {
            font-size: 10px;
            font-weight: 700;
            letter-spacing: 0.1em;
            text-transform: uppercase;
            padding: 4px 10px;
            border-radius: 9999px;
            color: var(--b-accent);
            background: color-mix(in srgb, var(--b-accent) 13%, transparent);
            border: 1px solid color-mix(in srgb, var(--b-accent) 34%, transparent);
          }
          .lg-bento-card h3 {
            font-size: 20px;
            font-weight: 700;
            letter-spacing: -0.024em;
            color: var(--text);
          }
          .lg-bento-lead {
            font-size: 13.5px;
            font-weight: 700;
            color: var(--b-accent);
            margin-top: -4px;
          }
          .lg-bento-card p {
            font-size: 13.8px;
            line-height: 1.64;
            color: var(--text-secondary);
          }

          /* ── 5. Keyless Weather + AQI + 7-Day Spotlight ── */
          .lg-weather-card {
            display: grid;
            grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr);
            gap: 36px;
            align-items: center;
            padding: 42px;
            border-radius: 34px;
            background:
              radial-gradient(80% 90% at 10% 0%, rgba(76, 195, 155, 0.16), transparent 62%),
              radial-gradient(75% 85% at 95% 100%, rgba(99, 148, 255, 0.16), transparent 62%),
              var(--card-glass);
          }
          .lg-weather-title {
            font-size: clamp(1.85rem, 3.4vw, 2.55rem);
            font-weight: 700;
            letter-spacing: -0.032em;
            line-height: 1.08;
            color: var(--text);
            margin: 14px 0;
          }
          .lg-weather-copy {
            font-size: 1rem;
            line-height: 1.66;
            color: var(--text-secondary);
            margin-bottom: 22px;
          }
          .lg-weather-points {
            display: flex;
            flex-direction: column;
            gap: 11px;
          }
          .lg-weather-point {
            display: flex;
            align-items: center;
            gap: 11px;
            font-size: 14px;
            font-weight: 500;
            color: var(--text);
          }
          .lg-weather-dot {
            width: 8px;
            height: 8px;
            border-radius: 9999px;
            flex-shrink: 0;
          }

          .lg-wx-preview {
            padding: 24px;
            border-radius: 26px;
            border: 1px solid color-mix(in srgb, var(--rim) 40%, var(--border-strong));
            background:
              linear-gradient(155deg, color-mix(in srgb, #4CC39B 11%, transparent), color-mix(in srgb, #6394FF 10%, transparent)),
              color-mix(in srgb, var(--surface-sunken) 84%, transparent);
            box-shadow: inset 0 1px 0 var(--rim);
            display: flex;
            flex-direction: column;
            gap: 16px;
          }
          .lg-wx-head {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
          }
          .lg-wx-label {
            font-size: 11px;
            font-weight: 700;
            letter-spacing: 0.1em;
            text-transform: uppercase;
            color: var(--text-secondary);
          }
          .lg-wx-aqi {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            padding: 5px 11px;
            border-radius: 9999px;
            border: 1px solid color-mix(in srgb, #4CC39B 45%, transparent);
            background: color-mix(in srgb, #4CC39B 16%, transparent);
            color: #4CC39B;
            font-size: 11px;
            font-weight: 700;
          }
          .lg-wx-hero-row {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 14px;
            padding: 16px 18px;
            border-radius: 20px;
            border: 1px solid var(--border);
            background: color-mix(in srgb, var(--card) 70%, transparent);
          }
          .lg-wx-main-title {
            font-size: 19px;
            font-weight: 700;
            color: var(--text);
            letter-spacing: -0.02em;
          }
          .lg-wx-main-sub {
            font-size: 12.5px;
            color: var(--text-secondary);
            margin-top: 2px;
          }
          .lg-wx-sun {
            width: 48px;
            height: 48px;
            border-radius: 16px;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            color: #F0B262;
            background: color-mix(in srgb, #F0B262 18%, transparent);
            border: 1px solid color-mix(in srgb, #F0B262 40%, transparent);
            flex-shrink: 0;
          }
          .lg-wx-days {
            display: grid;
            grid-template-columns: repeat(7, minmax(0, 1fr));
            gap: 6px;
          }
          .lg-wx-day {
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 6px;
            padding: 10px 4px;
            border-radius: 14px;
            border: 1px solid var(--border);
            background: color-mix(in srgb, var(--card) 58%, transparent);
            text-align: center;
          }
          .lg-wx-day-name {
            font-size: 10px;
            font-weight: 700;
            color: var(--text-muted);
          }
          .lg-wx-day-bar {
            width: 16px;
            height: 4px;
            border-radius: 9999px;
          }
          .lg-wx-day-lbl {
            font-size: 9.5px;
            font-weight: 600;
            color: var(--text-secondary);
          }
          .lg-wx-footnote {
            font-size: 11px;
            color: var(--text-muted);
            text-align: right;
          }

          /* ── 6. Creator & Philosophy ── */
          .lg-creator-card {
            display: grid;
            grid-template-columns: minmax(250px, 0.72fr) minmax(0, 1.28fr);
            gap: 40px;
            align-items: center;
            padding: 40px;
            border-radius: 34px;
            background:
              radial-gradient(85% 90% at 100% 0%, color-mix(in srgb, var(--accent-2) 15%, transparent), transparent 60%),
              var(--card-glass);
          }
          .lg-portrait-ring {
            position: relative;
            width: 100%;
            max-width: 316px;
            aspect-ratio: 4 / 5;
            margin: 0 auto;
            padding: 3px;
            border-radius: 30px;
            background: var(--gradient-accent);
            box-shadow: 0 28px 66px -22px var(--accent-glow);
          }
          .lg-portrait-inner {
            position: relative;
            width: 100%;
            height: 100%;
            border-radius: 27px;
            overflow: hidden;
            background: #040713;
          }
          .lg-portrait-inner img {
            width: 100%;
            height: 100%;
            object-fit: cover;
            object-position: center 15%;
            display: block;
          }
          .lg-portrait-scrim {
            position: absolute;
            inset: 0;
            background: linear-gradient(180deg, rgba(4,7,19,0.28) 0%, transparent 32%, transparent 58%, rgba(4,7,19,0.88) 100%);
            pointer-events: none;
          }
          .lg-portrait-badge {
            position: absolute;
            left: 14px;
            right: 14px;
            bottom: 14px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 10px;
            padding: 13px 15px;
            border-radius: 20px;
            border: 1px solid rgba(255, 255, 255, 0.2);
            background: rgba(6, 10, 22, 0.76);
            backdrop-filter: blur(16px);
            -webkit-backdrop-filter: blur(16px);
            color: #FFFFFF;
          }
          .lg-portrait-name {
            font-size: 15.5px;
            font-weight: 700;
          }
          .lg-portrait-role {
            font-size: 11px;
            color: rgba(255, 255, 255, 0.76);
            margin-top: 2px;
          }
          .lg-live-pill {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            padding: 5px 10px;
            border-radius: 9999px;
            border: 1px solid rgba(76, 195, 155, 0.45);
            background: rgba(76, 195, 155, 0.2);
            color: #A7F3D0;
            font-size: 10px;
            font-weight: 700;
            letter-spacing: 0.06em;
            text-transform: uppercase;
            flex-shrink: 0;
          }
          .lg-live-dot {
            width: 6.5px;
            height: 6.5px;
            border-radius: 9999px;
            background: #4CC39B;
          }
          .lg-creator-title {
            font-size: clamp(1.8rem, 3.2vw, 2.45rem);
            font-weight: 700;
            letter-spacing: -0.03em;
            line-height: 1.1;
            color: var(--text);
            margin: 14px 0;
          }
          .lg-creator-bio {
            font-size: 1rem;
            line-height: 1.72;
            color: var(--text-secondary);
            margin-bottom: 14px;
          }
          .lg-creator-actions {
            display: flex;
            flex-wrap: wrap;
            gap: 12px;
            margin-top: 22px;
          }

          /* ── Journey ── */
          .lg-journey {
            display: grid;
            grid-template-columns: repeat(4, minmax(0, 1fr));
            gap: 14px;
            margin-top: 20px;
          }
          .lg-chapter {
            padding: 24px 22px 20px;
            border-radius: 24px;
            background:
              radial-gradient(100% 75% at 0% 0%, color-mix(in srgb, var(--ch-accent) 14%, transparent), transparent 64%),
              var(--card-glass);
            display: flex;
            flex-direction: column;
            gap: 10px;
          }
          .lg-ch-top {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
          }
          .lg-ch-tag {
            font-size: 10px;
            font-weight: 700;
            letter-spacing: 0.08em;
            text-transform: uppercase;
            padding: 4px 10px;
            border-radius: 9999px;
            color: var(--ch-accent);
            background: color-mix(in srgb, var(--ch-accent) 15%, transparent);
            border: 1px solid color-mix(in srgb, var(--ch-accent) 34%, transparent);
          }
          .lg-ch-num {
            font-size: 1.05rem;
            font-weight: 700;
            color: var(--ch-accent);
            opacity: 0.7;
            font-variant-numeric: tabular-nums;
          }
          .lg-chapter h3 {
            font-size: 16.5px;
            font-weight: 700;
            color: var(--text);
            letter-spacing: -0.015em;
          }
          .lg-chapter p {
            font-size: 13.2px;
            line-height: 1.6;
            color: var(--text-secondary);
            flex: 1;
          }
          .lg-ch-foot {
            padding-top: 10px;
            border-top: 1px solid color-mix(in srgb, var(--ch-accent) 18%, var(--border));
            font-size: 11px;
            font-weight: 700;
            color: var(--ch-accent);
          }

          /* ── 7. Privacy & Permissions Transparency ── */
          .lg-privacy-card {
            padding: 36px;
            border-radius: 32px;
          }
          .lg-perm-rows {
            display: flex;
            flex-direction: column;
          }
          .lg-perm-row {
            display: grid;
            grid-template-columns: minmax(190px, 0.32fr) 92px minmax(0, 1fr);
            gap: 16px;
            align-items: center;
            padding: 16px 0;
            border-bottom: 1px solid var(--border);
          }
          .lg-perm-row:last-child {
            border-bottom: none;
            padding-bottom: 4px;
          }
          .lg-perm-name {
            font-size: 14.5px;
            font-weight: 700;
            color: var(--text);
          }
          .lg-perm-status {
            display: inline-flex;
            justify-content: center;
            font-size: 10.5px;
            font-weight: 700;
            letter-spacing: 0.06em;
            text-transform: uppercase;
            padding: 4px 10px;
            border-radius: 9999px;
            color: var(--pr-accent);
            background: color-mix(in srgb, var(--pr-accent) 14%, transparent);
            border: 1px solid color-mix(in srgb, var(--pr-accent) 34%, transparent);
          }
          .lg-perm-detail {
            font-size: 13.5px;
            line-height: 1.56;
            color: var(--text-secondary);
          }
          .lg-privacy-foot {
            margin-top: 22px;
            padding-top: 18px;
            border-top: 1px solid var(--border-strong);
            display: flex;
            flex-wrap: wrap;
            gap: 12px 24px;
            font-size: 13px;
            font-weight: 600;
            color: var(--text);
          }

          /* ── Feedback ── */
          .lg-feedback-wrap {
            max-width: 780px;
            width: 100%;
            margin: 0 auto;
          }

          /* ── Tech Stack ── */
          .lg-stack {
            display: grid;
            grid-template-columns: repeat(4, minmax(0, 1fr));
            gap: 13px;
          }
          .lg-stack-item {
            padding: 20px;
            border-radius: 22px;
            transition: transform 200ms ease, border-color 200ms ease;
          }
          .lg-stack-item:hover {
            transform: translateY(-2px);
            border-color: color-mix(in srgb, var(--st-accent) 55%, var(--border-strong));
          }
          .lg-stack-top {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
          }
          .lg-stack-dot {
            width: 8px;
            height: 8px;
            border-radius: 9999px;
            background: var(--st-accent);
            box-shadow: 0 0 10px var(--st-accent);
          }
          .lg-stack-cat {
            font-size: 10px;
            font-weight: 700;
            letter-spacing: 0.08em;
            text-transform: uppercase;
            color: var(--text-muted);
          }
          .lg-stack-name {
            font-size: 15.5px;
            font-weight: 700;
            color: var(--text);
            margin-top: 8px;
          }
          .lg-stack-role {
            font-size: 12.5px;
            color: var(--text-secondary);
            margin-top: 2px;
          }

          /* ── Closing CTA ── */
          .lg-cta {
            padding: 54px 40px;
            border-radius: 36px;
            text-align: center;
            background:
              radial-gradient(75% 110% at 50% 0%, color-mix(in srgb, var(--accent) 24%, transparent), transparent 64%),
              radial-gradient(60% 100% at 88% 100%, color-mix(in srgb, var(--accent-2) 18%, transparent), transparent 66%),
              var(--card-glass);
          }
          .lg-cta-logo {
            width: 64px;
            height: 64px;
            border-radius: 20px;
            overflow: hidden;
            margin: 0 auto 18px;
            border: 1px solid color-mix(in srgb, var(--rim) 70%, var(--accent));
            background: #040713;
            box-shadow: 0 18px 44px -12px var(--accent-glow);
          }
          .lg-cta-logo img {
            width: 100%;
            height: 100%;
            object-fit: cover;
            display: block;
          }
          .lg-cta-title {
            font-size: clamp(2rem, 3.8vw, 3rem);
            font-weight: 700;
            letter-spacing: -0.035em;
            color: var(--text);
            line-height: 1.08;
            margin-top: 12px;
          }
          .lg-cta-sub {
            font-size: 1.02rem;
            line-height: 1.65;
            color: var(--text-secondary);
            max-width: 560px;
            margin: 12px auto 28px;
          }
          .lg-cta-actions {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            justify-content: center;
            gap: 12px;
          }

          /* ── Responsive ── */
          @media (max-width: 1040px) {
            .lg-missions-grid {
              grid-template-columns: repeat(2, minmax(0, 1fr));
            }
            .lg-journey {
              grid-template-columns: repeat(2, minmax(0, 1fr));
            }
            .lg-bento {
              grid-template-columns: repeat(2, minmax(0, 1fr));
            }
            .lg-bento-card.is-wide {
              grid-column: span 2;
            }
            .lg-combo-bar {
              flex-direction: column;
              align-items: flex-start;
            }
          }
          @media (max-width: 880px) {
            .lg-weather-card,
            .lg-creator-card {
              grid-template-columns: 1fr;
              padding: 30px;
              gap: 28px;
            }
            .lg-stack {
              grid-template-columns: repeat(2, minmax(0, 1fr));
            }
            .lg-perm-row {
              grid-template-columns: 1fr auto;
              gap: 8px 12px;
            }
            .lg-perm-detail {
              grid-column: 1 / -1;
            }
            .lg-pledge-strip {
              border-radius: 26px;
            }
          }
          @media (max-width: 680px) {
            .lg-hero {
              padding: 40px 22px 28px;
              border-radius: 28px;
            }
            .lg-metric-strip {
              grid-template-columns: repeat(2, minmax(0, 1fr));
            }
            .lg-wx-days {
              grid-template-columns: repeat(4, minmax(0, 1fr));
            }
          }
          @media (max-width: 560px) {
            .lg-root {
              padding: 100px 0 76px;
            }
            .lg-wrap {
              gap: 64px;
            }
            .lg-missions-grid,
            .lg-bento,
            .lg-journey,
            .lg-stack {
              grid-template-columns: 1fr;
            }
            .lg-bento-card.is-wide {
              grid-column: span 1;
            }
            .lg-privacy-card,
            .lg-cta {
              padding: 28px 22px;
            }
          }
          @media (prefers-reduced-motion: reduce) {
            .lg-mission-card,
            .lg-bento-card,
            .lg-stack-item,
            .lg-metric-cell {
              transition: none !important;
            }
          }
        `}</style>

        <div className="lg-grid-bg" aria-hidden="true" />
        <div className="lg-orb-a" aria-hidden="true" />
        <div className="lg-orb-b" aria-hidden="true" />
        <div className="lg-orb-c" aria-hidden="true" />

        <div className="bda-container lg-wrap">
          {/* 1. Liquid Glass Launch Hero */}
          <section className="lg-glass lg-hero" aria-labelledby="about-heading">
            <div className="lg-specular-rim" aria-hidden="true" />

            <div className="lg-crest-wrap">
              <div className="lg-crest">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/logo.png" alt="Mornix app icon" width={86} height={86} />
              </div>
            </div>

            <div className="lg-hero-pills">
              <span className="bda-chip">
                <span className="bda-status-dot" aria-hidden="true" />
                Mornix v1.0.2
              </span>
              <span className="lg-pill-muted">PhonePe Indus Appstore</span>
              <span className="lg-pill-muted">Zero Ads · Offline-First</span>
            </div>

            <h1 id="about-heading" className="lg-hero-title">
              Every morning, <span className="bda-text-gradient">unmissable.</span>
            </h1>

            <p className="lg-hero-sub">
              An ultra-crisp Android alarm clock engineered with Liquid Glass precision,
              9 anti-snooze wake-up missions, combo chaining, heavy-sleeper safeguards,
              and keyless live weather + AQI — with zero ads forever.
            </p>

            <div className="lg-hero-actions">
              <Link href="/#download" className="bda-btn bda-btn-primary">
                Download Mornix
              </Link>
              <a href="#missions" className="bda-btn bda-btn-ghost">
                Explore 9 Missions
              </a>
              <a
                href={`mailto:${SUPPORT_EMAIL}?subject=Mornix%20Feedback`}
                className="bda-btn bda-btn-ghost"
              >
                Email Creator
              </a>
            </div>

            <div className="lg-metric-strip" aria-label="Verified app capabilities">
              {HERO_STATS.map((stat) => (
                <div
                  key={stat.label}
                  className="lg-metric-cell"
                  style={{ ['--m-accent' as string]: stat.accent }}
                >
                  <div className="lg-metric-val" style={{ color: stat.accent }}>
                    {stat.value}
                  </div>
                  <div className="lg-metric-lbl">{stat.label}</div>
                  <div className="lg-metric-sub">{stat.sub}</div>
                </div>
              ))}
            </div>
          </section>

          {/* 2. Zero-Ads & Offline-First Manifesto Strip */}
          <section className="lg-glass lg-pledge-strip" aria-label="Mornix zero-ads and privacy pledge">
            <div className="lg-specular-rim" aria-hidden="true" />
            {PLEDGE_ITEMS.map((item) => (
              <span key={item} className="lg-pledge-pill">
                <span className="lg-pledge-check" aria-hidden="true">
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </span>
                {item}
              </span>
            ))}
          </section>

          {/* 3. 9 Wake-Up Missions + Combo Chaining */}
          <section id="missions" aria-labelledby="missions-heading">
            <div className="lg-sec-head">
              <span className="lg-eyebrow">9 Wake-Up Missions</span>
              <h2 id="missions-heading" className="lg-sec-title">
                Proof you&apos;re awake. Not just a tap.
              </h2>
              <p className="lg-sec-sub">
                Pick from nine physical, mental, and motion missions — or chain multiple
                missions together so turning off your alarm actually gets you out of bed.
              </p>
            </div>

            <div className="lg-missions-grid">
              {MISSIONS.map((m) => (
                <article
                  key={m.id}
                  className="lg-glass lg-mission-card"
                  style={{ ['--ms-accent' as string]: m.accent }}
                >
                  <div className="lg-specular-rim" aria-hidden="true" />
                  <div className="lg-mission-top">
                    <span className="lg-mission-icon" aria-hidden="true">
                      <MissionIcon id={m.id} />
                    </span>
                    <span className="lg-mission-cat">{m.category}</span>
                  </div>
                  <h3>{m.name}</h3>
                  <p>{m.desc}</p>
                  <div className="lg-mission-tag">{m.tag}</div>
                </article>
              ))}
            </div>

            <div className="lg-glass lg-combo-bar">
              <div className="lg-specular-rim" aria-hidden="true" />
              <div className="lg-combo-copy">
                <h3>Combo Chaining</h3>
                <p>
                  One mission too easy? Stack multiple challenges in a row on a single alarm
                  so you must clear the whole sequence to dismiss.
                </p>
              </div>
              <div className="lg-combo-flow" aria-label="Example mission combo chain">
                <span className="lg-combo-node" style={{ ['--cn-accent' as string]: '#F59E0B' }}>
                  Shake Phone
                </span>
                <span className="lg-combo-arrow" aria-hidden="true">→</span>
                <span className="lg-combo-node" style={{ ['--cn-accent' as string]: '#3B82F6' }}>
                  Math Problems
                </span>
                <span className="lg-combo-arrow" aria-hidden="true">→</span>
                <span className="lg-combo-node" style={{ ['--cn-accent' as string]: '#10B981' }}>
                  Scan QR Code
                </span>
              </div>
            </div>
          </section>

          {/* 4. Heavy-Sleeper Reliability Bento Grid */}
          <section aria-labelledby="reliability-heading">
            <div className="lg-sec-head">
              <span className="lg-eyebrow">Heavy-Sleeper Reliability</span>
              <h2 id="reliability-heading" className="lg-sec-title">
                Engineered for mornings that can&apos;t miss.
              </h2>
              <p className="lg-sec-sub">
                From Wake-Up Check to Sound Power-Up and OS-level exact scheduling, every
                layer is built to beat deep sleep and survive restarts.
              </p>
            </div>

            <div className="lg-bento">
              {RELIABILITY_BENTO.map((card) => (
                <article
                  key={card.key}
                  className={`lg-glass lg-bento-card${card.wide ? ' is-wide' : ''}`}
                  style={{ ['--b-accent' as string]: card.accent }}
                >
                  <div className="lg-specular-rim" aria-hidden="true" />
                  <div className="lg-bento-top">
                    <span className="lg-bento-icon" aria-hidden="true">
                      <ReliabilityIcon id={card.key} />
                    </span>
                    <span className="lg-bento-badge">{card.badge}</span>
                  </div>
                  <h3>{card.title}</h3>
                  {card.lead && <div className="lg-bento-lead">{card.lead}</div>}
                  <p>{card.text}</p>
                </article>
              ))}
            </div>
          </section>

          {/* 5. Keyless Live Weather, AQI & 7-Day Forecast Spotlight */}
          <section aria-labelledby="weather-heading">
            <div className="lg-glass lg-weather-card">
              <div className="lg-specular-rim" aria-hidden="true" />
              <div>
                <span className="lg-eyebrow">Keyless Weather &amp; AQI</span>
                <h2 id="weather-heading" className="lg-weather-title">
                  Morning sky, air quality &amp; 7-day forecast — zero API keys.
                </h2>
                <p className="lg-weather-copy">
                  Open Mornix and see your local forecast instantly. Powered by Open-Meteo,
                  it delivers live conditions, Air Quality Index (AQI), and a 7-day outlook
                  without logins, API keys, or ad-supported weather clutter.
                </p>
                <div className="lg-weather-points">
                  <div className="lg-weather-point">
                    <span className="lg-weather-dot" style={{ background: '#4CC39B' }} />
                    Live local conditions &amp; Air Quality Index (AQI)
                  </div>
                  <div className="lg-weather-point">
                    <span className="lg-weather-dot" style={{ background: '#6394FF' }} />
                    Full 7-day outlook built straight into your morning view
                  </div>
                  <div className="lg-weather-point">
                    <span className="lg-weather-dot" style={{ background: '#F0B262' }} />
                    Zero API key setup, zero accounts, zero tracking profiles
                  </div>
                </div>
              </div>

              <div className="lg-wx-preview" aria-label="Illustrative weather and AQI layout preview">
                <div className="lg-wx-head">
                  <span className="lg-wx-label">Morning Forecast View</span>
                  <span className="lg-wx-aqi">AQI Integrated</span>
                </div>

                <div className="lg-wx-hero-row">
                  <div>
                    <div className="lg-wx-main-title">Keyless Live Weather</div>
                    <div className="lg-wx-main-sub">Conditions · Humidity · Wind · AQI</div>
                  </div>
                  <span className="lg-wx-sun" aria-hidden="true">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="4" />
                      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
                    </svg>
                  </span>
                </div>

                <div className="lg-wx-days">
                  {WEATHER_DAYS.map((d) => (
                    <div key={d.day} className="lg-wx-day">
                      <span className="lg-wx-day-name">{d.day}</span>
                      <span className="lg-wx-day-bar" style={{ background: d.accent }} />
                      <span className="lg-wx-day-lbl">{d.label}</span>
                    </div>
                  ))}
                </div>

                <div className="lg-wx-footnote">
                  Illustrative layout preview · Powered by Open-Meteo
                </div>
              </div>
            </div>
          </section>

          {/* 6. Creator & Philosophy + Journey */}
          <section id="developer" aria-labelledby="creator-heading">
            <div className="lg-glass lg-creator-card">
              <div className="lg-specular-rim" aria-hidden="true" />

              <div className="lg-portrait-ring">
                <div className="lg-portrait-inner">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/developer-photo.jpg"
                    alt="Arnav Khari — Creator & Developer of Mornix"
                    width={316}
                    height={395}
                  />
                  <div className="lg-portrait-scrim" aria-hidden="true" />
                  <div className="lg-portrait-badge">
                    <div>
                      <div className="lg-portrait-name">Arnav Khari</div>
                      <div className="lg-portrait-role">Creator &amp; Developer · Meerut, India</div>
                    </div>
                    <span className="lg-live-pill">
                      <span className="lg-live-dot" aria-hidden="true" />
                      v1.0.2
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <span className="lg-eyebrow">Creator &amp; Philosophy</span>
                <h2 id="creator-heading" className="lg-creator-title">
                  Built because alarms deserve better than ads.
                </h2>
                <p className="lg-creator-bio">
                  Most alarm apps feel sluggish, drown mornings in full-screen ads, and lock
                  essential wake-up missions behind recurring subscriptions. Mornix was built
                  from scratch by Arnav Khari to prove an Android alarm clock can be calm,
                  razor-fast, 100% offline-first, and genuinely enjoyable to open every morning.
                </p>
                <p className="lg-creator-bio">
                  Every decision — from isolated minute-clock rendering to 6 handcrafted Liquid
                  Glass themes, local JSON backup, and keyless Open-Meteo weather — respects
                  your battery, your attention, and your privacy.
                </p>
                <div className="lg-creator-actions">
                  <a
                    href={`mailto:${SUPPORT_EMAIL}?subject=Mornix%20Feedback`}
                    className="bda-btn bda-btn-primary"
                    aria-label={`Email Arnav at ${SUPPORT_EMAIL}`}
                  >
                    Email Arnav
                  </a>
                  <Link href="/#download" className="bda-btn bda-btn-ghost">
                    Get Mornix v1.0.2
                  </Link>
                </div>
              </div>
            </div>

            <div className="lg-journey" aria-label="Mornix development journey">
              {JOURNEY.map((ch) => (
                <article
                  key={ch.num}
                  className="lg-glass lg-chapter"
                  style={{ ['--ch-accent' as string]: ch.accent }}
                >
                  <div className="lg-specular-rim" aria-hidden="true" />
                  <div className="lg-ch-top">
                    <span className="lg-ch-tag">{ch.tag}</span>
                    <span className="lg-ch-num">{ch.num}</span>
                  </div>
                  <h3>{ch.title}</h3>
                  <p>{ch.text}</p>
                  <div className="lg-ch-foot">{ch.metric}</div>
                </article>
              ))}
            </div>
          </section>

          {/* 7. Privacy & Permissions Transparency */}
          <section id="privacy" aria-labelledby="privacy-heading">
            <div className="lg-sec-head">
              <span className="lg-eyebrow">Privacy &amp; Permissions</span>
              <h2 id="privacy-heading" className="lg-sec-title">
                Transparent down to every permission.
              </h2>
              <p className="lg-sec-sub">
                Your alarms, routines, and wake-up stats belong on your phone — not on an ad server.
              </p>
            </div>

            <div className="lg-glass lg-privacy-card">
              <div className="lg-specular-rim" aria-hidden="true" />
              <div className="lg-perm-rows">
                {PERMISSIONS.map((perm) => (
                  <div
                    key={perm.name}
                    className="lg-perm-row"
                    style={{ ['--pr-accent' as string]: perm.accent }}
                  >
                    <div className="lg-perm-name">{perm.name}</div>
                    <span className="lg-perm-status">{perm.status}</span>
                    <div className="lg-perm-detail">{perm.detail}</div>
                  </div>
                ))}
              </div>
              <div className="lg-privacy-foot">
                <span>Zero Ad SDKs</span>
                <span>Zero Behavioral Telemetry</span>
                <span>Zero Cloud Lock-In</span>
                <span>Export &amp; Restore JSON Anytime</span>
              </div>
            </div>
          </section>

          {/* 8. Interactive Feedback Studio */}
          <section id="feedback" className="lg-feedback-wrap" aria-labelledby="feedback-heading">
            <div className="lg-sec-head">
              <span className="lg-eyebrow">Feedback Studio</span>
              <h2 id="feedback-heading" className="lg-sec-title">
                Shape the next Mornix update.
              </h2>
              <p className="lg-sec-sub">
                Found a bug or have an idea for a new wake-up mission? Messages go directly to the creator.
              </p>
            </div>
            <FeedbackComposer />
          </section>

          {/* 9. Tech Stack */}
          <section aria-labelledby="stack-heading">
            <div className="lg-sec-head">
              <span className="lg-eyebrow">Under the Hood</span>
              <h2 id="stack-heading" className="lg-sec-title">
                Built on modern native technology.
              </h2>
            </div>
            <div className="lg-stack">
              {STACK.map((item) => (
                <div
                  key={item.name}
                  className="lg-glass lg-stack-item"
                  style={{ ['--st-accent' as string]: item.accent }}
                >
                  <div className="lg-specular-rim" aria-hidden="true" />
                  <div className="lg-stack-top">
                    <span className="lg-stack-dot" aria-hidden="true" />
                    <span className="lg-stack-cat">{item.category}</span>
                  </div>
                  <div className="lg-stack-name">{item.name}</div>
                  <div className="lg-stack-role">{item.role}</div>
                </div>
              ))}
            </div>
          </section>

          {/* 10. Closing Launch CTA */}
          <section className="lg-glass lg-cta" aria-labelledby="cta-heading">
            <div className="lg-specular-rim" aria-hidden="true" />
            <div className="lg-cta-logo">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.png" alt="Mornix logo" width={64} height={64} />
            </div>
            <span className="lg-eyebrow">PhonePe Indus Appstore</span>
            <h2 id="cta-heading" className="lg-cta-title">
              Wake up sharp. Zero ads forever.
            </h2>
            <p className="lg-cta-sub">
              Download Mornix v1.0.2 for Android — 9 wake-up missions, Wake-Up Check,
              Sound Power-Up, keyless weather &amp; AQI, and pure Liquid Glass speed.
            </p>
            <div className="lg-cta-actions">
              <Link href="/#download" className="bda-btn bda-btn-primary">
                Download Mornix
              </Link>
              <a
                href={`mailto:${SUPPORT_EMAIL}?subject=Mornix%20Hello`}
                className="bda-btn bda-btn-ghost"
              >
                Say Hello
              </a>
            </div>
          </section>
        </div>
      </main>
      <Footer />
    </>
  )
}
