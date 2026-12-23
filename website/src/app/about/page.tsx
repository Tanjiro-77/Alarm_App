import type { Metadata } from 'next'
import Link from 'next/link'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import FeedbackComposer from '@/components/FeedbackComposer'

export const metadata: Metadata = {
  title: 'About',
  description:
    'The story behind Mornix — built by Arnav Khari as an offline-first, zero-ad Android smart alarm clock with 6 wake-up challenges and razor-sharp OLED performance.',
  alternates: { canonical: '/about' },
}

const SUPPORT_EMAIL = (
  process.env.NEXT_PUBLIC_SUPPORT_EMAIL || 'arnavkhari.77@gmail.com'
).trim()

const STATS = [
  { value: '6', label: 'Wake Missions', accent: '#5B8DEF' },
  { value: '26', label: 'Offline Sounds', accent: '#F0B262' },
  { value: '0', label: 'Ads & Trackers', accent: '#4CC39B' },
  { value: '6', label: 'Glass Themes', accent: '#8B7EF8' },
]

const PILLARS = [
  {
    key: 'engine',
    badge: 'BOOT SAFE',
    accent: '#5B8DEF',
    title: 'Exact Alarm Engine',
    subtitle: 'OS-Level Reliability',
    text: 'Exact-alarm scheduling with wake lock, full-screen intent, priority channels, and boot restore so Mornix rings even after a reboot.',
  },
  {
    key: 'missions',
    badge: 'ADAPTIVE',
    accent: '#F0B262',
    title: '6 Anti-Snooze Missions',
    subtitle: 'Real Wake Proof',
    text: 'Configurable difficulty across Math, Memory sequences, Phone Shake, QR Code, NFC Tag, and Barcode dismissal challenges.',
  },
  {
    key: 'privacy',
    badge: 'ON-DEVICE',
    accent: '#4CC39B',
    title: 'Offline-First Privacy',
    subtitle: 'Zero Cloud Tracking',
    text: 'Zero ads, zero forced accounts, and zero telemetry. Every alarm, routine, and wake score stays strictly on your phone.',
  },
  {
    key: 'speed',
    badge: '60× LEANER',
    accent: '#8B7EF8',
    title: 'Pure Glass Velocity',
    subtitle: 'MinuteClock Architecture',
    text: 'Isolated 1-second tickers, lazy frozen tabs, and GPU-driven transitions keep every screen fluid and battery-friendly.',
  },
]

const JOURNEY = [
  {
    num: '01',
    tag: 'Foundation',
    accent: '#5B8DEF',
    metric: 'OS-Level Triggers',
    title: 'Exact Android Alarm Engine',
    text: 'Built around exact-alarm scheduling, wake lock, full-screen intent, and boot restore so Mornix rings on time even when the screen is locked or the app is closed.',
  },
  {
    num: '02',
    tag: 'Wake Verification',
    accent: '#F0B262',
    metric: '6 Wake Modes',
    title: '6 Anti-Snooze Missions',
    text: 'Added Math, Memory color sequences, vigorous Phone Shake, QR code scan, NFC tag tap, and product Barcode verification so turning off your alarm actually wakes you up.',
  },
  {
    num: '03',
    tag: 'Daily Companion',
    accent: '#4CC39B',
    metric: 'All-in-One Suite',
    title: 'Sleep, Focus & Keyless Weather',
    text: 'Expanded beyond alarms with 90-minute sleep cycles, wind-down routines, 10 offline ambient sounds, Pomodoro focus timers, Wake-Up Score analytics, and free keyless Open-Meteo weather.',
  },
  {
    num: '04',
    tag: 'v1.0.0 Launch',
    accent: '#8B7EF8',
    metric: 'Celestial Indigo',
    title: 'Glass UI & Indus Appstore',
    text: 'Engineered MinuteClockContext (60x fewer renders), lazy frozen tabs, floating glass dock, 6 handcrafted themes, and a signed APK ready for PhonePe Indus Appstore.',
  },
]

