import React from 'react'
import ThemeSwitcher from './ThemeSwitcher'

function PillarIcon({ id }: { id: string }) {
  switch (id) {
    case 'challenges':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      )
    case 'smart-window':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4" />
          <circle cx="12" cy="12" r="4" />
        </svg>
      )
    case 'focus':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="4" />
          <path d="M12 3v2" />
        </svg>
      )
    case 'sleep':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
        </svg>
      )
    case 'reliability':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="4" y="11" width="16" height="10" rx="2" />
          <path d="M8 11V7a4 4 0 0 1 8 0v4" />
          <circle cx="12" cy="16" r="1.2" fill="currentColor" />
        </svg>
      )
    case 'weather':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9z" />
        </svg>
      )
    default:
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
        </svg>
      )
  }
}

const PROMISE_PILLS = ['Zero Ads', 'Zero Subscriptions', 'Offline-First']

const BENTO_PILLARS = [
  {
    id: 'challenges',
    span: 2,
    tag: 'Wake Verification',
    title: '9 Wake-Up Missions + Combo Chaining',
    desc: 'Dismiss alarms with Math, Memory sequences, Phone Shake, Typing, Walk Steps, Photo Spot matching, QR Code scan, NFC Tag tap, or Barcode scanning — and chain multiple missions back-to-back with Combo Chaining.',
    chips: [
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
    ],
    accent: '#5B8DEF',
  },
  {
    id: 'smart-window',
    span: 1,
    tag: 'Privacy-First',
    title: 'Smart Wake Window',
    desc: 'Set a 10–60 minute window before your alarm to wake slightly earlier on a consistent schedule. Computed locally — zero microphones.',
    chips: ['10–60m Window', 'No Mic', 'Local Only'],
    accent: '#8B7EF8',
  },
  {
    id: 'reliability',
    span: 2,
    tag: 'Heavy-Sleeper Engine',
    title: 'Unstoppable Reliability When You Need It Most',
    desc: 'Built to defeat oversleeping and aggressive Android task killers with Wake-Up Check re-verification, Sound Power-Up volume ramp, Anti-Cheat Lock, a deliberate 3s Hold Emergency Stop, and a guided OEM Battery Wizard.',
    chips: [
      'Wake-Up Check',
      'Sound Power-Up',
      'Anti-Cheat Lock',
      '3s Hold Emergency Stop',
      'OEM Battery Wizard',
    ],
    accent: '#F06A7E',
  },
  {
    id: 'focus',
    span: 1,
    tag: 'Deep Work',
    title: 'Pomodoro Focus Timer',
    desc: 'Classic 25/5, Extended 50/10, Quick 15/3, Deep Work 90/20, plus custom presets with background notifications and weekly charts.',
    chips: ['4 Presets + Custom', 'Weekly Chart'],
    accent: '#60A5FA',
  },
  {
    id: 'sleep',
    span: 2,
    tag: 'Better Rest',
    title: 'Sleep Cycles, Wind-Down Routines & 10 Offline Sleep Sounds',
    desc: 'Plan bedtimes using 90-minute cycles (+15m latency), build a daily wind-down checklist, dim into pure-black Nightstand mode, and fall asleep to rain, brown noise, ocean waves, or fireplace completely offline.',
    chips: ['90m Cycles', 'Nightstand Mode', '10 Offline Sounds', 'Brown Noise', 'Fireplace'],
    accent: '#4CC39B',
  },
  {
    id: 'weather',
    span: 1,
    tag: 'Open-Meteo · Keyless',
    title: 'Live Weather & AQI',
    desc: 'Instant keyless forecasts via Open-Meteo — hourly outlook, 7-day forecast, UV index, sunrise & sunset times, plus live PM2.5 and PM10 air quality.',
    chips: ['Hourly & 7-Day', 'UV & Sun', 'PM2.5 / PM10'],
    accent: '#F0B262',
  },
]

