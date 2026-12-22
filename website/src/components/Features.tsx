import React from 'react'
import ThemeSwitcher from './ThemeSwitcher'

const BENTO_PILLARS = [
  {
    id: 'challenges',
    span: 2,
    tag: 'Wake Verification',
    title: '6 Wake-Up Challenges That Stop Oversleeping',
    desc: 'Turn off alarms with Math problems, Memory color sequences, vigorous Phone Shake, QR code scan, NFC tag tap, or product Barcode scanning — with configurable difficulties.',
    chips: ['Math', 'Memory', 'Shake', 'QR Code', 'NFC Tag', 'Barcode'],
    accent: '#FF3B5C',
  },
  {
    id: 'smart-window',
    span: 1,
    tag: 'Privacy-First',
    title: 'Smart Wake Window',
    desc: 'Choose a 10–60 minute window before your alarm to wake slightly earlier on a consistent per-day schedule. Computed locally — zero microphones or sensors.',
    chips: ['10–60m Window', 'No Mic'],
    accent: '#818CF8',
  },
  {
    id: 'focus',
    span: 1,
    tag: 'Deep Work',
    title: 'Pomodoro Focus Timer',
    desc: 'Classic 25/5, Extended 50/10, Quick 15/3, Deep Work 90/20, plus custom presets with background notifications and weekly focus charts.',
    chips: ['4 Presets', 'Weekly Chart'],
    accent: '#06B6D4',
  },
  {
    id: 'sleep',
    span: 2,
    tag: 'Better Rest',
    title: 'Sleep Cycles, Wind-Down Routines & 10 Ambient Sounds',
    desc: 'Plan bedtimes using 90-minute cycles (+15m latency), build a custom wind-down checklist with daily reminders, dim into pure-black OLED Nightstand mode, and fall asleep to rain, brown noise, ocean waves, or fireplace offline.',
    chips: ['90m Cycles', 'Nightstand OLED', 'Rain & Pink Noise', 'Brown Noise', 'Fireplace'],
    accent: '#10B981',
  },
  {
    id: 'alarm-control',
    span: 2,
    tag: 'Fast & Clean',
    title: 'Instant Templates, Bulk Controls & Global Defaults',
    desc: 'Create alarms in one tap with Quick Templates (Early Rise, Gym, Workday, Deep Study, Weekend, Nap +20m), pull to re-sync OS schedules, toggle all alarms at once, and configure default ringtone, snooze, and fade-in from Settings.',
    chips: ['6 Templates', 'Enable/Disable All', 'Pull-to-Sync', 'Default Ringtone & Snooze'],
    accent: '#F59E0B',
  },
  {
    id: 'speed',
    span: 1,
    tag: 'v1.0.0 Engine',
    title: 'Zero-Lag OLED Performance',
    desc: 'MinuteClockContext & lazy frozen tabs keep Alarms, Sleep, and World at 1 render/min with custom Mornix medallion alerts and floating glass dock.',
    chips: ['Custom Alerts', '60x Fewer Renders'],
    accent: '#38BDF8',
  },
]

