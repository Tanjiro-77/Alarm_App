'use client'

const features = [
  {
    id: 'challenges',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M9 11l3 3L22 4"/>
        <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
      </svg>
    ),
    title: 'Wake-Up Challenges',
    description: 'Prove you\'re awake with 6 challenge types: Math problems, Memory sequences, Shake phone, QR codes, NFC tags, and Barcode scanning. No more snoozing through alarms!',
    features: ['Math Problems', 'Memory Sequences', 'Shake to Dismiss', 'QR Code Scan', 'NFC Tag Tap', 'Barcode Scan'],
  },
  {
    id: 'smart-alarm',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 1 12 2z"/>
        <path d="M12 6v6l4 2"/>
        <path d="M12 18a6 6 0 0 0-6-6H4"/>
      </svg>
    ),
    title: 'Smart Alarm / Sleep Phase Detection',
    description: 'Wake up during light sleep using accelerometer-based sleep phase detection. Set a smart window (10-60 min) and the alarm triggers at your optimal wake moment.',
    features: ['Light Sleep Detection', 'Configurable Smart Window', 'Accelerometer-Based', 'Privacy-First (Local Only)', 'Sensitivity Settings'],
  },
  {
    id: 'focus',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="10"/>
        <polyline points="12 6 12 12 16 14"/>
      </svg>
    ),
    title: 'Focus / Pomodoro Timer',
    description: 'Boost productivity with Pomodoro timers. 4 built-in presets (Classic, Extended, Quick, Deep Work) plus custom presets. Track sessions with detailed statistics and weekly charts.',
    features: ['4 Built-in Presets', 'Custom Presets', 'Session Statistics', 'Weekly Focus Charts', 'Session History'],
  },
  {
    id: 'profiles',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
        <circle cx="9" cy="7" r="4"/>
        <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
        <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
      </svg>
    ),
    title: 'Alarm Profiles / Groups',
    description: 'Switch between alarm configurations instantly. Built-in profiles for Work Week, Weekend, Travel, plus custom profiles with custom icons, colors, and active days.',
    features: ['Work Week Profile', 'Weekend Profile', 'Travel Profile', 'Custom Profiles', 'Quick Switch'],
  },
  {
    id: 'sleep-routine',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 1 12 2z"/>
        <path d="M12 6v6l4 2"/>
        <path d="M12 18a6 6 0 0 0-6-6H4"/>
      </svg>
    ),
    title: 'Bedtime Routine Builder',
    description: 'Create personalized wind-down routines with 9 activity types. Drag to reorder, set durations, and get reminders. Activities include meditation, reading, stretching, and more.',
    features: ['9 Activity Types', 'Drag to Reorder', 'Custom Durations', 'Routine Reminders', 'Progress Tracking'],
  },
  {
    id: 'stats',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <line x1="18" y1="20" x2="18" y2="10"/>
        <line x1="12" y1="20" x2="12" y2="4"/>
        <line x1="6" y1="20" x2="6" y2="14"/>
      </svg>
    ),
    title: 'Statistics Dashboard',
    description: 'Track your wake-up patterns with detailed analytics. On-time rates, streak tracking, wake consistency scores, snooze habits, and alarm effectiveness rankings.',
    features: ['On-Time Rate', 'Streak Tracking', 'Wake Consistency', 'Snooze Analysis', 'Alarm Effectiveness'],
  },
  {
    id: 'weather',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 1 12 2z"/>
        <path d="M12 6v6l4 2"/>
      </svg>
    ),
    title: 'Weather Integration',
    description: 'See current weather and forecasts for your saved cities. Perfect for planning your morning routine or checking conditions in other time zones.',
    features: ['Current Conditions', '5-Day Forecast', 'Per-City Weather', 'Auto Location', 'Mock Data Fallback'],
  },
  {
    id: 'sleep-sounds',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <polygon points="11 5 6 9 2 9 2 15 6 15 11 5 11 5"/>
        <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"/>
      </svg>
    ),
    title: 'Sleep Sounds Library',
    description: '10 premium sleep sounds including rain, white/brown/pink noise, ocean waves, forest ambience, fireplace, wind chimes, night train, and heartbeat. All work offline.',
    features: ['Rain & Pink Noise', 'White/Brown Noise', 'Ocean Waves', 'Forest Ambience', 'Fireplace & More'],
  },
  {
    id: 'custom-sounds',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
        <polyline points="7 10 12 15 17 10"/>
      </svg>
    ),
    title: 'Custom Sound Import',
    description: 'Import your own MP3, WAV, M4A, AAC, OGG, or FLAC files as alarm sounds. Preview before saving, manage your library, and use custom sounds for any alarm.',
    features: ['MP3/WAV/M4A/AAC/FLAC/OGG', 'Preview Before Save', 'Library Management', 'Use for Any Alarm', 'Up to 50MB Files'],
  },
  {
    id: 'widgets',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="3" width="7" height="7" rx="1"/>
        <rect x="14" y="3" width="7" height="7" rx="1"/>
        <rect x="3" y="14" width="7" height="7" rx="1"/>
        <rect x="14" y="14" width="7" height="7" rx="1"/>
      </svg>
    ),
    title: 'Home Screen Widgets',
    description: 'Quick access widgets for iOS and Android. Next alarm widget, timer presets, focus session control. Also supports iOS Lock Screen complications, Live Activities, and StandBy mode.',
    features: ['iOS Widgets (S/M/L)', 'Android Widgets', 'Lock Screen Complications', 'Live Activities', 'StandBy Mode'],
  },
  {
    id: 'export-import',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
        <polyline points="7 10 12 15 17 10"/>
        <line x1="17" y1="21" x2="17" y2="11"/>
      </svg>
    ),
    title: 'Export / Import Data',
    description: 'Full JSON backup and restore. Export all alarms, settings, history, timers, and world cities. Import to restore or migrate between devices. Works 100% offline.',
    features: ['Full Data Export', 'One-Click Import', 'JSON Format', 'Offline Operation', 'Version Compatible'],
  },
  {
    id: 'themes',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="5"/>
        <line x1="12" y1="1" x2="12" y2="3"/>
        <line x1="12" y1="21" x2="12" y2="23"/>
        <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/>
        <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
        <line x1="1" y1="12" x2="3" y2="12"/>
        <line x1="21" y1="12" x2="23" y2="12"/>
        <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/>
        <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
      </svg>
    ),
    title: '4 Beautiful Themes',
    description: 'Choose from 4 carefully crafted themes: Obsidian (default), Midnight, Graphite, and Daylight. Each with carefully tuned colors for day and night use.',
    features: ['Obsidian (Default)', 'Midnight Blue', 'Graphite Amber', 'Clean Daylight'],
  },
]

