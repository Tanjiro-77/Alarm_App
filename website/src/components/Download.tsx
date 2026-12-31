import React from 'react'

const INDUS_STORE_URL = (
  process.env.NEXT_PUBLIC_INDUS_STORE_URL || 'https://indusapp.store/16i4761f'
).trim()
const ANDROID_PLAY_URL = (process.env.NEXT_PUBLIC_ANDROID_PLAY_STORE_URL || '').trim()
const GITHUB_URL = (process.env.NEXT_PUBLIC_GITHUB_URL || '').trim().replace(/\/$/, '')
const SUPPORT_EMAIL = (
  process.env.NEXT_PUBLIC_SUPPORT_EMAIL || 'arnavkhari.77@gmail.com'
).trim()

const INDUS_FEATURES = [
  'Signed universal Android APK via PhonePe Indus Appstore',
  'Fast direct download built for Android devices',
  'Zero ads, zero forced accounts, 100% offline-first',
  'All 6 handcrafted glass themes included free',
]

const APK_FEATURES = [
  'Universal Android Release APK (Mornix-v1.1.0.apk)',
  'Built cleanly via EAS & GitHub Actions for Play Store & Indus',
  'All 9 missions, interactive Weather + AQI, Sound Mixer & spoken Briefing',
  'Experimental 5 Liquid Glass home screen widgets included',
]

const PLAY_FEATURES = [
  'Exact alarms with wake lock & full-screen intent',
  'All 9 wake-up missions + combo chaining (Math, Memory, Shake, Typing, Steps, Photo, QR, NFC, Barcode)',
  'Home screen quick actions & custom sound import',
  'Automatic updates via Google Play',
]

const INSTALL_STEPS = [
  {
    step: '1',
    title: 'Download Mornix-v1.1.0.apk',
    desc: 'Grab the universal Android APK from the release card above.',
  },
  {
    step: '2',
    title: 'Allow unknown apps once',
    desc: 'Approve install permission for your browser or Files app when prompted.',
  },
  {
    step: '3',
    title: 'Open & set your first mission',
    desc: 'Finish the quick battery setup wizard and wake up for real.',
  },
]

function PhonePeLogo() {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 24 24"
      fill="#A78BFA"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="PhonePe logo"
    >
      <path d="M10.206 9.941h2.949v4.692c-.402.201-.938.268-1.34.268-1.072 0-1.609-.536-1.609-1.743V9.941zm13.47 4.816c-1.523 6.449-7.985 10.442-14.433 8.919C2.794 22.154-1.199 15.691.324 9.243 1.847 2.794 8.309-1.199 14.757.324c6.449 1.523 10.442 7.985 8.919 14.433zm-6.231-5.888a.887.887 0 0 0-.871-.871h-1.609l-3.686-4.222c-.335-.402-.871-.536-1.407-.402l-1.274.401c-.201.067-.268.335-.134.469l4.021 3.82H6.386c-.201 0-.335.134-.335.335v.67c0 .469.402.871.871.871h.938v3.217c0 2.413 1.273 3.82 3.418 3.82.67 0 1.206-.067 1.877-.335v2.145c0 .603.469 1.072 1.072 1.072h.938a.432.432 0 0 0 .402-.402V9.874h1.542c.201 0 .335-.134.335-.335v-.67z" />
    </svg>
  )
}

function ApkIcon() {
  return (
    <svg
      width="26"
      height="26"
      viewBox="0 0 24 24"
      fill="none"
      stroke="#4CC39B"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      role="img"
      aria-label="Android APK icon"
    >
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  )
}

function GooglePlayLogo() {
  return (
    <svg
      width="24"
      height="26"
      viewBox="0 0 420 468"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Google Play logo"
    >
      <defs>
        <linearGradient id="gpGreen" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#63be6b" />
          <stop offset="50.6%" stopColor="#5bbc6a" />
          <stop offset="100%" stopColor="#4ab96a" />
        </linearGradient>
        <linearGradient id="gpBlue" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#3ec6f2" />
          <stop offset="100%" stopColor="#45afe3" />
        </linearGradient>
        <linearGradient id="gpYellow" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#faa51a" />
          <stop offset="38.7%" stopColor="#fab716" />
          <stop offset="74.1%" stopColor="#fac412" />
          <stop offset="100%" stopColor="#fac80f" />
        </linearGradient>
        <linearGradient id="gpRed" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ec3b50" />
          <stop offset="100%" stopColor="#e7515b" />
        </linearGradient>
      </defs>
      <path fill="url(#gpGreen)" d="M261.7 142.3L15 1.3C11.9-.5 8-.4 5 1.4c-3.1 1.8-5 5-5 8.6 0 0 .1 13 .2 34.4l179.7 179.7 81.8-81.8z" />
      <path fill="url(#gpBlue)" d="M.2 44.4C.5 121.6 1.4 309 1.8 402.3L180 224.1.2 44.4z" />
      <path fill="url(#gpYellow)" d="M402.9 223l-141.2-80.7-81.9 81.8 92.4 92.4L403 240.3c3.1-1.8 5-5.1 5-8.6 0-3.6-2-6.9-5.1-8.7z" />
      <path fill="url(#gpRed)" d="M1.7 402.3c.2 33.3.3 54.6.3 54.6 0 3.6 1.9 6.9 5 8.6 3.1 1.8 6.9 1.8 10 0l255.3-148.9-92.4-92.4L1.7 402.3z" />
    </svg>
  )
}

