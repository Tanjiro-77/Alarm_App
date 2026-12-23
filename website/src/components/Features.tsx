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
    case 'alarm-control':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="4" width="18" height="16" rx="3" />
          <path d="M7 9h6M7 13h10M7 17h4" />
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

const BENTO_PILLARS = [
  {
    id: 'challenges',
    span: 2,
    tag: 'Wake Verification',
    title: '6 Wake-Up Challenges That Stop Oversleeping',
    desc: 'Dismiss alarms with Math problems, Memory color sequences, vigorous Phone Shake, QR code scan, NFC tag tap, or product Barcode scanning — each with configurable difficulty levels.',
    chips: ['Math', 'Memory', 'Shake', 'QR Code', 'NFC Tag', 'Barcode'],
    accent: '#5B8DEF',
  },
  {
    id: 'smart-window',
    span: 1,
    tag: 'Privacy-First',
    title: 'Smart Wake Window',
    desc: 'Set a 10–60 minute window before your alarm to wake slightly earlier on a consistent schedule. Computed locally — zero microphones.',
    chips: ['10–60m Window', 'No Mic'],
    accent: '#8B7EF8',
  },
  {
    id: 'focus',
    span: 1,
    tag: 'Deep Work',
    title: 'Pomodoro Focus Timer',
    desc: 'Classic 25/5, Extended 50/10, Quick 15/3, Deep Work 90/20, plus custom presets with background notifications and weekly charts.',
    chips: ['4 Presets', 'Weekly Chart'],
    accent: '#60A5FA',
  },
  {
    id: 'sleep',
    span: 2,
    tag: 'Better Rest',
    title: 'Sleep Cycles, Wind-Down Routines & 10 Ambient Sounds',
    desc: 'Plan bedtimes using 90-minute cycles (+15m latency), build a daily wind-down checklist, dim into pure-black Nightstand mode, and fall asleep to rain, brown noise, ocean waves, or fireplace offline.',
    chips: ['90m Cycles', 'Nightstand Mode', 'Rain & Pink Noise', 'Brown Noise', 'Fireplace'],
    accent: '#4CC39B',
  },
  {
    id: 'alarm-control',
    span: 2,
    tag: 'Fast & Clean',
    title: 'Instant Templates, Bulk Controls & Global Defaults',
    desc: 'Create alarms in one tap with Quick Templates (Early Rise, Gym, Workday, Deep Study, Weekend, Nap +20m), pull to re-sync OS schedules, toggle all alarms at once, and set default ringtones and snooze rules.',
    chips: ['6 Templates', 'Enable / Disable All', 'Pull-to-Sync', 'Global Defaults'],
    accent: '#F0B262',
  },
  {
    id: 'speed',
    span: 1,
    tag: 'v1.0.0 Engine',
    title: 'Zero-Lag Glass Performance',
    desc: 'MinuteClockContext & lazy frozen tabs keep Alarms, Sleep, and World at 1 render/min with a floating glass dock and custom medallion alerts.',
    chips: ['Floating Dock', '60x Fewer Renders'],
    accent: '#C084FC',
  },
]

