import React from 'react'

const INDUS_STORE_URL = (process.env.NEXT_PUBLIC_INDUS_STORE_URL || '').trim()
const ANDROID_PLAY_URL = (process.env.NEXT_PUBLIC_ANDROID_PLAY_STORE_URL || '').trim()
const GITHUB_URL = (process.env.NEXT_PUBLIC_GITHUB_URL || '').trim().replace(/\/$/, '')
const SUPPORT_EMAIL = (
  process.env.NEXT_PUBLIC_SUPPORT_EMAIL || 'arnavkhari.77@gmail.com'
).trim()

const INDUS_FEATURES = [
  'Signed universal Android APK via PhonePe Indus Appstore',
  'Fast direct download built for Indian Android devices',
  'Zero ads, zero forced accounts, 100% offline-first',
  'All 4 OLED & daylight themes included free',
]

const PLAY_FEATURES = [
  'Exact alarms with wake lock & full-screen intent',
  'All 6 wake-up challenges (Math, Memory, Shake, QR, NFC, Barcode)',
  'Home screen quick actions & custom sound import',
  'Automatic updates via Google Play',
]

function PhonePeLogo() {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 24 24"
      fill="#7C3AED"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="PhonePe logo"
    >
      <path d="M10.206 9.941h2.949v4.692c-.402.201-.938.268-1.34.268-1.072 0-1.609-.536-1.609-1.743V9.941zm13.47 4.816c-1.523 6.449-7.985 10.442-14.433 8.919C2.794 22.154-1.199 15.691.324 9.243 1.847 2.794 8.309-1.199 14.757.324c6.449 1.523 10.442 7.985 8.919 14.433zm-6.231-5.888a.887.887 0 0 0-.871-.871h-1.609l-3.686-4.222c-.335-.402-.871-.536-1.407-.402l-1.274.401c-.201.067-.268.335-.134.469l4.021 3.82H6.386c-.201 0-.335.134-.335.335v.67c0 .469.402.871.871.871h.938v3.217c0 2.413 1.273 3.82 3.418 3.82.67 0 1.206-.067 1.877-.335v2.145c0 .603.469 1.072 1.072 1.072h.938a.432.432 0 0 0 .402-.402V9.874h1.542c.201 0 .335-.134.335-.335v-.67z" />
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
        .bdl-glow {
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          width: 680px;
          height: 360px;
          border-radius: 9999px;
          background: #5F259F;
          opacity: 0.2;
          filter: blur(130px);
          pointer-events: none;
        }
        .bdl-head {
          position: relative;
          z-index: 1;
          text-align: center;
          max-width: 640px;
          margin: 0 auto 48px;
        }
        .bdl-title {
          margin: 14px 0 12px;
          font-size: clamp(2rem, 4.5vw, 3.2rem);
          font-weight: 700;
          letter-spacing: -0.03em;
          line-height: 1.08;
        }
        .bdl-sub {
          font-size: 16px;
          color: var(--text-secondary);
        }
        .bdl-grid {
          position: relative;
          z-index: 1;
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 20px;
          max-width: 960px;
          margin: 0 auto;
        }
        .bdl-card {
          padding: 32px;
          display: flex;
          flex-direction: column;
        }
        .bdl-card-featured {
          border-color: rgba(124, 58, 237, 0.45);
        }
        .bdl-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 20px;
          gap: 10px;
        }
        .bdl-icon {
          width: 54px;
          height: 54px;
          border-radius: 16px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          background: var(--bg-secondary);
          border: 1px solid var(--border-strong);
        }
        .bdl-badge {
          font-size: 11.5px;
          font-weight: 700;
          padding: 5px 12px;
          border-radius: 9999px;
          background: var(--bg-secondary);
          border: 1px solid var(--border-strong);
          color: var(--text-secondary);
        }
        .bdl-badge-live {
          background: rgba(95, 37, 159, 0.18);
          border-color: rgba(124, 58, 237, 0.48);
          color: #C4B5FD;
        }
        .bdl-list {
          list-style: none;
          margin: 18px 0 28px;
          display: flex;
          flex-direction: column;
          gap: 10px;
          flex: 1;
        }
        .bdl-list li {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          font-size: 14px;
          color: var(--text-secondary);
        }
        .bdl-note {
          position: relative;
          z-index: 1;
          text-align: center;
          margin-top: 38px;
          font-size: 13.5px;
          color: var(--text-muted);
        }
        .bdl-note a {
          color: var(--accent);
          font-weight: 600;
        }
        .bdl-note a:hover {
          text-decoration: underline;
        }
        .bdl-disabled {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 100%;
          padding: 13px 20px;
          border-radius: 9999px;
          border: 1px solid var(--border-strong);
          background: var(--bg-secondary);
          color: var(--text-muted);
          font-size: 14px;
          font-weight: 700;
        }
        @media (max-width: 768px) {
          .bdl-root { padding: 72px 0; }
          .bdl-grid { grid-template-columns: 1fr; }
          .bdl-card { padding: 24px; }
        }
      `}</style>

      <div className="bdl-glow" aria-hidden="true" />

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
          {/* Primary Card: PhonePe Indus Appstore */}
          <article className="bda-spotlight bda-reveal bdl-card bdl-card-featured">
            <div className="bdl-top">
              <div
                className="bdl-icon"
                style={{
                  background: 'rgba(95, 37, 159, 0.14)',
                  borderColor: 'rgba(124, 58, 237, 0.4)',
                }}
              >
                <PhonePeLogo />
              </div>
              <span className="bdl-badge bdl-badge-live">PhonePe • Indus</span>
            </div>
            <h3 style={{ fontSize: 22, fontWeight: 700 }}>Indus Appstore</h3>
            <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginTop: 6 }}>
              Get Mornix on PhonePe&apos;s Indus Appstore — fast, signed Android APK release.
            </p>
            <ul className="bdl-list">
              {INDUS_FEATURES.map((item) => (
                <li key={item}>
                  <span style={{ color: '#A78BFA', fontWeight: 700 }} aria-hidden="true">✓</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            {INDUS_STORE_URL ? (
              <a
                href={INDUS_STORE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="bda-btn bda-btn-primary"
                style={{
                  width: '100%',
                  background: 'linear-gradient(135deg, #5F259F 0%, #8B5CF6 100%)',
                }}
              >
                Get it on Indus Appstore
              </a>
            ) : (
              <span className="bdl-disabled" role="status">
                Available soon on Indus Appstore
              </span>
            )}
          </article>

          {/* Secondary Card: Google Play Store (Coming Soon) */}
          <article
            className="bda-spotlight bda-reveal bdl-card"
            style={{ ['--reveal-delay' as string]: '80ms', opacity: 0.92 }}
          >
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
                  <span style={{ color: 'var(--success)', fontWeight: 700 }} aria-hidden="true">✓</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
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
          </article>
        </div>

        <p className="bdl-note">
          Questions or feedback? Email{' '}
          <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
          {GITHUB_URL ? (
            <>
              {' '}or open an issue on{' '}
              <a href={`${GITHUB_URL}/issues`} target="_blank" rel="noopener noreferrer">
                GitHub
              </a>
            </>
          ) : null}
          .
        </p>
      </div>
    </section>
  )
}