const MORE_FEATURES = [
  {
    title: 'Wake-Up Analytics',
    desc: 'Wake-Up Score (/100), on-time rates, current & best streaks, consistency, snooze breakdown, and theme-matched wake-time heatmaps.',
    tag: 'Stats',
  },
  {
    title: '16 Sounds + Custom Import',
    desc: '15 built-in alarm tones plus vibration-only mode. Import MP3, WAV, M4A, AAC, OGG, or FLAC up to 50 MB (plays in-app; background alerts use Morning Clock).',
    tag: 'Audio',
  },
  {
    title: 'Alarm Profiles',
    desc: 'Switch between All Alarms, Work Week, Weekend, Travel, Personal, or create custom profiles with icons, colors, and active days.',
    tag: 'Schedules',
  },
  {
    title: 'Stopwatch & World Clock',
    desc: 'Tucked cleanly inside Tools so your tab bar stays minimal: chronograph with lap splits and world clock with time scrubber.',
    tag: 'Tools',
  },
  {
    title: 'Optional Live Weather',
    desc: 'Instant keyless local weather via Open-Meteo (with optional OpenWeatherMap key support) and 5-day forecasts. Never fakes data.',
    tag: 'Optional',
  },
  {
    title: 'Full JSON Backup & Shortcuts',
    desc: 'Export and import alarms, settings, timers, history, and registered QR/NFC/barcodes offline — plus home screen quick actions.',
    tag: 'Data',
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
        .bft-head {
          text-align: center;
          max-width: 680px;
          margin: 0 auto 56px;
        }
        .bft-title {
          margin: 14px 0 14px;
          font-size: clamp(2rem, 4.4vw, 3.25rem);
          font-weight: 700;
          line-height: 1.08;
          letter-spacing: -0.03em;
          color: var(--text);
        }
        .bft-sub {
          font-size: 16px;
          line-height: 1.65;
          color: var(--text-secondary);
        }
        .bft-bento {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 18px;
        }
        .bft-bento-card {
          padding: 32px;
          display: flex;
          flex-direction: column;
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08), var(--shadow-card);
          transition: transform 240ms cubic-bezier(0.22, 1, 0.36, 1), border-color 220ms ease, box-shadow 240ms ease;
        }
        .bft-bento-card:hover {
          transform: translateY(-4px);
          border-color: var(--border-strong);
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.14), 0 28px 64px -26px var(--accent-glow);
        }
        .bft-bento-card.span-2 {
          grid-column: span 2;
        }
        .bft-stripe {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 3px;
          opacity: 0.9;
        }
        .bft-tag {
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          margin-bottom: 10px;
        }
        .bft-card-h {
          font-size: clamp(1.25rem, 2vw, 1.55rem);
          font-weight: 700;
          letter-spacing: -0.02em;
          line-height: 1.22;
          color: var(--text);
          margin-bottom: 12px;
        }
        .bft-card-p {
          font-size: 14.5px;
          line-height: 1.68;
          color: var(--text-secondary);
          margin-bottom: 22px;
          flex: 1;
        }
        .bft-chips {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }
        .bft-chip {
          padding: 5px 11px;
          border-radius: 9999px;
          border: 1px solid var(--border-strong);
          background: var(--bg-secondary);
          color: var(--text-secondary);
          font-size: 12px;
          font-weight: 600;
        }
        .bft-theme-band {
          margin: 28px 0 42px;
          padding: 32px;
          text-align: center;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 16px;
        }
        .bft-more-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 16px;
        }
        .bft-mini {
          padding: 24px;
        }
        .bft-mini-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          margin-bottom: 10px;
        }
        .bft-mini-title {
          font-size: 16.5px;
          font-weight: 700;
          color: var(--text);
        }
        .bft-mini-tag {
          font-size: 10.5px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          padding: 3px 9px;
          border-radius: 9999px;
          background: var(--accent-soft);
          color: var(--accent);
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
            padding: 22px;
          }
        }
      `}</style>

      <div className="bda-container">
        <header className="bft-head bda-reveal">
          <span className="bda-overline">Core Pillars</span>
          <h2 id="features-heading" className="bft-title">
            Built like a <span className="bda-text-gradient">flagship instrument.</span>
          </h2>
          <p className="bft-sub">
            Every feature works cleanly offline, respects your privacy, and skips the bloated pop-ups
            and subscription walls.
          </p>
        </header>

        <div className="bft-bento">
          {BENTO_PILLARS.map((card, idx) => (
            <article
              key={card.id}
              className={`bda-spotlight bda-reveal bft-bento-card ${card.span === 2 ? 'span-2' : ''}`}
              style={{ ['--reveal-delay' as string]: `${idx * 70}ms` }}
            >
              <div
                className="bft-stripe"
                style={{ background: `linear-gradient(90deg, ${card.accent}, transparent)` }}
                aria-hidden="true"
              />
              <span className="bft-tag" style={{ color: card.accent }}>
                {card.tag}
              </span>
              <h3 className="bft-card-h">{card.title}</h3>
              <p className="bft-card-p">{card.desc}</p>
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

        {/* Live Theme Showcase — actually switches the whole website! */}
        <div className="bda-spotlight bda-reveal bft-theme-band">
          <span className="bda-overline">4 Crafted App Themes</span>
          <h3 style={{ fontSize: 'clamp(1.35rem, 2.6vw, 1.9rem)', fontWeight: 700, letterSpacing: '-0.025em' }}>
            Try the exact themes from the app right here.
          </h3>
          <p style={{ maxWidth: 520, fontSize: 14, color: 'var(--text-secondary)' }}>
            Tap any swatch to repaint the entire page and live phone simulator in real time.
          </p>
          <ThemeSwitcher />
        </div>

        <div className="bft-more-grid">
          {MORE_FEATURES.map((f, idx) => (
            <article
              key={f.title}
              className="bda-spotlight bda-reveal bft-mini"
              style={{ ['--reveal-delay' as string]: `${(idx % 3) * 60}ms` }}
            >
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
