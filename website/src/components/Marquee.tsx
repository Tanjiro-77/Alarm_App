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
  '10 Sleep Sounds',
  '16 Alarm Sounds',
  'Custom Sound Import',
  'OLED Nightstand',
  'Wake Stats & Streaks',
  'Stopwatch & World Clock',
  'JSON Backup & Restore',
  '4 OLED Themes',
  'Quick Alarm Templates',
  'Enable / Disable All',
  'Pull-to-Sync Alarms',
  'Default Ringtone & Snooze',
  'Clear History & Reset',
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
              gap: 34,
              fontSize: 12,
              fontWeight: 700,
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              color: 'var(--text-secondary)',
              whiteSpace: 'nowrap',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
              <span
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: 9999,
                  background: 'var(--accent)',
                }}
              />
              {label}
            </span>
          </span>
        ))}
      </div>
    </div>
  )
}
