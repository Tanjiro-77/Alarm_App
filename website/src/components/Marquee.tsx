import React from 'react'

const ITEMS = [
  'Math Challenge',
  'Memory Sequence',
  'Shake to Dismiss',
  'QR Code Scan',
  'NFC Tag Tap',
  'Barcode Scan',
  'Smart Wake Window',
  'Pomodoro Focus Timer',
  '90-Min Sleep Cycles',
  '10 Ambient Sleep Sounds',
  '16 Alarm Sounds',
  'Custom Sound Import',
  'Nightstand Bedside Clock',
  'Wake Stats & Streaks',
  'Stopwatch & World Clock',
  'JSON Backup & Restore',
  '6 Handcrafted Themes',
  'Celestial Indigo Glass',
  'Quick Alarm Templates',
  'Enable / Disable All',
  'Pull-to-Sync Alarms',
  'Keyless Local Weather',
  '100% Offline-First',
]

export default function Marquee() {
  const repeated = [...ITEMS, ...ITEMS]
  return (
    <div className="bda-marquee-wrap" aria-hidden="true">
      <div className="bda-marquee-track">
        {repeated.map((label, idx) => (
          <span
            key={`${label}-${idx}`}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 10,
              fontSize: 11.5,
              fontWeight: 700,
              letterSpacing: '0.11em',
              textTransform: 'uppercase',
              color: 'var(--text-secondary)',
              whiteSpace: 'nowrap',
            }}
          >
            <span
              style={{
                width: 6,
                height: 6,
                borderRadius: 9999,
                background: idx % 3 === 0 ? 'var(--accent)' : idx % 3 === 1 ? 'var(--accent-2)' : 'var(--secondary)',
                boxShadow: idx % 3 === 0 ? '0 0 10px var(--accent-glow)' : 'none',
              }}
            />
            {label}
          </span>
        ))}
      </div>
    </div>
  )
}