const MORE_FEATURES = [
  {
    title: 'Templates & Bulk Controls',
    desc: '6 Quick Templates (Early Rise, Gym, Workday, Deep Study, Weekend, Nap +20m), Enable/Disable All, pull-to-sync OS schedules, and global defaults.',
    tag: 'Fast',
    accent: '#F0B262',
  },
  {
    title: 'Wake-Up Analytics',
    desc: 'Wake-Up Score (/100), on-time rates, current & best streaks, consistency, snooze breakdown, and indigo-tinted heatmaps.',
    tag: 'Stats',
    accent: '#5B8DEF',
  },
  {
    title: '16 Sounds + Custom Import',
    desc: '15 built-in alarm tones plus vibration-only mode. Import MP3, WAV, M4A, AAC, OGG, or FLAC up to 50 MB directly from device storage.',
    tag: 'Audio',
    accent: '#C084FC',
  },
  {
    title: 'Alarm Profiles',
    desc: 'Switch between All Alarms, Work Week, Weekend, Travel, Personal, or create custom profiles with icons, colors, and active days.',
    tag: 'Schedules',
    accent: '#8B7EF8',
  },
  {
    title: 'Stopwatch & World Clock',
    desc: 'Chronograph with lap splits and world clock with interactive time scrubber, tucked cleanly inside your floating glass dock.',
    tag: 'Tools',
    accent: '#60A5FA',
  },
  {
    title: 'JSON Backup & Shortcuts',
    desc: 'Export and import alarms, settings, timers, history, and registered QR/NFC/barcodes offline — plus home screen quick actions.',
    tag: 'Backup',
    accent: '#4CC39B',
  },
]

