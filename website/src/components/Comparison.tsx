import React from 'react'

type CellValue = boolean | string

const ROWS: Array<{ label: string; mornix: CellValue; stock: CellValue; adApps: CellValue }> = [
  { label: '6 Wake-Up Challenges (Math, Memory, Shake, QR, NFC, Barcode)', mornix: true, stock: false, adApps: 'Paywalled' },
  { label: 'Smart Wake Window (local, no microphone)', mornix: true, stock: false, adApps: 'Sub only' },
  { label: 'Pomodoro Focus Timer + Weekly Charts', mornix: true, stock: false, adApps: false },
  { label: '10 Offline Sleep Sounds + 90m Cycle Calc', mornix: true, stock: false, adApps: 'Paywalled' },
  { label: '6 Handcrafted Glass Themes (Celestial Indigo default)', mornix: true, stock: 'Basic', adApps: 'Paid' },
  { label: 'Wake-Up Analytics, Streaks & Heatmap', mornix: true, stock: false, adApps: 'Paywalled' },
  { label: 'Full JSON Backup & Restore (Offline)', mornix: true, stock: false, adApps: false },
  { label: 'Zero Ads & No Forced Account', mornix: true, stock: true, adApps: false },
]

function Cell({ value, highlight }: { value: CellValue; highlight?: boolean }) {
  if (value === true) {
    return (
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: 26,
          height: 26,
          borderRadius: 9999,
          background: highlight ? 'var(--success-soft)' : 'var(--surface-sunken)',
          border: highlight ? '1px solid color-mix(in srgb, var(--success) 40%, transparent)' : '1px solid var(--border)',
          color: highlight ? 'var(--success)' : 'var(--text-secondary)',
          fontWeight: 700,
          fontSize: 13,
        }}
        aria-label="Included"
      >
        ✓
      </span>
    )
  }
  if (value === false) {
    return (
      <span style={{ color: 'var(--text-muted)', fontWeight: 700 }} aria-label="Not included">
        —
      </span>
    )
  }
  return (
    <span
      style={{
        display: 'inline-block',
        fontSize: 11.5,
        fontWeight: 600,
        color: 'var(--text-muted)',
        padding: '3px 9px',
        borderRadius: 9999,
        border: '1px solid var(--border)',
        background: 'var(--surface-sunken)',
      }}
    >
      {value}
    </span>
  )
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
        .bcm-wrap {
          position: relative;
          border-radius: 26px;
          border: 1px solid var(--border-strong);
          background: var(--card-glass);
          backdrop-filter: blur(18px);
          -webkit-backdrop-filter: blur(18px);
          overflow-x: auto;
          box-shadow: var(--shadow-card);
        }
        .bcm-wrap::before {
          content: "";
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 2.5px;
          background: var(--gradient-accent);
        }
        .bcm-table {
          width: 100%;
          min-width: 620px;
          border-collapse: collapse;
        }
        .bcm-table th,
        .bcm-table td {
          padding: 16px 20px;
          text-align: center;
          border-bottom: 1px solid var(--border);
          font-size: 13.5px;
        }
        .bcm-table th:first-child,
        .bcm-table td:first-child {
          text-align: left;
          font-weight: 500;
          color: var(--text);
        }
        .bcm-table th {
          font-size: 11.5px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.1em;
          color: var(--text-muted);
          background: color-mix(in srgb, var(--bg-secondary) 82%, transparent);
          padding-top: 20px;
          padding-bottom: 18px;
        }
        .bcm-table th.bda-col,
        .bcm-table td.bda-col {
          background: color-mix(in srgb, var(--accent) 9%, transparent);
          color: var(--accent);
        }
        .bcm-table tr:last-child td {
          border-bottom: none;
        }
        .bcm-table tbody tr {
          transition: background 150ms ease;
        }
        .bcm-table tbody tr:hover {
          background: color-mix(in srgb, var(--text) 3%, transparent);
        }
        @media (max-width: 640px) {
          .bcm-root { padding: 64px 0; }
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

        <div className="bcm-wrap bda-reveal">
          <table className="bcm-table">
            <thead>
              <tr>
                <th>Capability</th>
                <th className="bda-col">Mornix</th>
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
      </div>
    </section>
  )
}