const STACK = [
  { name: 'React Native', role: '0.88 Native UI', category: 'Core', accent: '#5B8DEF' },
  { name: 'Expo SDK 58', role: 'Android Runtime', category: 'Runtime', accent: '#8B7EF8' },
  { name: 'Expo Router', role: 'Typed Navigation', category: 'Routing', accent: '#60A5FA' },
  { name: 'Expo Audio', role: '16 Alarm + 10 Sleep Tones', category: 'Sound', accent: '#4CC39B' },
  { name: 'Open-Meteo', role: 'Free Keyless Weather', category: 'Weather', accent: '#F0B262' },
  { name: 'NFC & Camera', role: 'QR, Tag & Barcode Missions', category: 'Sensors', accent: '#F06A7E' },
  { name: 'Next.js 14', role: 'Marketing Website', category: 'Web', accent: '#C084FC' },
  { name: 'Indus Appstore', role: 'PhonePe Android Store', category: 'Store', accent: '#8B7EF8' },
]

export default function AboutPage() {
  return (
    <>
      <Header />
      <main id="main-content" className="mab-root">
        <style>{`
          .mab-root {
            position: relative;
            min-height: 100vh;
            padding: 124px 0 96px;
            overflow: clip;
          }
          .mab-grid-bg {
            position: absolute;
            inset: 0 0 auto 0;
            height: 680px;
            pointer-events: none;
            background-image:
              linear-gradient(rgba(255, 255, 255, 0.03) 1px, transparent 1px),
              linear-gradient(90deg, rgba(255, 255, 255, 0.03) 1px, transparent 1px);
            background-size: 44px 44px;
            mask-image: radial-gradient(ellipse 75% 65% at 50% 15%, #000 20%, transparent 100%);
            -webkit-mask-image: radial-gradient(ellipse 75% 65% at 50% 15%, #000 20%, transparent 100%);
          }
          .mab-glow-1,
          .mab-glow-2 {
            position: absolute;
            border-radius: 9999px;
            filter: blur(130px);
            pointer-events: none;
          }
          .mab-glow-1 {
            width: 580px;
            height: 380px;
            top: -130px;
            left: -90px;
            background: var(--accent);
            opacity: 0.32;
          }
          .mab-glow-2 {
            width: 480px;
            height: 360px;
            top: 220px;
            right: -120px;
            background: var(--accent-2);
            opacity: 0.22;
          }
          .mab-wrap {
            position: relative;
            z-index: 1;
            display: flex;
            flex-direction: column;
            gap: 72px;
          }

          /* ── Hero ── */
          .mab-hero {
            position: relative;
            display: grid;
            grid-template-columns: minmax(0, 1.18fr) minmax(270px, 0.82fr);
            gap: 44px;
            align-items: center;
            padding: 44px;
            border-radius: 34px;
            border: 1px solid var(--border-strong);
            background:
              radial-gradient(110% 90% at 0% 0%, color-mix(in srgb, var(--accent) 16%, transparent), transparent 55%),
              radial-gradient(80% 80% at 100% 100%, color-mix(in srgb, var(--accent-2) 14%, transparent), transparent 60%),
              var(--card-glass);
            backdrop-filter: blur(20px);
            -webkit-backdrop-filter: blur(20px);
            box-shadow: var(--shadow-card);
            overflow: hidden;
          }
          .mab-hero-bar {
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            height: 3px;
            background: var(--gradient-accent);
          }
          .mab-brand-row {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 10px;
            margin-bottom: 20px;
          }
          .mab-logo {
            width: 44px;
            height: 44px;
            border-radius: 13px;
            overflow: hidden;
            border: 1px solid var(--rim);
            background: #0B0E17;
            flex-shrink: 0;
            box-shadow: 0 10px 24px -10px var(--accent-glow);
          }
          .mab-logo img {
            width: 100%;
            height: 100%;
            object-fit: cover;
            display: block;
          }
          .mab-version-pill {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            padding: 5px 11px;
            border-radius: 9999px;
            border: 1px solid var(--border-strong);
            background: rgba(255, 255, 255, 0.04);
            font-size: 11px;
            font-weight: 700;
            letter-spacing: 0.05em;
            color: var(--text-secondary);
          }
          .mab-eyebrow {
            font-size: 11px;
            font-weight: 700;
            letter-spacing: 0.15em;
            text-transform: uppercase;
            color: var(--accent);
          }
          .mab-title {
            font-size: clamp(2.25rem, 4.7vw, 3.55rem);
            font-weight: 700;
            line-height: 1.03;
            letter-spacing: -0.035em;
            color: var(--text);
            margin: 8px 0 16px;
          }
          .mab-bio {
            font-size: 1.02rem;
            line-height: 1.72;
            color: var(--text-secondary);
            max-width: 570px;
          }
          .mab-stats {
            margin: 28px 0;
            padding: 18px 20px;
            border-radius: 22px;
            border: 1px solid var(--border);
            background: rgba(255, 255, 255, 0.025);
            display: grid;
            grid-template-columns: repeat(4, minmax(0, 1fr));
            gap: 14px;
          }
          .mab-stat-item {
            position: relative;
            padding-left: 14px;
          }
          .mab-stat-item:first-child {
            padding-left: 0;
          }
          .mab-stat-item:not(:first-child)::before {
            content: '';
            position: absolute;
            left: 0;
            top: 4px;
            bottom: 4px;
            width: 1px;
            background: var(--border);
          }
          .mab-stat-val {
            font-size: 1.55rem;
            font-weight: 700;
            letter-spacing: -0.03em;
            font-variant-numeric: tabular-nums;
            line-height: 1.1;
          }
          .mab-stat-lbl {
            font-size: 11.5px;
            color: var(--text-muted);
            margin-top: 4px;
          }
          .mab-actions {
            display: flex;
            flex-wrap: wrap;
            gap: 12px;
          }

          /* ── Portrait Card ── */
          .mab-portrait-wrap {
            display: flex;
            justify-content: center;
          }
          .mab-portrait-ring {
            position: relative;
            width: 100%;
            max-width: 332px;
            aspect-ratio: 4 / 5;
            padding: 3px;
            border-radius: 32px;
            background: var(--gradient-accent);
            box-shadow: 0 30px 72px -22px var(--accent-glow);
          }
          .mab-portrait-inner {
            position: relative;
            width: 100%;
            height: 100%;
            border-radius: 29px;
            overflow: hidden;
            background: #040713;
          }
          .mab-portrait-inner img {
            width: 100%;
            height: 100%;
            object-fit: cover;
            object-position: center 15%;
            display: block;
            transition: transform 500ms cubic-bezier(0.22, 1, 0.36, 1);
          }
          .mab-portrait-ring:hover .mab-portrait-inner img {
            transform: scale(1.035);
          }
          .mab-portrait-scrim {
            position: absolute;
            inset: 0;
            background: linear-gradient(
              180deg,
              rgba(4, 7, 19, 0.45) 0%,
              transparent 26%,
              transparent 56%,
              rgba(4, 7, 19, 0.88) 100%
            );
            pointer-events: none;
          }
          .mab-portrait-top {
            position: absolute;
            top: 14px;
            left: 14px;
            right: 14px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
          }
          .mab-portrait-brand {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            padding: 5px 10px;
            border-radius: 9999px;
            border: 1px solid rgba(255, 255, 255, 0.18);
            background: rgba(4, 7, 19, 0.68);
            backdrop-filter: blur(12px);
            -webkit-backdrop-filter: blur(12px);
            color: #fff;
            font-size: 10px;
            font-weight: 700;
            letter-spacing: 0.13em;
          }
          .mab-portrait-brand img {
            width: 16px;
            height: 16px;
            border-radius: 4px;
          }
          .mab-glass-badge {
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
            border: 1px solid rgba(255, 255, 255, 0.18);
            background: rgba(4, 7, 19, 0.74);
            backdrop-filter: blur(16px);
            -webkit-backdrop-filter: blur(16px);
            color: #fff;
          }
          .mab-portrait-name {
            font-size: 15.5px;
            font-weight: 700;
            letter-spacing: -0.015em;
          }
          .mab-portrait-role {
            font-size: 11px;
            color: rgba(255, 255, 255, 0.76);
            margin-top: 2px;
          }
          .mab-active-pill {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            padding: 5px 10px;
            border-radius: 9999px;
            border: 1px solid rgba(52, 211, 153, 0.45);
            background: rgba(16, 185, 129, 0.2);
            color: #A7F3D0;
            font-size: 10px;
            font-weight: 700;
            letter-spacing: 0.06em;
            text-transform: uppercase;
            flex-shrink: 0;
          }
          .mab-active-dot {
            width: 6.5px;
            height: 6.5px;
            border-radius: 9999px;
            background: #34D399;
            box-shadow: 0 0 0 0 rgba(52, 211, 153, 0.7);
            animation: mab-pulse 2s infinite;
          }
          @keyframes mab-pulse {
            0% {
              opacity: 1;
              box-shadow: 0 0 0 0 rgba(52, 211, 153, 0.65);
            }
            70% {
              opacity: 0.55;
              box-shadow: 0 0 0 7px rgba(52, 211, 153, 0);
            }
            100% {
              opacity: 1;
              box-shadow: 0 0 0 0 rgba(52, 211, 153, 0);
            }
          }

          /* ── Section Heads ── */
          .mab-sec-head {
            text-align: center;
            max-width: 640px;
            margin: 0 auto 28px;
          }
          .mab-sec-title {
            font-size: clamp(1.7rem, 3.2vw, 2.4rem);
            font-weight: 700;
            letter-spacing: -0.028em;
            color: var(--text);
            margin-top: 8px;
            line-height: 1.12;
          }
          .mab-sec-sub {
            font-size: 0.96rem;
            line-height: 1.65;
            color: var(--text-secondary);
            margin-top: 10px;
          }

          /* ── Pillars Bento ── */
          .mab-pillars {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 16px;
          }
          .mab-pillar {
            position: relative;
            padding: 26px;
            border-radius: 26px;
            border: 1px solid var(--border);
            background:
              radial-gradient(90% 90% at 0% 0%, color-mix(in srgb, var(--p-accent) 13%, transparent), transparent 62%),
              var(--card);
            display: flex;
            flex-direction: column;
            gap: 10px;
            overflow: hidden;
            transition: border-color 200ms ease, transform 200ms ease, box-shadow 200ms ease;
          }
          .mab-pillar::before {
            content: '';
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            height: 2.5px;
            background: linear-gradient(90deg, var(--p-accent), transparent 82%);
            opacity: 0.85;
          }
          .mab-pillar:hover {
            border-color: color-mix(in srgb, var(--p-accent) 55%, var(--border-strong));
            transform: translateY(-3px);
            box-shadow: 0 20px 44px -26px color-mix(in srgb, var(--p-accent) 45%, transparent);
          }
          .mab-pillar-top {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 10px;
            margin-bottom: 4px;
          }
          .mab-pillar-icon {
            width: 42px;
            height: 42px;
            border-radius: 13px;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            color: var(--p-accent);
            background: color-mix(in srgb, var(--p-accent) 16%, transparent);
            border: 1px solid color-mix(in srgb, var(--p-accent) 40%, transparent);
          }
          .mab-pillar-badge {
            font-size: 10px;
            font-weight: 700;
            letter-spacing: 0.1em;
            text-transform: uppercase;
            padding: 4px 10px;
            border-radius: 9999px;
            color: var(--p-accent);
            background: color-mix(in srgb, var(--p-accent) 14%, transparent);
            border: 1px solid color-mix(in srgb, var(--p-accent) 34%, transparent);
          }
          .mab-pillar h3 {
            font-size: 18.5px;
            font-weight: 700;
            letter-spacing: -0.02em;
            color: var(--text);
          }
          .mab-pillar-sub {
            font-size: 12.5px;
            font-weight: 600;
            color: var(--p-accent);
            margin-top: -6px;
          }
          .mab-pillar p {
            font-size: 14px;
            line-height: 1.65;
            color: var(--text-secondary);
          }

          /* ── Journey Chapters ── */
          .mab-journey {
            display: grid;
            grid-template-columns: repeat(4, minmax(0, 1fr));
            gap: 15px;
          }
          .mab-chapter {
            position: relative;
            padding: 24px 22px 20px;
            border-radius: 24px;
            border: 1px solid var(--border);
            background:
              radial-gradient(100% 75% at 0% 0%, color-mix(in srgb, var(--ch-accent) 14%, transparent), transparent 65%),
              var(--card);
            display: flex;
            flex-direction: column;
            gap: 11px;
            overflow: hidden;
            transition: border-color 200ms ease, transform 200ms ease, box-shadow 200ms ease;
          }
          .mab-chapter::before {
            content: '';
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            height: 3px;
            background: linear-gradient(90deg, var(--ch-accent), transparent 85%);
          }
          .mab-chapter:hover {
            border-color: color-mix(in srgb, var(--ch-accent) 55%, var(--border-strong));
            transform: translateY(-3px);
            box-shadow: 0 22px 44px -28px color-mix(in srgb, var(--ch-accent) 45%, transparent);
          }
          .mab-chapter-watermark {
            position: absolute;
            right: 12px;
            bottom: -14px;
            font-size: 5rem;
            font-weight: 700;
            line-height: 1;
            letter-spacing: -0.05em;
            color: var(--ch-accent);
            opacity: 0.08;
            pointer-events: none;
            user-select: none;
          }
          .mab-chapter-top {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
          }
          .mab-chapter-num {
            font-size: 1.15rem;
            font-weight: 700;
            color: var(--ch-accent);
            opacity: 0.65;
            letter-spacing: -0.03em;
            font-variant-numeric: tabular-nums;
          }
          .mab-chapter-tag {
            font-size: 10px;
            font-weight: 700;
            letter-spacing: 0.08em;
            text-transform: uppercase;
            padding: 4px 10px;
            border-radius: 9999px;
            color: var(--ch-accent);
            background: color-mix(in srgb, var(--ch-accent) 16%, transparent);
            border: 1px solid color-mix(in srgb, var(--ch-accent) 36%, transparent);
          }
          .mab-chapter h3 {
            font-size: 17px;
            font-weight: 700;
            color: var(--text);
            line-height: 1.25;
            letter-spacing: -0.015em;
          }
          .mab-chapter p {
            font-size: 13.5px;
            line-height: 1.62;
            color: var(--text-secondary);
            flex: 1;
          }
          .mab-chapter-foot {
            margin-top: 6px;
            padding-top: 12px;
            border-top: 1px solid color-mix(in srgb, var(--ch-accent) 20%, var(--border));
            display: flex;
            align-items: center;
            gap: 7px;
            font-size: 11px;
            font-weight: 700;
            letter-spacing: 0.03em;
            color: var(--ch-accent);
          }
          .mab-chapter-dot {
            width: 6px;
            height: 6px;
            border-radius: 9999px;
            background: var(--ch-accent);
            flex-shrink: 0;
          }

          /* ── Feedback ── */
          .mab-feedback-wrap {
            max-width: 780px;
            width: 100%;
            margin: 0 auto;
          }

          /* ── Tech Stack ── */
          .mab-stack {
            display: grid;
            grid-template-columns: repeat(4, minmax(0, 1fr));
            gap: 13px;
          }
          .mab-stack-item {
            position: relative;
            padding: 19px;
            border-radius: 20px;
            border: 1px solid var(--border);
            background: var(--card);
            display: flex;
            flex-direction: column;
            gap: 6px;
            transition: border-color 180ms ease, transform 180ms ease, background 180ms ease;
          }
          .mab-stack-item:hover {
            border-color: color-mix(in srgb, var(--st-accent) 60%, var(--border-strong));
            background:
              radial-gradient(90% 90% at 0% 0%, color-mix(in srgb, var(--st-accent) 12%, transparent), transparent 65%),
              var(--card);
            transform: translateY(-2px);
          }
          .mab-stack-top {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
          }
          .mab-stack-dot {
            width: 8px;
            height: 8px;
            border-radius: 9999px;
            background: var(--st-accent);
            box-shadow: 0 0 12px var(--st-accent);
          }
          .mab-stack-cat {
            font-size: 10px;
            font-weight: 700;
            letter-spacing: 0.08em;
            text-transform: uppercase;
            color: var(--text-muted);
          }
          .mab-stack-name {
            font-size: 15.5px;
            font-weight: 700;
            color: var(--text);
            margin-top: 4px;
          }
          .mab-stack-role {
            font-size: 12.5px;
            color: var(--text-secondary);
          }

          /* ── Closing CTA Banner ── */
          .mab-cta {
            position: relative;
            padding: 40px 36px;
            border-radius: 30px;
            border: 1px solid var(--border-strong);
            background:
              radial-gradient(75% 120% at 15% 0%, color-mix(in srgb, var(--accent) 18%, transparent), transparent 60%),
              radial-gradient(65% 120% at 88% 100%, color-mix(in srgb, var(--accent-2) 15%, transparent), transparent 62%),
              var(--card);
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 28px;
            overflow: hidden;
          }
          .mab-cta::before {
            content: '';
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            height: 3px;
            background: var(--gradient-accent);
          }
          .mab-cta-copy {
            max-width: 540px;
          }
          .mab-cta-title {
            font-size: clamp(1.5rem, 2.8vw, 2.1rem);
            font-weight: 700;
            letter-spacing: -0.025em;
            color: var(--text);
            margin-top: 6px;
          }
          .mab-cta-sub {
            font-size: 0.95rem;
            line-height: 1.6;
            color: var(--text-secondary);
            margin-top: 8px;
          }
          .mab-cta-actions {
            display: flex;
            flex-wrap: wrap;
            gap: 12px;
            flex-shrink: 0;
          }

          /* ── Responsive ── */
          @media (max-width: 1020px) {
            .mab-journey {
              grid-template-columns: repeat(2, minmax(0, 1fr));
            }
          }
          @media (max-width: 880px) {
            .mab-hero {
              grid-template-columns: 1fr;
              padding: 30px;
              gap: 32px;
            }
            .mab-stack {
              grid-template-columns: repeat(2, minmax(0, 1fr));
            }
            .mab-cta {
              flex-direction: column;
              align-items: flex-start;
              padding: 30px;
            }
          }
          @media (max-width: 680px) {
            .mab-pillars {
              grid-template-columns: 1fr;
            }
            .mab-stats {
              grid-template-columns: repeat(2, minmax(0, 1fr));
              gap: 16px;
            }
            .mab-stat-item:nth-child(odd) {
              padding-left: 0;
            }
            .mab-stat-item:nth-child(odd)::before {
              display: none;
            }
          }
          @media (max-width: 520px) {
            .mab-root {
              padding: 102px 0 72px;
            }
            .mab-wrap {
              gap: 54px;
            }
            .mab-hero {
              padding: 24px;
              border-radius: 26px;
            }
            .mab-journey,
            .mab-stack {
              grid-template-columns: 1fr;
            }
          }
          @media (prefers-reduced-motion: reduce) {
            .mab-active-dot,
            .mab-portrait-inner img,
            .mab-pillar,
            .mab-chapter,
            .mab-stack-item {
              animation: none !important;
              transition: none !important;
            }
          }
        `}</style>

        <div className="mab-grid-bg" aria-hidden="true" />
        <div className="mab-glow-1" aria-hidden="true" />
        <div className="mab-glow-2" aria-hidden="true" />

        <div className="bda-container mab-wrap">
          {/* Creator Spotlight */}
          <section className="mab-hero" aria-labelledby="about-heading">
            <div className="mab-hero-bar" aria-hidden="true" />
            <div>
              <div className="mab-brand-row">
                <span className="mab-logo">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/logo.png" alt="Mornix logo" width={44} height={44} />
                </span>
                <span className="bda-chip">
                  <span className="bda-status-dot" aria-hidden="true" />
                  Story Behind Mornix
                </span>
                <span className="mab-version-pill">v1.0.0 · Indus Live</span>
              </div>

              <div className="mab-eyebrow">Built by Arnav Khari</div>
              <h1 id="about-heading" className="mab-title">
                Why <span className="bda-text-gradient">Mornix</span> was built.
              </h1>
              <p className="mab-bio">
                Most alarm apps are slow, cluttered with ads, and lock basic wake-up tools behind
                subscriptions. Mornix was built from scratch to prove an Android alarm clock can
                be ultra-fast, pure OLED, 100% offline-first, and genuinely fun to use every morning.
              </p>

              <div className="mab-stats" aria-label="Mornix highlights">
                {STATS.map((stat) => (
                  <div key={stat.label} className="mab-stat-item">
                    <div className="mab-stat-val" style={{ color: stat.accent }}>
                      {stat.value}
                    </div>
                    <div className="mab-stat-lbl">{stat.label}</div>
                  </div>
                ))}
              </div>

              <div className="mab-actions">
                <a
                  href={`mailto:${SUPPORT_EMAIL}?subject=Mornix%20Feedback`}
                  className="bda-btn bda-btn-primary"
                >
                  Email Arnav
                </a>
                <Link href="/#download" className="bda-btn bda-btn-ghost">
                  Download Mornix
                </Link>
              </div>
            </div>

            <div className="mab-portrait-wrap">
              <div className="mab-portrait-ring">
                <div className="mab-portrait-inner">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/developer-photo.jpg"
                    alt="Arnav Khari — Creator of Mornix"
                    width={332}
                    height={415}
                  />
                  <div className="mab-portrait-scrim" aria-hidden="true" />

                  <div className="mab-portrait-top">
                    <span className="mab-portrait-brand">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src="/logo.png" alt="" width={16} height={16} aria-hidden="true" />
                      MORNIX
                    </span>
                  </div>

                  <div className="mab-glass-badge">
                    <div>
                      <div className="mab-portrait-name">Arnav Khari</div>
                      <div className="mab-portrait-role">Creator &amp; Architect</div>
                    </div>
                    <span className="mab-active-pill">
                      <span className="mab-active-dot" aria-hidden="true" />
                      Active Dev
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Engineering Pillars */}
          <section aria-labelledby="pillars-heading">
            <div className="mab-sec-head">
              <div className="mab-eyebrow">Architecture</div>
              <h2 id="pillars-heading" className="mab-sec-title">
                Engineered for mornings that never miss
              </h2>
              <p className="mab-sec-sub">
                Four core principles guide every screen, trigger, and millisecond inside Mornix.
              </p>
            </div>
            <div className="mab-pillars">
              {PILLARS.map((pillar) => (
                <article
                  key={pillar.key}
                  className="mab-pillar"
                  style={{ ['--p-accent' as string]: pillar.accent }}
                >
                  <div className="mab-pillar-top">
                    <span className="mab-pillar-icon" aria-hidden="true">
                      {pillar.key === 'engine' && (
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                          <path d="m9 12 2 2 4-4" />
                        </svg>
                      )}
                      {pillar.key === 'missions' && (
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                        </svg>
                      )}
                      {pillar.key === 'privacy' && (
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                        </svg>
                      )}
                      {pillar.key === 'speed' && (
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M12 14l4-4" />
                          <path d="M3.34 19a10 10 0 1 1 17.32 0" />
                        </svg>
                      )}
                    </span>
                    <span className="mab-pillar-badge">{pillar.badge}</span>
                  </div>
                  <h3>{pillar.title}</h3>
                  <div className="mab-pillar-sub">{pillar.subtitle}</div>
                  <p>{pillar.text}</p>
                </article>
              ))}
            </div>
          </section>

          {/* 4-Chapter Mornix Journey */}
          <section aria-labelledby="journey-heading">
            <div className="mab-sec-head">
              <div className="mab-eyebrow">Progression</div>
              <h2 id="journey-heading" className="mab-sec-title">
                From first alarm trigger to v1.0.0 launch
              </h2>
            </div>
            <div className="mab-journey">
              {JOURNEY.map((ch) => (
                <article
                  key={ch.num}
                  className="mab-chapter"
                  style={{ ['--ch-accent' as string]: ch.accent }}
                >
                  <span className="mab-chapter-watermark" aria-hidden="true">
                    {ch.num}
                  </span>
                  <div className="mab-chapter-top">
                    <span className="mab-chapter-tag">{ch.tag}</span>
                    <span className="mab-chapter-num">{ch.num}</span>
                  </div>
                  <h3>{ch.title}</h3>
                  <p>{ch.text}</p>
                  <div className="mab-chapter-foot">
                    <span className="mab-chapter-dot" aria-hidden="true" />
                    {ch.metric}
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* Interactive Feedback Composer */}
          <section id="feedback" className="mab-feedback-wrap" aria-labelledby="feedback-heading">
            <div className="mab-sec-head">
              <div className="mab-eyebrow">Feedback Studio</div>
              <h2 id="feedback-heading" className="mab-sec-title">
                Shape the next Mornix update
              </h2>
              <p className="mab-sec-sub">
                Spot a bug or have a mission idea? Messages go directly to the developer.
              </p>
            </div>
            <FeedbackComposer />
          </section>

          {/* Tech Stack */}
          <section aria-labelledby="stack-heading">
            <div className="mab-sec-head">
              <div className="mab-eyebrow">Tech Stack</div>
              <h2 id="stack-heading" className="mab-sec-title">
                Technologies behind Mornix
              </h2>
            </div>
            <div className="mab-stack">
              {STACK.map((item) => (
                <div
                  key={item.name}
                  className="mab-stack-item"
                  style={{ ['--st-accent' as string]: item.accent }}
                >
                  <div className="mab-stack-top">
                    <span className="mab-stack-dot" aria-hidden="true" />
                    <span className="mab-stack-cat">{item.category}</span>
                  </div>
                  <div className="mab-stack-name">{item.name}</div>
                  <div className="mab-stack-role">{item.role}</div>
                </div>
              ))}
            </div>
          </section>

          {/* Closing CTA */}
          <section className="mab-cta" aria-labelledby="cta-heading">
            <div className="mab-cta-copy">
              <div className="mab-eyebrow">PhonePe Indus Appstore</div>
              <h2 id="cta-heading" className="mab-cta-title">
                Wake up sharp. Zero excuses.
              </h2>
              <p className="mab-cta-sub">
                Experience an ad-free, offline-first smart alarm clock crafted for pure OLED speed.
              </p>
            </div>
            <div className="mab-cta-actions">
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