export default function Features() {
  return (
    <section id="features" className="bft-root" aria-labelledby="features-heading">
      <style>{`
        .bft-root {
          position: relative;
          padding: 96px 0;
          overflow: clip;
        }
        .bft-glow {
          position: absolute;
          top: 14%;
          left: 50%;
          transform: translateX(-50%);
          width: 820px;
          height: 400px;
          border-radius: 9999px;
          background: radial-gradient(circle, var(--accent-2-glow) 0%, transparent 68%);
          filter: blur(110px);
          opacity: 0.44;
          pointer-events: none;
        }
        .bft-head {
          position: relative;
          z-index: 1;
          text-align: center;
          max-width: 700px;
          margin: 0 auto 48px;
        }
        .bft-title {
          margin: 14px 0 14px;
          font-size: clamp(2rem, 4.4vw, 3.3rem);
          font-weight: 700;
          line-height: 1.07;
          letter-spacing: -0.032em;
          color: var(--text);
        }
        .bft-sub {
          font-size: 16px;
          line-height: 1.65;
          color: var(--text-secondary);
        }
        .bft-promise-row {
          margin-top: 22px;
          display: inline-flex;
          flex-wrap: wrap;
          justify-content: center;
          gap: 9px;
        }
        .bft-promise-pill {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 6.5px 14px;
          border-radius: 9999px;
          font-size: 12px;
          font-weight: 700;
          letter-spacing: 0.02em;
          color: var(--text);
          background: var(--glass-sheen), var(--card-glass-elevated);
          border: 1px solid var(--border-refract);
          border-top-color: var(--rim-strong);
          box-shadow: inset 0 1px 0 var(--rim-strong), var(--glass-inner-shadow), 0 10px 24px -16px rgba(0, 0, 0, 0.55);
        }
        .bft-promise-check {
          color: var(--success);
          display: inline-flex;
        }
        .bft-credit-strip {
          margin-top: 18px;
          display: flex;
          justify-content: center;
        }
        .bft-credit-link {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 6px 14px;
          border-radius: 9999px;
          font-size: 12.5px;
          font-weight: 500;
          color: var(--text-secondary);
          background: color-mix(in srgb, var(--surface-sunken) 85%, transparent);
          border: 1px solid color-mix(in srgb, var(--border-refract) 70%, transparent);
          border-top-color: var(--rim);
          box-shadow: inset 0 1px 0 color-mix(in srgb, var(--rim) 60%, transparent);
          transition: border-color 200ms ease, color 200ms ease, transform 200ms ease, background 200ms ease;
        }
        .bft-credit-link:hover {
          color: var(--text);
          border-color: color-mix(in srgb, var(--accent) 48%, var(--border-strong));
          background: color-mix(in srgb, var(--accent) 10%, var(--card-glass));
          transform: translateY(-1px);
        }
        .bft-credit-dot {
          width: 6px;
          height: 6px;
          border-radius: 9999px;
          background: var(--accent);
          box-shadow: 0 0 10px var(--accent-glow);
          flex-shrink: 0;
        }
        .bft-credit-link strong {
          color: var(--text);
          font-weight: 700;
        }
        .bft-credit-arrow {
          color: var(--accent);
          font-weight: 700;
          transition: transform 200ms ease;
        }
        .bft-credit-link:hover .bft-credit-arrow {
          transform: translateX(2px);
        }

        /* ── Bento Grid ── */
        .bft-bento {
          position: relative;
          z-index: 1;
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 18px;
        }
        .bft-bento-card {
          padding: 30px;
          display: flex;
          flex-direction: column;
          --card-accent: var(--accent);
          box-shadow:
            inset 0 1px 0 var(--rim-strong),
            inset 1px 0 0 color-mix(in srgb, var(--rim) 45%, transparent),
            inset 0 18px 34px -26px color-mix(in srgb, var(--card-accent) 42%, transparent),
            var(--glass-inner-shadow),
            0 26px 64px -26px rgba(2, 5, 14, 0.85);
        }
        .bft-bento-card.span-2 {
          grid-column: span 2;
        }
        .bft-bento-card:hover {
          transform: translateY(-5px);
          border-color: color-mix(in srgb, var(--card-accent) 48%, var(--border-strong));
          border-top-color: var(--rim-strong);
          box-shadow:
            inset 0 1px 0 var(--rim-strong),
            inset 1px 0 0 color-mix(in srgb, var(--rim) 72%, transparent),
            inset 0 20px 38px -24px color-mix(in srgb, var(--card-accent) 52%, transparent),
            var(--glass-inner-shadow),
            0 32px 72px -28px color-mix(in srgb, var(--card-accent) 48%, rgba(2, 5, 14, 0.9));
        }
        .bft-stripe {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 3px;
          opacity: 0.92;
          z-index: 2;
          transition: opacity 240ms ease, height 240ms ease;
        }
        .bft-bento-card:hover .bft-stripe {
          opacity: 1;
        }
        .bft-rim-specular {
          position: absolute;
          top: 0;
          left: 10%;
          right: 10%;
          height: 1px;
          background: linear-gradient(
            90deg,
            transparent,
            rgba(255, 255, 255, 0.52) 48%,
            transparent
          );
          opacity: 0.55;
          pointer-events: none;
          z-index: 3;
          transition: opacity 260ms ease;
        }
        .bft-bento-card:hover .bft-rim-specular {
          opacity: 0.95;
        }
        .bft-card-aura {
          position: absolute;
          top: -64px;
          right: -64px;
          width: 230px;
          height: 230px;
          border-radius: 9999px;
          filter: blur(66px);
          opacity: 0.22;
          pointer-events: none;
          transition: opacity 280ms ease, transform 340ms ease;
        }
        .bft-bento-card:hover .bft-card-aura {
          opacity: 0.34;
          transform: scale(1.08);
        }
        .bft-card-top {
          position: relative;
          z-index: 1;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 18px;
        }
        .bft-icon-well {
          width: 46px;
          height: 46px;
          border-radius: 14px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          background: color-mix(in srgb, var(--card-accent) 16%, transparent);
          border: 1px solid color-mix(in srgb, var(--card-accent) 36%, var(--border-refract));
          border-top-color: var(--rim-strong);
          color: var(--card-accent);
          box-shadow:
            inset 0 1px 0 var(--rim),
            0 10px 22px -12px color-mix(in srgb, var(--card-accent) 55%, transparent);
          transition: transform 240ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 240ms ease;
        }
        .bft-bento-card:hover .bft-icon-well {
          transform: translateY(-1px) scale(1.04);
          box-shadow:
            inset 0 1px 0 var(--rim-strong),
            0 12px 26px -10px color-mix(in srgb, var(--card-accent) 72%, transparent);
        }
        .bft-tag {
          font-size: 10.5px;
          font-weight: 700;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          padding: 4.5px 11px;
          border-radius: 9999px;
          background: color-mix(in srgb, var(--card-accent) 13%, transparent);
          border: 1px solid color-mix(in srgb, var(--card-accent) 30%, var(--border-refract));
          box-shadow: inset 0 1px 0 color-mix(in srgb, var(--rim) 55%, transparent);
          color: var(--card-accent);
          white-space: nowrap;
        }
        .bft-card-h {
          position: relative;
          z-index: 1;
          font-size: clamp(1.22rem, 2vw, 1.52rem);
          font-weight: 700;
          letter-spacing: -0.022em;
          line-height: 1.22;
          color: var(--text);
          margin-bottom: 10px;
        }
        .bft-card-p {
          position: relative;
          z-index: 1;
          font-size: 14.5px;
          line-height: 1.66;
          color: var(--text-secondary);
          margin-bottom: 22px;
          flex: 1;
        }
        .bft-focus-bars {
          position: relative;
          z-index: 1;
          display: flex;
          align-items: flex-end;
          gap: 6px;
          height: 38px;
          margin-bottom: 18px;
        }
        .bft-focus-bars span {
          flex: 1;
          border-radius: 6px 6px 3px 3px;
          background: linear-gradient(180deg, var(--accent) 0%, var(--accent-2) 100%);
          opacity: 0.78;
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.35);
          transition: opacity 220ms ease, transform 220ms ease;
        }
        .bft-bento-card:hover .bft-focus-bars span {
          opacity: 0.96;
        }
        .bft-chips {
          position: relative;
          z-index: 1;
          display: flex;
          flex-wrap: wrap;
          gap: 7px;
        }
        .bft-chip {
          padding: 5px 11.5px;
          border-radius: 9999px;
          border: 1px solid var(--border-refract);
          border-top-color: var(--rim);
          background: color-mix(in srgb, var(--bg-secondary) 76%, transparent);
          box-shadow: inset 0 1px 0 color-mix(in srgb, var(--rim) 62%, transparent), var(--glass-inner-shadow);
          color: var(--text-secondary);
          font-size: 11.5px;
          font-weight: 600;
          transition: border-color 200ms ease, color 200ms ease;
        }
        .bft-bento-card:hover .bft-chip {
          border-color: color-mix(in srgb, var(--card-accent) 30%, var(--border-refract));
          color: var(--text);
        }

        /* ── Live Theme Band ── */
        .bft-theme-band {
          position: relative;
          z-index: 1;
          margin: 26px 0 34px;
          padding: 36px 28px;
          text-align: center;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 14px;
          background:
            radial-gradient(60% 120% at 20% 0%, color-mix(in srgb, var(--accent) 18%, transparent), transparent 62%),
            radial-gradient(50% 120% at 85% 100%, color-mix(in srgb, var(--accent-2) 16%, transparent), transparent 62%),
            var(--glass-sheen),
            var(--card-glass-elevated);
        }

        /* ── Secondary Feature Cards ── */
        .bft-more-grid {
          position: relative;
          z-index: 1;
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 16px;
        }
        .bft-mini {
          padding: 24px;
          display: flex;
          flex-direction: column;
          gap: 10px;
          --card-accent: var(--accent);
        }
        .bft-mini:hover {
          transform: translateY(-4px);
          border-color: color-mix(in srgb, var(--card-accent) 42%, var(--border-strong));
        }
        .bft-mini-stripe {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 2px;
          opacity: 0.72;
          background: linear-gradient(90deg, var(--card-accent), transparent 80%);
        }
        .bft-mini:hover .bft-mini-stripe {
          opacity: 1;
        }
        .bft-mini-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
        }
        .bft-mini-title {
          font-size: 16px;
          font-weight: 700;
          letter-spacing: -0.015em;
          color: var(--text);
        }
        .bft-mini-tag {
          font-size: 10px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          padding: 3px 9px;
          border-radius: 9999px;
          flex-shrink: 0;
          background: color-mix(in srgb, var(--card-accent) 13%, transparent);
          border: 1px solid color-mix(in srgb, var(--card-accent) 28%, var(--border-refract));
          color: var(--card-accent);
        }
        .bft-mini-desc {
          font-size: 13.5px;
          line-height: 1.62;
          color: var(--text-secondary);
        }

        /* ── Daylight Theme Polish ── */
        [data-theme="daylight"] .bft-glow {
          opacity: 0.28;
        }
        [data-theme="daylight"] .bft-bento-card {
          box-shadow:
            inset 0 1px 0 var(--rim-strong),
            inset 1px 0 0 rgba(255, 255, 255, 0.75),
            inset 0 16px 32px -24px color-mix(in srgb, var(--card-accent) 20%, transparent),
            var(--glass-inner-shadow),
            0 20px 46px -24px rgba(15, 23, 42, 0.14);
        }
        [data-theme="daylight"] .bft-bento-card:hover {
          box-shadow:
            inset 0 1px 0 var(--rim-strong),
            inset 0 18px 34px -22px color-mix(in srgb, var(--card-accent) 26%, transparent),
            var(--glass-inner-shadow),
            0 26px 56px -24px color-mix(in srgb, var(--card-accent) 26%, rgba(15, 23, 42, 0.18));
        }
        [data-theme="daylight"] .bft-card-aura {
          opacity: 0.12;
        }
        [data-theme="daylight"] .bft-bento-card:hover .bft-card-aura {
          opacity: 0.2;
        }
        [data-theme="daylight"] .bft-tag,
        [data-theme="daylight"] .bft-mini-tag {
          color: color-mix(in srgb, var(--card-accent) 78%, #0F172A);
          background: color-mix(in srgb, var(--card-accent) 12%, #FFFFFF);
        }
        [data-theme="daylight"] .bft-chip {
          background: color-mix(in srgb, #FFFFFF 82%, transparent);
        }
        [data-theme="daylight"] .bft-promise-pill {
          box-shadow: inset 0 1px 0 #FFFFFF, 0 8px 20px -14px rgba(15, 23, 42, 0.2);
        }
        [data-theme="daylight"] .bft-credit-link {
          background: rgba(255, 255, 255, 0.72);
        }

        @media (max-width: 960px) {
          .bft-bento {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
          .bft-bento-card.span-2 {
            grid-column: span 2;
          }
          .bft-more-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }
        @media (max-width: 640px) {
          .bft-root {
            padding: 72px 0;
          }
          .bft-bento,
          .bft-more-grid {
            grid-template-columns: 1fr;
          }
          .bft-bento-card.span-2 {
            grid-column: span 1;
          }
          .bft-bento-card,
          .bft-theme-band {
            padding: 22px 18px;
          }
          .bft-credit-link {
            font-size: 11.5px;
            padding: 6px 12px;
            text-align: center;
          }
        }
      `}</style>

      <div className="bft-glow" aria-hidden="true" />

      <div className="bda-container">
        <header className="bft-head bda-reveal">
          <span className="bda-overline">Core Pillars · v1.0.2</span>
          <h2 id="features-heading" className="bft-title">
            Built like a <span className="bda-text-gradient">flagship instrument.</span>
          </h2>
          <p className="bft-sub">
            Zero Ads. Zero Subscriptions. Offline-First. Every mission, reliability shield, and
            keyless forecast works cleanly without cluttered paywalls.
          </p>
          <div className="bft-promise-row" aria-label="Core promises">
            {PROMISE_PILLS.map((label) => (
              <span key={label} className="bft-promise-pill">
                <span className="bft-promise-check" aria-hidden="true">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </span>
                {label}
              </span>
            ))}
          </div>
          <div className="bft-credit-strip">
            <a href="/#developer" className="bft-credit-link">
              <span className="bft-credit-dot" aria-hidden="true" />
              <span>
                Engineered from scratch by <strong>Arnav Khari</strong> · Zero ads, zero paywalls, forever.
              </span>
              <span className="bft-credit-arrow" aria-hidden="true">→</span>
            </a>
          </div>
        </header>

        <div className="bft-bento">
          {BENTO_PILLARS.map((card, idx) => (
            <article
              key={card.id}
              className={`bda-spotlight bda-reveal bft-bento-card ${card.span === 2 ? 'span-2' : ''}`}
              style={{
                ['--reveal-delay' as string]: `${idx * 65}ms`,
                ['--card-accent' as string]: card.accent,
              }}
            >
              <div
                className="bft-stripe"
                style={{
                  background: `linear-gradient(90deg, ${card.accent}, color-mix(in srgb, ${card.accent} 40%, transparent) 55%, transparent 92%)`,
                }}
                aria-hidden="true"
              />
              <div className="bft-rim-specular" aria-hidden="true" />
              <div className="bft-card-aura" style={{ background: card.accent }} aria-hidden="true" />

              <div className="bft-card-top">
                <span className="bft-icon-well" aria-hidden="true">
                  <PillarIcon id={card.id} />
                </span>
                <span className="bft-tag">{card.tag}</span>
              </div>

              <h3 className="bft-card-h">{card.title}</h3>
              <p className="bft-card-p">{card.desc}</p>

              {card.id === 'focus' && (
                <div className="bft-focus-bars" aria-hidden="true">
                  <span style={{ height: '42%' }} />
                  <span style={{ height: '68%' }} />
                  <span style={{ height: '54%' }} />
                  <span style={{ height: '90%' }} />
                  <span style={{ height: '76%' }} />
                  <span style={{ height: '100%' }} />
                  <span style={{ height: '62%' }} />
                </div>
              )}

              <div className="bft-chips">
                {card.chips.map((c) => (
                  <span key={c} className="bft-chip">
                    {c}
                  </span>
                ))}
              </div>
            </article>
          ))}
        </div>

        {/* Live 6-Theme Studio */}
        <div className="bda-spotlight bda-reveal bft-theme-band">
          <div className="bft-stripe" style={{ background: 'var(--gradient-accent-wide)' }} aria-hidden="true" />
          <div className="bft-rim-specular" aria-hidden="true" />
          <span className="bda-overline">6 Crafted App Themes</span>
          <h3 style={{ fontSize: 'clamp(1.38rem, 2.7vw, 2rem)', fontWeight: 700, letterSpacing: '-0.025em' }}>
            Try every Mornix theme live right here.
          </h3>
          <p style={{ maxWidth: 540, fontSize: 14.5, color: 'var(--text-secondary)' }}>
            Tap any swatch to repaint the entire website, glass cards, and interactive phone simulator
            in real time — default is Celestial Indigo.
          </p>
          <ThemeSwitcher />
        </div>

        <div className="bft-more-grid">
          {MORE_FEATURES.map((f, idx) => (
            <article
              key={f.title}
              className="bda-spotlight bda-reveal bft-mini"
              style={{
                ['--reveal-delay' as string]: `${(idx % 3) * 55}ms`,
                ['--card-accent' as string]: f.accent,
              }}
            >
              <div className="bft-mini-stripe" aria-hidden="true" />
              <div className="bft-mini-top">
                <h3 className="bft-mini-title">{f.title}</h3>
                <span className="bft-mini-tag">{f.tag}</span>
              </div>
              <p className="bft-mini-desc">{f.desc}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