export default function Features() {
  return (
    <section id="features" className="section" aria-labelledby="features-heading">
      <div className="container">
        <header className="text-center mb-16">
          <span className="badge badge-primary mb-4">Core Features</span>
          <h2 id="features-heading" className="section-title">Everything You Need for Better Mornings</h2>
          <p className="section-subtitle">
            Powerful features designed to help you wake up refreshed, stay focused, and sleep better.
          </p>
        </header>

        <div className="grid grid-3">
          {features.map((feature, index) => (
            <article
              key={feature.id}
              className="card group"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <div className="icon icon-lg icon-square bg-[var(--primary)]/10 text-[var(--primary)] mb-6 group-hover:scale-110 transition-transform duration-300">
                {feature.icon}
              </div>
              <h3 className="text-xl font-semibold text-[var(--foreground)] mb-3">
                {feature.title}
              </h3>
              <p className="text-[var(--muted-foreground)] mb-6 line-height-relaxed">
                {feature.description}
              </p>
              <ul className="space-y-2" role="list">
                {feature.features.map((f, i) => (
                  <li key={i} className="flex items-center gap-2 text-sm text-[var(--muted-foreground)] group-hover:text-[var(--foreground)] transition-colors">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="text-[var(--primary)] flex-shrink-0">
                      <polyline points="20 6 9 17 4 12"/>
                    </svg>
                    {f}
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