import React from 'react'

interface FeatureItem {
  id: string
  accent: string
  title: string
  description: string
  features: string[]
  icon: React.ReactNode
}

const FEATURES: FeatureItem[] = [
  {
    id: 'challenges',
    accent: '#ff4d79',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M9 11l3 3L22 4" />
        <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
      </svg>
    ),
    title: 'Wake-Up Challenges',
    description:
      "Prove you're awake with 6 challenge types: Math problems, Memory sequences, Shake phone, QR codes, NFC tags, and Barcode scanning. No more snoozing through alarms!",
    features: [
      'Math Problems',
      'Memory Sequences',
      'Shake to Dismiss',
      'QR Code Scan',
      'NFC Tag Tap',
      'Barcode Scan',
    ],
  },
  {
    id: 'smart-alarm',
    accent: '#818cf8',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="13" r="8" />
        <path d="M12 9v4l2.5 2.5" />
        <path d="M5 3 2 6" />
        <path d="m22 6-3-3" />
      </svg>
    ),
    title: 'Smart Wake Window',
    description:
      'Set a window (10–60 min) before your alarm and ByDrop rings you at a consistent moment inside it, so you can wake up a little earlier and more naturally. Computed entirely on your device.',
    features: [
      'Configurable Wake Window',
      'Stable Per-Day Ring Time',
      'No Sensors Required',
      'Privacy-First (Local Only)',
    ],
  },
  {
    id: 'focus',
    accent: '#22d3ee',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="10" />
        <polyline points="12 6 12 12 16 14" />
      </svg>
    ),
    title: 'Focus / Pomodoro Timer',
    description:
      'Boost productivity with Pomodoro timers. 4 built-in presets (Classic, Extended, Quick, Deep Work) plus custom presets. Track sessions with detailed statistics and weekly charts.',
    features: [
      '4 Built-in Presets',
      'Custom Presets',
      'Session Statistics',
      'Weekly Focus Charts',
      'Session History',
    ],
  },
  {
    id: 'profiles',
    accent: '#34d399',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    ),
    title: 'Alarm Profiles / Groups',
    description:
      'Switch between alarm configurations instantly. Built-in profiles for Work Week, Weekend, Travel, plus custom profiles with custom icons, colors, and active days.',
    features: [
      'Work Week Profile',
      'Weekend Profile',
      'Travel Profile',
      'Custom Profiles',
      'Quick Switch',
    ],
  },
  {
    id: 'sleep-routine',
    accent: '#a78bfa',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
      </svg>
    ),
    title: 'Bedtime Routine Builder',
    description:
      'Create personalized wind-down routines with 9 activity types. Drag to reorder, set durations, and get reminders. Activities include meditation, reading, stretching, and more.',
    features: [
      '9 Activity Types',
      'Drag to Reorder',
      'Custom Durations',
      'Routine Reminders',
      'Progress Tracking',
    ],
  },
  {
    id: 'stats',
    accent: '#f59e0b',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <line x1="18" y1="20" x2="18" y2="10" />
        <line x1="12" y1="20" x2="12" y2="4" />
        <line x1="6" y1="20" x2="6" y2="14" />
      </svg>
    ),
    title: 'Statistics Dashboard',
    description:
      'Track your wake-up patterns with detailed analytics. On-time rates, streak tracking, wake consistency scores, snooze habits, and alarm effectiveness rankings.',
    features: [
      'On-Time Rate',
      'Streak Tracking',
      'Wake Consistency',
      'Snooze Analysis',
      'Alarm Effectiveness',
    ],
  },
  {
    id: 'weather',
    accent: '#38bdf8',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" />
      </svg>
    ),
    title: 'Weather Integration',
    description:
      'See current weather and forecasts for your saved cities. Perfect for planning your morning routine or checking conditions in other time zones.',
    features: [
      'Current Conditions',
      '5-Day Forecast',
      'Per-City Weather',
      'Current Location (GPS)',
      'Bring Your Own API Key',
    ],
  },
  {
    id: 'sleep-sounds',
    accent: '#34d399',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
        <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
        <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
      </svg>
    ),
    title: 'Sleep Sounds Library',
    description:
      '10 premium sleep sounds including rain, white/brown/pink noise, ocean waves, forest ambience, fireplace, wind chimes, night train, and heartbeat. All work offline.',
    features: [
      'Rain & Pink Noise',
      'White/Brown Noise',
      'Ocean Waves',
      'Forest Ambience',
      'Fireplace & More',
    ],
  },
  {
    id: 'custom-sounds',
    accent: '#ff4d79',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M9 18V5l12-2v13" />
        <circle cx="6" cy="18" r="3" />
        <circle cx="18" cy="16" r="3" />
      </svg>
    ),
    title: 'Custom Sound Import',
    description:
      'Import your own MP3, WAV, M4A, AAC, OGG, or FLAC files as alarm sounds. Preview before saving, manage your library, and use custom sounds for any alarm.',
    features: [
      'MP3/WAV/M4A/AAC/FLAC/OGG',
      'Preview Before Save',
      'Library Management',
      'Use for Any Alarm',
      'Up to 50MB Files',
    ],
  },
  {
    id: 'shortcuts',
    accent: '#f59e0b',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
      </svg>
    ),
    title: 'App Shortcuts',
    description:
      'Jump straight into what matters from your home screen. Long-press the app icon to create an alarm, start a timer, or open focus mode.',
    features: [
      'Create Alarm',
      'Start Timer',
      'Open Focus Mode',
      'Home Screen Quick Actions',
    ],
  },
  {
    id: 'export-import',
    accent: '#22d3ee',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
        <polyline points="17 8 12 3 7 8" />
        <line x1="12" y1="3" x2="12" y2="15" />
      </svg>
    ),
    title: 'Export / Import Data',
    description:
      'Full JSON backup and restore. Export all alarms, settings, history, timers, and world cities. Import to restore or migrate between devices. Works 100% offline.',
    features: [
      'Full Data Export',
      'One-Click Import',
      'JSON Format',
      'Offline Operation',
      'Version Compatible',
    ],
  },
  {
    id: 'themes',
    accent: '#818cf8',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="5" />
        <line x1="12" y1="1" x2="12" y2="3" />
        <line x1="12" y1="21" x2="12" y2="23" />
        <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
        <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
        <line x1="1" y1="12" x2="3" y2="12" />
        <line x1="21" y1="12" x2="23" y2="12" />
        <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
        <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
      </svg>
    ),
    title: '4 Beautiful Themes',
    description:
      'Choose from 4 carefully crafted themes: Obsidian (default), Midnight, Graphite, and Daylight. Each with carefully tuned colors for day and night use.',
    features: [
      'Obsidian (Default)',
      'Midnight Blue',
      'Graphite Amber',
      'Clean Daylight',
    ],
  },
]