const MORE_FEATURES = [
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
    accent: '#F0B262',
  },
  {
    title: 'Alarm Profiles',
    desc: 'Switch between All Alarms, Work Week, Weekend, Travel, Personal, or create custom profiles with icons, colors, and active days.',
    tag: 'Schedules',
    accent: '#8B7EF8',
  },
  {
    title: 'Stopwatch & World Clock',
    desc: 'Chronograph with lap splits and world clock with interactive time scrubber, tucked cleanly inside your bottom glass dock.',
    tag: 'Tools',
    accent: '#60A5FA',
  },
  {
    title: 'Keyless Live Weather',
    desc: 'Instant local weather via Open-Meteo (with optional OpenWeatherMap key support) and 5-day forecasts. Never fakes data.',
    tag: 'Weather',
    accent: '#4CC39B',
  },
  {
    title: 'JSON Backup & Shortcuts',
    desc: 'Export and import alarms, settings, timers, history, and registered QR/NFC/barcodes offline — plus home screen quick actions.',
    tag: 'Backup',
    accent: '#F06A7E',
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
          top: 18%;
          left: 50%;
          transform: translateX(-50%);
          width: 780px;
          height: 380px;
          border-radius: 9999px;
          background: radial-gradient(circle, var(--accent-2-glow) 0%, transparent 70%);
          filter: blur(110px);
          opacity: 0.45;
          pointer-events: none;
        }
        .bft-head {
          position: relative;
          z-index: 1;
          text-align: center;
          max-width: 680px;
          margin: 0 auto 52px;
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
        }
        .bft-bento-card.span-2 {
          grid-column: span 2;
        }
        .bft-stripe {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 2.5px;
          opacity: 0.9;
        }
        .bft-card-aura {
          position: absolute;
          top: -60px;
          right: -60px;
          width: 210px;
          height: 210px;
          border-radius: 9999px;
          filter: blur(60px);
          opacity: 0.2;
          pointer-events: none;
        }
        .bft-card-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 18px;
        }
        .bft-icon-well {
          width: 44px;
          height: 44px;
          border-radius: 14px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .bft-tag {
          font-size: 10.5px;
          font-weight: 700;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          padding: 4px 10px;
          border-radius: 9999px;
        }
        .bft-card-h {
          font-size: clamp(1.22rem, 2vw, 1.52rem);
          font-weight: 700;
          letter-spacing: -0.022em;
          line-height: 1.22;
          color: var(--text);
          margin-bottom: 10px;
        }
        .bft-card-p {
          font-size: 14.5px;
          line-height: 1.66;
          color: var(--text-secondary);
          margin-bottom: 22px;
          flex: 1;
        }
        .bft-focus-bars {
          display: flex;
          align-items: flex-end;
          gap: 6px;
          height: 36px;
          margin-bottom: 16px;
        }
        .bft-focus-bars span {
          flex: 1;
          border-radius: 6px 6px 3px 3px;
          background: linear-gradient(180deg, var(--accent) 0%, var(--accent-2) 100%);
          opacity: 0.72;
        }
        .bft-chips {
          display: flex;
          flex-wrap: wrap;
          gap: 7px;
        }
        .bft-chip {
          padding: 5px 11px;
          border-radius: 9999px;
          border: 1px solid var(--border-strong);
          background: color-mix(in srgb, var(--bg-secondary) 78%, transparent);
          color: var(--text-secondary);
          font-size: 11.5px;
          font-weight: 600;
        }
        .bft-theme-band {
          position: relative;
          z-index: 1;
          margin: 26px 0 38px;
          padding: 36px 28px;
          text-align: center;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 14px;
          background:
            radial-gradient(60% 120% at 20% 0%, color-mix(in srgb, var(--accent) 18%, transparent), transparent 62%),
            radial-gradient(50% 120% at 85% 100%, color-mix(in srgb, var(--accent-2) 16%, transparent), transparent 62%),
            var(--card-glass);
        }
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
        }
        .bft-mini-desc {
          font-size: 13.5px;
          line-height: 1.62;
          color: var(--text-secondary);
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
        }
      `}</style>

      <div className="bft-glow" aria-hidden="true" />

      <div className="bda-container">
        <header className="bft-head bda-reveal">
          <span className="bda-overline">Core Pillars</span>
          <h2 id="features-heading" className="bft-title">
            Built like a <span className="bda-text-gradient">flagship instrument.</span>
          </h2>
          <p className="bft-sub">
            Every feature runs offline-first, protects your privacy, and skips the cluttered ads
            and subscription paywalls.
          </p>
        </header>

        <div className="bft-bento">
          {BENTO_PILLARS.map((card, idx) => (
            <article
              key={card.id}
              className={`bda-spotlight bda-reveal bft-bento-card ${card.span === 2 ? 'span-2' : ''}`}
              style={{ ['--reveal-delay' as string]: `${idx * 65}ms` }}
            >
              <div
                className="bft-stripe"
                style={{ background: `linear-gradient(90deg, ${card.accent}, transparent 85%)` }}
                aria-hidden="true"
              />
              <div className="bft-card-aura" style={{ background: card.accent }} aria-hidden="true" />

              <div className="bft-card-top">
                <span
                  className="bft-icon-well"
                  style={{
                    background: `${card.accent}22`,
                    border: `1px solid ${card.accent}44`,
                    color: card.accent,
                  }}
                  aria-hidden="true"
                >
                  <PillarIcon id={card.id} />
                </span>
                <span
                  className="bft-tag"
                  style={{
                    background: `${card.accent}1A`,
                    border: `1px solid ${card.accent}3A`,
                    color: card.accent,
                  }}
                >
                  {card.tag}
                </span>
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
          <div className="bft-stripe" style={{ background: 'var(--gradient-accent)' }} aria-hidden="true" />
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
              style={{ ['--reveal-delay' as string]: `${(idx % 3) * 55}ms` }}
            >
              <div className="bft-mini-top">
                <h3 className="bft-mini-title">{f.title}</h3>
                <span
                  className="bft-mini-tag"
                  style={{
                    background: `${f.accent}1A`,
                    border: `1px solid ${f.accent}3A`,
                    color: f.accent,
                  }}
                >
                  {f.tag}
                </span>
              </div>
              <p className="bft-mini-desc">{f.desc}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
