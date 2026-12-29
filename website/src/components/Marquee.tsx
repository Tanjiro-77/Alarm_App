import React from 'react'

type MarqueeItem = {
  label: string
  highlight?: boolean
  dot?: 'accent' | 'accent2' | 'secondary' | 'success'
}

const ITEMS: MarqueeItem[] = [
  { label: 'v1.0.2 Live', highlight: true, dot: 'success' },
  { label: 'Direct Android APK', highlight: true, dot: 'accent' },
  { label: '9 Wake Missions', highlight: true, dot: 'accent2' },
  { label: 'Combo Chaining', highlight: true, dot: 'accent' },
  { label: 'Open-Meteo AQI', highlight: true, dot: 'secondary' },
  { label: 'Zero Mic · RECORD_AUDIO Blocked', highlight: true, dot: 'success' },
  { label: 'By Arnav Khari', highlight: true, dot: 'accent2' },
  { label: 'Math Challenge' },
  { label: 'Memory Sequence' },
  { label: 'Shake to Dismiss' },
  { label: 'Typing Challenge' },
  { label: 'Walk Steps' },
  { label: 'Photo Spot Match' },
  { label: 'QR Code Scan' },
  { label: 'NFC Tag Tap' },
  { label: 'Barcode Scan' },
  { label: 'Wake-Up Check' },
  { label: 'Sound Power-Up' },
  { label: 'Anti-Cheat Lock' },
  { label: '3s Hold Emergency Stop' },
  { label: 'OEM Battery Wizard' },
  { label: 'Smart Wake Window' },
  { label: 'Pomodoro Focus Timer' },
  { label: '90-Min Sleep Cycles' },
  { label: '10 Offline Sleep Sounds' },
  { label: '16 Alarm Sounds' },
  { label: 'Custom Sound Import' },
  { label: 'Nightstand Mode' },
  { label: 'Wake Stats & Streaks' },
  { label: 'Stopwatch & World Clock' },
  { label: 'JSON Backup & Restore' },
  { label: '6 Glass Themes' },
  { label: 'Celestial Indigo Glass' },
]

export default function Marquee() {
  const repeated = [...ITEMS, ...ITEMS]

  return (
    <div className="bmq-wrap" aria-hidden="true">
      <style>{`
        .bmq-wrap {
          position: relative;
          overflow: hidden;
          border-top: 1px solid var(--border-refract);
          border-bottom: 1px solid var(--border-refract);
          background:
            linear-gradient(
              180deg,
              color-mix(in srgb, var(--rim) 6%, transparent) 0%,
              transparent 24%,
              transparent 76%,
              color-mix(in srgb, var(--accent) 4%, transparent) 100%
            ),
            color-mix(in srgb, var(--bg-secondary) 84%, transparent);
          backdrop-filter: blur(16px) saturate(145%);
          -webkit-backdrop-filter: blur(16px) saturate(145%);
          box-shadow:
            inset 0 1px 0 var(--rim),
            inset 0 -1px 0 color-mix(in srgb, var(--border-strong) 45%, transparent);
          padding: 14px 0;
          mask-image: linear-gradient(to right, transparent, black 8%, black 92%, transparent);
          -webkit-mask-image: linear-gradient(to right, transparent, black 8%, black 92%, transparent);
        }
        .bmq-track {
          display: flex;
          align-items: center;
          gap: 12px;
          padding-right: 12px;
          width: max-content;
          animation: bdaMarquee 54s linear infinite;
          will-change: transform;
        }
        .bmq-wrap:hover .bmq-track {
          animation-play-state: paused;
        }
        .bmq-pill {
          display: inline-flex;
          align-items: center;
          gap: 9px;
          padding: 7px 14px;
          border-radius: 9999px;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.095em;
          text-transform: uppercase;
          color: var(--text);
          background: var(--glass-sheen), color-mix(in srgb, var(--card-glass) 88%, transparent);
          border: 1px solid var(--border-refract);
          border-top-color: var(--rim);
          box-shadow:
            inset 0 1px 0 color-mix(in srgb, var(--rim-strong) 65%, transparent),
            var(--glass-inner-shadow),
            0 6px 18px -14px rgba(0, 0, 0, 0.55);
          white-space: nowrap;
        }
        .bmq-pill-hi {
          background:
            var(--glass-sheen),
            linear-gradient(
              135deg,
              color-mix(in srgb, var(--accent) 18%, var(--card-glass-elevated)),
              color-mix(in srgb, var(--accent-2) 14%, var(--card-glass-elevated))
            );
          border-color: color-mix(in srgb, var(--accent) 42%, var(--border-refract));
          border-top-color: var(--rim-strong);
          box-shadow:
            inset 0 1px 0 var(--rim-strong),
            0 0 18px -10px var(--accent-glow),
            0 8px 20px -14px rgba(0, 0, 0, 0.6);
        }
        .bmq-dot {
          width: 6.5px;
          height: 6.5px;
          border-radius: 9999px;
          flex-shrink: 0;
        }
        [data-theme="daylight"] .bmq-wrap {
          background: color-mix(in srgb, var(--bg-secondary) 86%, transparent);
        }
        [data-theme="daylight"] .bmq-pill {
          background: rgba(255, 255, 255, 0.84);
          color: var(--text);
          box-shadow: inset 0 1px 0 #FFFFFF, 0 4px 12px -10px rgba(15, 23, 42, 0.22);
        }
        [data-theme="daylight"] .bmq-pill-hi {
          background: linear-gradient(
            135deg,
            color-mix(in srgb, var(--accent) 13%, #FFFFFF),
            color-mix(in srgb, var(--accent-2) 10%, #FFFFFF)
          );
          border-color: color-mix(in srgb, var(--accent) 36%, var(--border-refract));
        }
        @media (prefers-reduced-motion: reduce) {
          .bmq-wrap {
            overflow-x: auto;
            mask-image: none;
            -webkit-mask-image: none;
            padding-left: 16px;
            padding-right: 16px;
          }
          .bmq-track {
            animation: none;
            width: auto;
            flex-wrap: wrap;
            justify-content: center;
            gap: 8px;
          }
          .bmq-dup {
            display: none;
          }
        }
      `}</style>

      <div className="bmq-track">
        {repeated.map((item, idx) => {
          const isDup = idx >= ITEMS.length
          const dotColor =
            item.dot === 'success'
              ? 'var(--success)'
              : item.dot === 'secondary'
                ? 'var(--secondary)'
                : item.dot === 'accent2'
                  ? 'var(--accent-2)'
                  : item.dot === 'accent'
                    ? 'var(--accent)'
                    : idx % 3 === 0
                      ? 'var(--accent)'
                      : idx % 3 === 1
                        ? 'var(--accent-2)'
                        : 'var(--secondary)'
          const dotGlow =
            item.dot === 'success'
              ? '0 0 10px color-mix(in srgb, var(--success) 75%, transparent)'
              : item.highlight
                ? '0 0 10px var(--accent-glow)'
                : idx % 3 === 0
                  ? '0 0 8px var(--accent-glow)'
                  : 'none'

          return (
            <span
              key={`${item.label}-${idx}`}
              className={`bmq-pill${item.highlight ? ' bmq-pill-hi' : ''}${isDup ? ' bmq-dup' : ''}`}
            >
              <span
                className="bmq-dot"
                style={{
                  background: dotColor,
                  boxShadow: dotGlow,
                }}
              />
              {item.label}
            </span>
          )
        })}
      </div>
    </div>
  )
}