export default function Features() {
  return (
    <section
      id="features"
      className="bft-root"
      aria-labelledby="features-heading"
    >
      <style>{`
        .bft-root {
          position: relative;
          background: #06080f;
          color: #e2e8f0;
          padding: 96px 20px;
          overflow: clip;
          font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        }
        .bft-glow-1, .bft-glow-2 {
          position: absolute;
          border-radius: 9999px;
          pointer-events: none;
          filter: blur(130px);
          z-index: 0;
        }
        .bft-glow-1 {
          top: -80px;
          left: 50%;
          transform: translateX(-50%);
          width: 720px;
          height: 360px;
          background: rgba(99, 102, 241, 0.14);
        }
        .bft-glow-2 {
          bottom: -120px;
          left: -140px;
          width: 380px;
          height: 380px;
          background: rgba(255, 59, 92, 0.1);
        }
        .bft-container {
          position: relative;
          z-index: 1;
          max-width: 1120px;
          margin: 0 auto;
        }
        .bft-header {
          text-align: center;
          margin-bottom: 56px;
        }
        .bft-pill {
          display: inline-flex;
          align-items: center;
          padding: 6px 14px;
          border-radius: 9999px;
          border: 1px solid rgba(129, 140, 248, 0.35);
          background: rgba(99, 102, 241, 0.14);
          color: #c7d2fe;
          font-size: 12px;
          font-weight: 600;
          letter-spacing: 0.03em;
          margin-bottom: 18px;
        }
        .bft-title {
          font-size: clamp(2rem, 4.5vw, 3.1rem);
          font-weight: 800;
          letter-spacing: -0.03em;
          line-height: 1.12;
          color: #ffffff;
          margin: 0 0 14px;
        }
        .bft-title-grad {
          background: linear-gradient(90deg, #ff4d79, #818cf8, #22d3ee);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }
        .bft-sub {
          max-width: 600px;
          margin: 0 auto;
          font-size: 16.5px;
          line-height: 1.65;
          color: #94a3b8;
        }
        .bft-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 20px;
        }
        .bft-card {
          display: flex;
          flex-direction: column;
          border-radius: 22px;
          border: 1px solid rgba(255, 255, 255, 0.08);
          background: linear-gradient(180deg, rgba(255, 255, 255, 0.04), rgba(255, 255, 255, 0.015));
          backdrop-filter: blur(16px);
          padding: 26px;
          transition: border-color 180ms ease, transform 180ms ease;
        }
        .bft-card:hover {
          border-color: rgba(255, 255, 255, 0.18);
          transform: translateY(-2px);
        }
        .bft-icon {
          width: 46px;
          height: 46px;
          border-radius: 14px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 18px;
          flex-shrink: 0;
        }
        .bft-card-title {
          font-size: 18px;
          font-weight: 700;
          color: #ffffff;
          margin: 0 0 10px;
          letter-spacing: -0.01em;
        }
        .bft-card-desc {
          font-size: 14px;
          line-height: 1.65;
          color: #94a3b8;
          margin: 0 0 20px;
          flex: 1;
        }
        .bft-list {
          list-style: none;
          padding: 16px 0 0;
          margin: 0;
          border-top: 1px solid rgba(255, 255, 255, 0.07);
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .bft-list li {
          display: flex;
          align-items: center;
          gap: 9px;
          font-size: 13px;
          color: #cbd5e1;
        }
        @media (max-width: 1024px) {
          .bft-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }
        @media (max-width: 640px) {
          .bft-grid {
            grid-template-columns: 1fr;
          }
          .bft-card {
            padding: 22px;
          }
        }
      `}</style>

      <div className="bft-glow-1" aria-hidden="true" />
      <div className="bft-glow-2" aria-hidden="true" />

      <div className="bft-container">
        <header className="bft-header">
          <span className="bft-pill">Core Features</span>
          <h2 id="features-heading" className="bft-title">
            Everything You Need for <span className="bft-title-grad">Better Mornings</span>
          </h2>
          <p className="bft-sub">
            Powerful features designed to help you wake up refreshed, stay focused, and sleep better.
          </p>
        </header>

        <div className="bft-grid">
          {FEATURES.map((feature) => (
            <article key={feature.id} className="bft-card">
              <div
                className="bft-icon"
                style={{
                  backgroundColor: `${feature.accent}1A`,
                  border: `1px solid ${feature.accent}44`,
                  color: feature.accent,
                }}
              >
                {feature.icon}
              </div>

              <h3 className="bft-card-title">{feature.title}</h3>
              <p className="bft-card-desc">{feature.description}</p>

              <ul className="bft-list" role="list">
                {feature.features.map((item) => (
                  <li key={item}>
                    <svg
                      width="15"
                      height="15"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke={feature.accent}
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      style={{ flexShrink: 0 }}
                      aria-hidden="true"
                    >
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}