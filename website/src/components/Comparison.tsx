import React from 'react'

type CellValue = boolean | string

const ROWS: Array<{ label: string; mornix: CellValue; stock: CellValue; adApps: CellValue }> = [
  { label: '9 Wake-Up Missions + Combo Chaining (Math, Memory, Shake, Typing, Steps, Photo, QR, NFC, Barcode)', mornix: true, stock: false, adApps: 'Paywalled' },
  { label: 'Wake-Up Check + Sound Power-Up + Anti-Cheat Lock + 3s Hold Emergency Stop', mornix: true, stock: false, adApps: 'Sub only' },
  { label: 'Keyless Live Weather + AQI + Hourly & 7-Day Forecast (Open-Meteo)', mornix: true, stock: false, adApps: 'Paywalled' },
  { label: 'Smart Wake Window (local, zero microphone · RECORD_AUDIO blocked)', mornix: true, stock: false, adApps: 'Sub only' },
  { label: 'Pomodoro Focus Timer + Weekly Charts', mornix: true, stock: false, adApps: false },
  { label: '10 Offline Sleep Sounds + 90m Cycle Calc', mornix: true, stock: false, adApps: 'Paywalled' },
  { label: '6 Handcrafted Glass Themes (Celestial Indigo default)', mornix: true, stock: 'Basic', adApps: 'Paid' },
  { label: 'Wake-Up Analytics, Streaks & Heatmap', mornix: true, stock: false, adApps: 'Paywalled' },
  { label: 'Full JSON Backup & Restore (Offline)', mornix: true, stock: false, adApps: false },
  { label: 'Zero Ads & No Forced Account', mornix: true, stock: true, adApps: false },
]

function CheckIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <polyline points="20 6 9 17 4 12" />
    </svg>
  )
}

function Cell({ value, highlight }: { value: CellValue; highlight?: boolean }) {
  if (value === true) {
    return (
      <span className={highlight ? 'bcm-check bcm-check-hi' : 'bcm-check'} aria-label="Included">
        <CheckIcon />
      </span>
    )
  }
  if (value === false) {
    return (
      <span className="bcm-dash" aria-label="Not included">
        —
      </span>
    )
  }
  return <span className="bcm-pill-muted">{value}</span>
}