export default function Download() {
  return (
    <section id="download" className="bdl-root" aria-labelledby="download-heading">
      <style>{`
        .bdl-root {
          position: relative;
          padding: 96px 0;
          overflow: clip;
        }
        .bdl-glow-1,
        .bdl-glow-2 {
          position: absolute;
          border-radius: 9999px;
          filter: blur(126px);
          pointer-events: none;
        }
        .bdl-glow-1 {
          top: 40%;
          left: 34%;
          transform: translate(-50%, -50%);
          width: 520px;
          height: 340px;
          background: var(--accent-2);
          opacity: 0.24;
        }
        .bdl-glow-2 {
          top: 56%;
          right: 12%;
          width: 440px;
          height: 300px;
          background: var(--accent);
          opacity: 0.2;
        }
        [data-theme="daylight"] .bdl-glow-1 { opacity: 0.14; }
        [data-theme="daylight"] .bdl-glow-2 { opacity: 0.12; }
        .bdl-head {
          position: relative;
          z-index: 1;
          text-align: center;
          max-width: 650px;
          margin: 0 auto 48px;
        }
        .bdl-title {
          margin: 14px 0 12px;
          font-size: clamp(2rem, 4.5vw, 3.25rem);
          font-weight: 700;
          letter-spacing: -0.032em;
          line-height: 1.07;
        }
        .bdl-sub {
          font-size: 16px;
          color: var(--text-secondary);
        }
        .bdl-grid {
          position: relative;
          z-index: 1;
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          align-items: stretch;
          gap: 20px;
          max-width: 1180px;
          margin: 0 auto;
        }
        .bdl-card {
          padding: 34px 30px;
          height: 100%;
          display: flex;
          flex-direction: column;
          border-color: var(--border-refract);
          border-top-color: var(--rim-strong);
          background:
            radial-gradient(85% 70% at 100% 0%, color-mix(in srgb, var(--success) 10%, transparent), transparent 60%),
            var(--glass-sheen),
            var(--card-glass-elevated);
          box-shadow: var(--shadow-card);
          backdrop-filter: blur(22px) saturate(160%);
          -webkit-backdrop-filter: blur(22px) saturate(160%);
        }
        .bdl-card-apk {
          border-color: color-mix(in srgb, var(--success) 42%, var(--border-refract));
          border-top-color: var(--rim-strong);
          background:
            radial-gradient(92% 80% at 0% 0%, color-mix(in srgb, var(--success) 16%, transparent), transparent 62%),
            radial-gradient(75% 65% at 100% 100%, color-mix(in srgb, var(--info) 10%, transparent), transparent 65%),
            var(--glass-sheen),
            var(--card-glass-elevated);
          box-shadow:
            var(--shadow-card),
            0 0 54px -30px color-mix(in srgb, var(--success) 45%, transparent);
        }
        .bdl-card-apk:hover {
          border-color: color-mix(in srgb, var(--success) 58%, var(--rim-strong));
          box-shadow:
            inset 0 1px 0 var(--rim-strong),
            inset 1px 0 0 color-mix(in srgb, var(--rim) 70%, transparent),
            var(--glass-inner-shadow),
            0 32px 70px -28px color-mix(in srgb, var(--success) 40%, transparent);
        }
        .bdl-icon-apk {
          background: var(--glass-sheen), var(--success-soft);
          border-color: color-mix(in srgb, var(--success) 45%, var(--border-refract));
          box-shadow:
            inset 0 1px 0 var(--rim-strong),
            var(--glass-inner-shadow),
            0 12px 26px -12px color-mix(in srgb, var(--success) 38%, transparent);
        }
        .bdl-badge-apk {
          background: var(--glass-sheen), var(--success-soft);
          border-color: color-mix(in srgb, var(--success) 48%, var(--border-refract));
          box-shadow:
            inset 0 1px 0 var(--rim-strong),
            var(--glass-inner-shadow),
            0 0 18px -6px color-mix(in srgb, var(--success) 42%, transparent);
          color: color-mix(in srgb, var(--success) 72%, var(--text));
        }
        .bdl-cta {
          margin-top: auto;
          width: 100%;
        }
        .bdl-stripe {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 3px;
          z-index: 2;
        }
        .bdl-card-featured {
          border-color: color-mix(in srgb, var(--accent-2) 48%, var(--border-refract));
          border-top-color: var(--rim-strong);
          background:
            radial-gradient(92% 82% at 0% 0%, color-mix(in srgb, var(--accent-2) 18%, transparent), transparent 62%),
            radial-gradient(75% 65% at 100% 100%, color-mix(in srgb, var(--accent) 12%, transparent), transparent 65%),
            var(--glass-sheen),
            var(--card-glass-elevated);
          box-shadow:
            var(--shadow-card),
            0 0 58px -30px var(--accent-2-glow);
        }
        .bdl-card-featured:hover {
          border-color: color-mix(in srgb, var(--accent-2) 62%, var(--rim-strong));
          box-shadow:
            inset 0 1px 0 var(--rim-strong),
            inset 1px 0 0 color-mix(in srgb, var(--rim) 70%, transparent),
            var(--glass-inner-shadow),
            0 32px 72px -28px var(--accent-2-glow);
        }
        .bdl-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 20px;
          gap: 10px;
        }
        .bdl-icon {
          width: 56px;
          height: 56px;
          border-radius: 17px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          background: var(--glass-sheen), var(--card-glass-elevated);
          border: 1px solid var(--border-refract);
          border-top-color: var(--rim-strong);
          box-shadow:
            inset 0 1px 0 var(--rim-strong),
            var(--glass-inner-shadow),
            0 12px 26px -14px rgba(2, 5, 14, 0.48);
        }
        .bdl-icon-indus {
          background: var(--glass-sheen), color-mix(in srgb, var(--accent-2) 16%, var(--card-glass-elevated));
          border-color: color-mix(in srgb, var(--accent-2) 44%, var(--border-refract));
          border-top-color: var(--rim-strong);
          box-shadow:
            inset 0 1px 0 var(--rim-strong),
            var(--glass-inner-shadow),
            0 12px 26px -12px var(--accent-2-glow);
        }
        .bdl-badge {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.04em;
          padding: 5.5px 12.5px;
          border-radius: 9999px;
          background: var(--glass-sheen), var(--surface-sunken);
          border: 1px solid var(--border-refract);
          box-shadow: inset 0 1px 0 var(--rim-strong), var(--glass-inner-shadow);
          color: var(--text-secondary);
        }
        .bdl-badge-live {
          background: var(--glass-sheen), color-mix(in srgb, var(--accent-2) 18%, transparent);
          border-color: color-mix(in srgb, var(--accent-2) 48%, var(--border-refract));
          box-shadow:
            inset 0 1px 0 var(--rim-strong),
            var(--glass-inner-shadow),
            0 0 18px -6px var(--accent-2-glow);
          color: color-mix(in srgb, var(--accent-2) 60%, var(--text));
        }
        .bdl-live-dot {
          width: 6.5px;
          height: 6.5px;
          border-radius: 9999px;
          background: var(--accent-2);
          box-shadow: 0 0 8px var(--accent-2-glow);
          flex-shrink: 0;
        }
        .bdl-list {
          list-style: none;
          margin: 18px 0 28px;
          display: flex;
          flex-direction: column;
          gap: 11px;
          flex: 1;
        }
        .bdl-list li {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          font-size: 14px;
          color: var(--text-secondary);
        }
        .bdl-check {
          width: 19px;
          height: 19px;
          border-radius: 9999px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          font-size: 11px;
          font-weight: 700;
          margin-top: 2px;
          flex-shrink: 0;
          box-shadow: inset 0 1px 0 var(--rim-strong), var(--glass-inner-shadow);
        }
        .bdl-check-indus {
          background: var(--glass-sheen), color-mix(in srgb, var(--accent-2) 18%, transparent);
          border: 1px solid color-mix(in srgb, var(--accent-2) 38%, var(--border-refract));
          color: color-mix(in srgb, var(--accent-2) 62%, var(--text));
        }
        .bdl-check-play {
          background: var(--glass-sheen), var(--success-soft);
          border: 1px solid color-mix(in srgb, var(--success) 38%, var(--border-refract));
          color: var(--success);
        }
        .bdl-steps {
          position: relative;
          z-index: 1;
          max-width: 1180px;
          margin: 26px auto 0;
          padding: 22px 26px;
          border-radius: 22px;
          border: 1px solid var(--border-refract);
          border-top-color: var(--rim-strong);
          background:
            radial-gradient(60% 110% at 50% 0%, color-mix(in srgb, var(--accent) 8%, transparent), transparent 70%),
            var(--glass-sheen),
            var(--card-glass-elevated);
          backdrop-filter: blur(18px) saturate(150%);
          -webkit-backdrop-filter: blur(18px) saturate(150%);
          box-shadow: var(--shadow-card);
        }
        .bdl-steps-label {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          color: var(--accent);
          margin-bottom: 16px;
        }
        .bdl-steps-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 18px;
          align-items: stretch;
        }
        .bdl-step {
          position: relative;
          display: flex;
          align-items: flex-start;
          gap: 12px;
          padding: 12px 14px;
          border-radius: 15px;
          background: var(--surface-sunken);
          border: 1px solid var(--border);
        }
        .bdl-step-num {
          width: 28px;
          height: 28px;
          border-radius: 9999px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          font-size: 12.5px;
          font-weight: 700;
          font-variant-numeric: tabular-nums;
          color: #ffffff;
          background: var(--gradient-accent);
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.3), 0 8px 18px -6px var(--accent-glow);
        }
        .bdl-step-title {
          font-size: 13.5px;
          font-weight: 700;
          color: var(--text);
          line-height: 1.3;
        }
        .bdl-step-desc {
          font-size: 12.25px;
          color: var(--text-secondary);
          line-height: 1.48;
          margin-top: 2px;
        }
        .bdl-note {
          position: relative;
          z-index: 1;
          text-align: center;
          margin-top: 30px;
          font-size: 13.5px;
          color: var(--text-muted);
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 6px;
        }
        .bdl-note a {
          color: var(--accent);
          font-weight: 600;
        }
        .bdl-note a:hover {
          text-decoration: underline;
        }
        .bdl-credit {
          font-size: 12.5px;
          color: var(--text-secondary);
        }
        .bdl-credit strong {
          color: var(--text);
          font-weight: 600;
        }
        .bdl-disabled {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 100%;
          min-height: 49px;
          padding: 13px 20px;
          border-radius: 9999px;
          border: 1px solid var(--border-refract);
          border-top-color: var(--rim);
          background: var(--glass-sheen), var(--surface-sunken);
          box-shadow: inset 0 1px 0 var(--rim), var(--glass-inner-shadow);
          color: var(--text-muted);
          font-size: 13.5px;
          font-weight: 700;
          text-align: center;
        }
        @supports not (backdrop-filter: blur(1px)) {
          .bdl-card,
          .bdl-card-featured,
          .bdl-card-apk,
          .bdl-steps {
            background: var(--card);
          }
        }
        @media (max-width: 1024px) {
          .bdl-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
          .bdl-steps-grid { grid-template-columns: 1fr; gap: 10px; }
        }
        @media (max-width: 768px) {
          .bdl-root { padding: 72px 0; }
          .bdl-grid { grid-template-columns: 1fr; }
          .bdl-card { padding: 26px 20px; }
          .bdl-steps { padding: 18px 16px; }
        }
      `}</style>

      <div className="bdl-glow-1" aria-hidden="true" />
      <div className="bdl-glow-2" aria-hidden="true" />

      <div className="bda-container">
        <header className="bdl-head bda-reveal">
          <span className="bda-overline">Download for Android</span>
          <h2 id="download-heading" className="bdl-title">
            Ready for <span className="bda-text-gradient">better mornings?</span>
          </h2>
          <p className="bdl-sub">
            Launching first on PhonePe&apos;s Indus Appstore — with Google Play Store coming soon.
            No ads, no forced accounts, 100% offline-first.
          </p>
        </header>

        <div className="bdl-grid">
          <article className="bda-spotlight bda-glass-shimmer bda-reveal bdl-card bdl-card-apk">
            <div className="bdl-stripe" style={{ background: 'linear-gradient(90deg, #4CC39B, #38BDF8, #6394FF)' }} aria-hidden="true" />
            <div className="bdl-top">
              <div className="bdl-icon bdl-icon-apk">
                <ApkIcon />
              </div>
              <span className="bdl-badge bdl-badge-apk">
                <span className="bdl-live-dot" style={{ background: 'var(--success)' }} aria-hidden="true" />
                v1.1.0 • APK
              </span>
            </div>
            <h3 style={{ fontSize: 22, fontWeight: 700 }}>Direct Android APK</h3>
            <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginTop: 6 }}>
              Universal APK built automatically with GitHub Actions — install in seconds.
            </p>
            <ul className="bdl-list">
              {APK_FEATURES.map((item) => (
                <li key={item}>
                  <span className="bdl-check bdl-check-play" aria-hidden="true">
                    ✓
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <div className="bdl-cta">
              {GITHUB_URL ? (
                <a
                  href={`${GITHUB_URL}/releases/latest`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bda-btn bda-btn-primary"
                  style={{ width: '100%' }}
                >
                  Download APK (GitHub)
                </a>
              ) : (
                <span className="bdl-disabled" role="status">
                  Built via GitHub Actions (build-apk.yml)
                </span>
              )}
            </div>
          </article>

          <article className="bda-spotlight bda-glass-shimmer bda-reveal bdl-card bdl-card-featured">
            <div className="bdl-stripe" style={{ background: 'linear-gradient(90deg, #5B8DEF, #8B7EF8, #A78BFA)' }} aria-hidden="true" />
            <div className="bdl-top">
              <div className="bdl-icon bdl-icon-indus">
                <PhonePeLogo />
              </div>
              <span className="bdl-badge bdl-badge-live">
                <span className="bdl-live-dot" aria-hidden="true" />
                PhonePe • Indus
              </span>
            </div>
            <h3 style={{ fontSize: 22, fontWeight: 700 }}>PhonePe Indus Appstore</h3>
            <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginTop: 6 }}>
              Get Mornix on PhonePe&apos;s Indus Appstore — fast, signed Android APK release.
            </p>
            <ul className="bdl-list">
              {INDUS_FEATURES.map((item) => (
                <li key={item}>
                  <span className="bdl-check bdl-check-indus" aria-hidden="true">
                    ✓
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <div className="bdl-cta">
              {INDUS_STORE_URL ? (
                <a
                  href={INDUS_STORE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bda-btn bda-btn-primary"
                  style={{ width: '100%' }}
                >
                  Get it on Indus Appstore
                </a>
              ) : (
                <span className="bdl-disabled" role="status">
                  Available soon on Indus Appstore
                </span>
              )}
            </div>
          </article>

          <article
            className="bda-spotlight bda-glass-shimmer bda-reveal bdl-card"
            style={{ ['--reveal-delay' as string]: '80ms' }}
          >
            <div className="bdl-stripe" style={{ background: 'linear-gradient(90deg, var(--accent), var(--success))' }} aria-hidden="true" />
            <div className="bdl-top">
              <div className="bdl-icon">
                <GooglePlayLogo />
              </div>
              <span className="bdl-badge">Coming Soon</span>
            </div>
            <h3 style={{ fontSize: 22, fontWeight: 700 }}>Google Play Store</h3>
            <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginTop: 6 }}>
              Official Android App Bundle coming to Google Play soon.
            </p>
            <ul className="bdl-list">
              {PLAY_FEATURES.map((item) => (
                <li key={item}>
                  <span className="bdl-check bdl-check-play" aria-hidden="true">
                    ✓
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <div className="bdl-cta">
              {ANDROID_PLAY_URL ? (
                <a
                  href={ANDROID_PLAY_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bda-btn bda-btn-primary"
                  style={{ width: '100%' }}
                >
                  Get it on Google Play
                </a>
              ) : (
                <span className="bdl-disabled" role="status">
                  Coming soon to Google Play
                </span>
              )}
            </div>
          </article>
        </div>

        <aside className="bdl-steps" aria-label="How to install the APK">
          <div className="bdl-steps-label">
            <span>How to Install the APK</span>
          </div>
          <ol className="bdl-steps-grid" style={{ listStyle: 'none' }}>
            {INSTALL_STEPS.map((item) => (
              <li key={item.step} className="bdl-step">
                <span className="bdl-step-num" aria-hidden="true">
                  {item.step}
                </span>
                <div>
                  <p className="bdl-step-title">{item.title}</p>
                  <p className="bdl-step-desc">{item.desc}</p>
                </div>
              </li>
            ))}
          </ol>
        </aside>

        <div className="bdl-note">
          <p className="bdl-credit">
            Built &amp; maintained by <strong>Arnav Khari</strong> ·{' '}
            <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
            {GITHUB_URL ? (
              <>
                {' '}·{' '}
                <a href={`${GITHUB_URL}/issues`} target="_blank" rel="noopener noreferrer">
                  GitHub Issues
                </a>
              </>
            ) : null}
          </p>
        </div>
      </div>
    </section>
  )
}