export default function Comparison() {
  return (
    <section id="compare" className="bcm-root" aria-labelledby="compare-heading">
      <style>{`
        .bcm-root {
          padding: 88px 0;
          position: relative;
        }
        .bcm-head {
          text-align: center;
          max-width: 640px;
          margin: 0 auto 44px;
        }
        .bcm-title {
          margin: 14px 0 10px;
          font-size: clamp(1.9rem, 4vw, 2.95rem);
          font-weight: 700;
          letter-spacing: -0.03em;
          line-height: 1.09;
        }
        .bcm-scroll-hint {
          display: none;
          align-items: center;
          justify-content: flex-end;
          gap: 6px;
          margin-bottom: 10px;
          padding-right: 4px;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: var(--text-muted);
        }
        .bcm-wrap {
          position: relative;
          border-radius: 28px;
          border: 1px solid var(--border-refract);
          border-top-color: var(--rim-strong);
          background: var(--glass-sheen), var(--card-glass-elevated);
          backdrop-filter: blur(22px) saturate(160%);
          -webkit-backdrop-filter: blur(22px) saturate(160%);
          overflow: hidden;
          box-shadow:
            var(--shadow-card),
            0 0 74px -32px var(--accent-glow);
        }
        .bcm-wrap::before {
          content: "";
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 3px;
          background: var(--gradient-accent-wide);
          z-index: 3;
          pointer-events: none;
        }
        .bcm-wrap::after {
          content: "";
          position: absolute;
          inset: 0;
          border-radius: inherit;
          padding: 1px;
          background: linear-gradient(
            145deg,
            var(--rim-strong) 0%,
            color-mix(in srgb, var(--accent) 56%, transparent) 24%,
            transparent 50%,
            color-mix(in srgb, var(--accent-2) 42%, transparent) 100%
          );
          -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
          -webkit-mask-composite: xor;
          mask-composite: exclude;
          opacity: 0.55;
          pointer-events: none;
          z-index: 3;
        }
        .bcm-scroll {
          overflow-x: auto;
          -webkit-overflow-scrolling: touch;
          position: relative;
          z-index: 1;
        }
        .bcm-scroll-fade {
          display: none;
          position: absolute;
          top: 3px;
          right: 0;
          bottom: 0;
          width: 34px;
          background: linear-gradient(90deg, transparent, color-mix(in srgb, var(--bg) 68%, transparent));
          pointer-events: none;
          z-index: 4;
        }
        .bcm-table {
          width: 100%;
          min-width: 660px;
          border-collapse: collapse;
        }
        .bcm-table th,
        .bcm-table td {
          padding: 16px 20px;
          text-align: center;
          border-bottom: 1px solid color-mix(in srgb, var(--border-refract) 60%, transparent);
          font-size: 13.5px;
        }
        .bcm-table th:first-child,
        .bcm-table td:first-child {
          text-align: left;
          font-weight: 500;
          color: var(--text-secondary);
          transition: color 160ms ease;
          max-width: 390px;
        }
        .bcm-table tbody tr:hover td:first-child {
          color: var(--text);
        }
        .bcm-table th {
          font-size: 11.5px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.1em;
          color: var(--text-muted);
          background: color-mix(in srgb, var(--bg-secondary) 74%, transparent);
          box-shadow: inset 0 -1px 0 var(--border-refract);
          padding-top: 24px;
          padding-bottom: 20px;
          vertical-align: middle;
        }
        .bcm-table th.bda-col {
          position: relative;
          background: linear-gradient(
            180deg,
            color-mix(in srgb, var(--accent) 22%, transparent) 0%,
            color-mix(in srgb, var(--accent-2) 12%, transparent) 100%
          );
          color: var(--text);
          border-left: 1px solid color-mix(in srgb, var(--accent) 44%, var(--border-refract));
          border-right: 1px solid color-mix(in srgb, var(--accent) 44%, var(--border-refract));
          box-shadow:
            inset 0 2px 0 color-mix(in srgb, var(--accent) 82%, #FFFFFF),
            inset 0 -1px 0 color-mix(in srgb, var(--accent) 32%, var(--border-refract)),
            inset 0 0 28px color-mix(in srgb, var(--accent) 18%, transparent);
        }
        .bcm-table td.bda-col {
          background: linear-gradient(
            180deg,
            color-mix(in srgb, var(--accent) 10.5%, transparent),
            color-mix(in srgb, var(--accent-2) 8.5%, transparent)
          );
          border-left: 1px solid color-mix(in srgb, var(--accent) 32%, var(--border-refract));
          border-right: 1px solid color-mix(in srgb, var(--accent) 32%, var(--border-refract));
          box-shadow: inset 0 0 24px -10px color-mix(in srgb, var(--accent) 26%, transparent);
          transition: background 160ms ease, box-shadow 160ms ease;
        }
        .bcm-mornix-head {
          display: inline-flex;
          flex-direction: column;
          align-items: center;
          gap: 6px;
        }
        .bcm-mornix-name {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-size: 12.5px;
          font-weight: 800;
          letter-spacing: 0.08em;
          color: var(--text);
          white-space: nowrap;
        }
        .bcm-ver-badge {
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 0.04em;
          text-transform: none;
          padding: 2px 7px;
          border-radius: 9999px;
          color: #FFFFFF;
          background: var(--gradient-accent);
          box-shadow: 0 4px 14px -4px var(--accent-glow), inset 0 1px 0 rgba(255, 255, 255, 0.35);
        }
        .bcm-free-pill {
          display: inline-flex;
          align-items: center;
          padding: 2.5px 10px;
          border-radius: 9999px;
          font-size: 9.5px;
          font-weight: 700;
          letter-spacing: 0.07em;
          text-transform: uppercase;
          color: var(--accent);
          background: var(--glass-sheen), var(--accent-soft);
          border: 1px solid color-mix(in srgb, var(--accent) 44%, var(--border-refract));
          box-shadow: inset 0 1px 0 var(--rim-strong);
          white-space: nowrap;
        }
        .bcm-check {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 30px;
          height: 30px;
          border-radius: 9999px;
          background: var(--glass-sheen), var(--surface-sunken);
          border: 1px solid var(--border-refract);
          box-shadow: inset 0 1px 0 var(--rim), var(--glass-inner-shadow);
          color: var(--text-secondary);
          transition: transform 180ms ease, box-shadow 180ms ease;
        }
        .bcm-check-hi {
          background: var(--glass-sheen), var(--success-soft);
          border: 1px solid color-mix(in srgb, var(--success) 56%, var(--border-refract));
          box-shadow:
            inset 0 1px 0 var(--rim-strong),
            var(--glass-inner-shadow),
            0 0 16px -3px color-mix(in srgb, var(--success) 62%, transparent);
          color: var(--success);
        }
        .bcm-dash {
          color: var(--text-muted);
          font-weight: 700;
          font-size: 15px;
        }
        .bcm-pill-muted {
          display: inline-block;
          font-size: 11.5px;
          font-weight: 600;
          color: var(--text-muted);
          padding: 3.5px 10px;
          border-radius: 9999px;
          border: 1px solid var(--border-refract);
          background: var(--glass-sheen), var(--surface-sunken);
          box-shadow: inset 0 1px 0 color-mix(in srgb, var(--rim) 65%, transparent), var(--glass-inner-shadow);
          white-space: nowrap;
        }
        .bcm-table tr:last-child td {
          border-bottom: none;
        }
        .bcm-table tr:last-child td.bda-col {
          box-shadow:
            inset 0 -2px 0 color-mix(in srgb, var(--accent) 44%, transparent),
            inset 0 0 24px -10px color-mix(in srgb, var(--accent) 26%, transparent);
        }
        .bcm-table tbody tr {
          transition: background 160ms ease;
        }
        .bcm-table tbody tr:hover {
          background: color-mix(in srgb, var(--text) 4%, transparent);
        }
        .bcm-table tbody tr:hover td.bda-col {
          background: linear-gradient(
            180deg,
            color-mix(in srgb, var(--accent) 16%, transparent),
            color-mix(in srgb, var(--accent-2) 13%, transparent)
          );
          box-shadow: inset 0 0 30px -8px color-mix(in srgb, var(--accent) 42%, transparent);
        }
        .bcm-table tbody tr:hover .bcm-check-hi {
          transform: scale(1.08);
          box-shadow:
            inset 0 1px 0 var(--rim-strong),
            0 0 20px -2px color-mix(in srgb, var(--success) 74%, transparent);
        }
        .bcm-foot {
          margin-top: 20px;
          display: flex;
          justify-content: center;
        }
        .bcm-foot-note {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 8px 16px;
          border-radius: 9999px;
          font-size: 13px;
          font-weight: 500;
          color: var(--text-secondary);
          background: var(--glass-sheen), var(--card-glass);
          border: 1px solid var(--border-refract);
          border-top-color: var(--rim);
          box-shadow: inset 0 1px 0 var(--rim), var(--glass-inner-shadow), 0 12px 28px -18px rgba(0, 0, 0, 0.5);
          transition: border-color 200ms ease, color 200ms ease, transform 200ms ease;
        }
        .bcm-foot-note:hover {
          color: var(--text);
          border-color: color-mix(in srgb, var(--accent) 46%, var(--border-strong));
          transform: translateY(-1px);
        }
        .bcm-foot-note strong {
          color: var(--text);
          font-weight: 700;
        }
        .bcm-foot-dot {
          width: 7px;
          height: 7px;
          border-radius: 9999px;
          background: var(--success);
          box-shadow: 0 0 10px color-mix(in srgb, var(--success) 68%, transparent);
          flex-shrink: 0;
        }

        /* ── Daylight Theme Polish ── */
        [data-theme="daylight"] .bcm-wrap {
          box-shadow:
            var(--shadow-card),
            0 0 54px -26px color-mix(in srgb, var(--accent) 32%, transparent);
        }
        [data-theme="daylight"] .bcm-table th.bda-col {
          background: linear-gradient(
            180deg,
            color-mix(in srgb, var(--accent) 14%, #FFFFFF) 0%,
            color-mix(in srgb, var(--accent-2) 8%, #FFFFFF) 100%
          );
          box-shadow:
            inset 0 2px 0 var(--accent),
            inset 0 -1px 0 color-mix(in srgb, var(--accent) 26%, var(--border-refract));
        }
        [data-theme="daylight"] .bcm-table td.bda-col {
          background: color-mix(in srgb, var(--accent) 6.5%, transparent);
          box-shadow: none;
        }
        [data-theme="daylight"] .bcm-table tbody tr:hover td.bda-col {
          background: color-mix(in srgb, var(--accent) 11%, transparent);
        }
        [data-theme="daylight"] .bcm-check-hi {
          background: color-mix(in srgb, var(--success) 14%, #FFFFFF);
          box-shadow: 0 0 12px -4px color-mix(in srgb, var(--success) 45%, transparent);
        }
        [data-theme="daylight"] .bcm-pill-muted {
          background: rgba(15, 23, 42, 0.045);
        }
        [data-theme="daylight"] .bcm-foot-note {
          background: rgba(255, 255, 255, 0.8);
          box-shadow: inset 0 1px 0 #FFFFFF, 0 10px 24px -16px rgba(15, 23, 42, 0.16);
        }

        @supports not (backdrop-filter: blur(1px)) {
          .bcm-wrap {
            background: var(--card);
          }
        }
        @media (max-width: 720px) {
          .bcm-scroll-hint {
            display: flex;
          }
          .bcm-scroll-fade {
            display: block;
          }
          .bcm-table th,
          .bcm-table td {
            padding: 14px 14px;
          }
          .bcm-table th:last-child,
          .bcm-table td:last-child {
            padding-right: 28px;
          }
        }
        @media (max-width: 640px) {
          .bcm-root { padding: 64px 0; }
          .bcm-foot-note {
            font-size: 12px;
            padding: 7px 13px;
            text-align: center;
          }
        }
      `}</style>

      <div className="bda-container">
        <header className="bcm-head bda-reveal">
          <span className="bda-overline">Why Mornix</span>
          <h2 id="compare-heading" className="bcm-title">
            No ads. No subscriptions.{' '}
            <span className="bda-text-gradient">Just mornings done right.</span>
          </h2>
        </header>

        <div className="bcm-scroll-hint" aria-hidden="true">
          <span>Swipe to compare</span>
          <span>→</span>
        </div>

        <div className="bcm-wrap bda-reveal">
          <div className="bcm-scroll">
            <table className="bcm-table">
              <thead>
                <tr>
                  <th>Capability</th>
                  <th className="bda-col">
                    <span className="bcm-mornix-head">
                      <span className="bcm-mornix-name">
                        <span>Mornix</span>
                        <span className="bcm-ver-badge">v1.0.2</span>
                      </span>
                      <span className="bcm-free-pill">Free Forever</span>
                    </span>
                  </th>
                  <th>Stock Clock</th>
                  <th>Ad-Heavy Apps</th>
                </tr>
              </thead>
              <tbody>
                {ROWS.map((row) => (
                  <tr key={row.label}>
                    <td>{row.label}</td>
                    <td className="bda-col">
                      <Cell value={row.mornix} highlight />
                    </td>
                    <td>
                      <Cell value={row.stock} />
                    </td>
                    <td>
                      <Cell value={row.adApps} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="bcm-scroll-fade" aria-hidden="true" />
        </div>

        <div className="bcm-foot bda-reveal">
          <a href="/#developer" className="bcm-foot-note">
            <span className="bcm-foot-dot" aria-hidden="true" />
            <span>
              Made free for everyone by <strong>Arnav Khari</strong> · Direct Android APK, zero paywalls.
            </span>
          </a>
        </div>
      </div>
    </section>
  )
}
