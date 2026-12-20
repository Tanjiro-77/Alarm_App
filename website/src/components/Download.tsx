import React from 'react'

const IOS_STORE_URL = (process.env.NEXT_PUBLIC_IOS_APP_STORE_URL || '').trim()
const ANDROID_STORE_URL = (
  process.env.NEXT_PUBLIC_ANDROID_PLAY_STORE_URL ||
  'https://play.google.com/store/apps/details?id=com.bydrop.alarm'
).trim()
const GITHUB_URL = (process.env.NEXT_PUBLIC_GITHUB_URL || '').trim().replace(/\/$/, '')
const SUPPORT_EMAIL = 'support@bydropalarm.app'

const IOS_FEATURES = [
  'Home screen quick actions',
  'Wake-up analytics and streak tracking',
  'QR, barcode, math, memory, and shake challenges',
  'Focus timer and sleep sounds',
]

const ANDROID_FEATURES = [
  'Home screen quick actions',
  'Exact alarms with wake lock',
  'Four custom themes',
  'NFC tag support',
]

const TRUST_ITEMS = [
  { label: 'No Ads', icon: 'shield' },
  { label: 'Zero Tracking', icon: 'lock' },
  { label: 'Works Offline', icon: 'clock' },
  { label: 'Open Source', icon: 'code' },
] as const

export default function Download() {
  return (
    <section
      id="download"
      className="bdl-root"
      aria-labelledby="download-heading"
    >
      <style>{`
        .bdl-root {
          position: relative;
          background: #06080f;
          color: #e2e8f0;
          padding: 96px 20px;
          overflow: clip;
          font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        }
        .bdl-glow-1, .bdl-glow-2 {
          position: absolute;
          border-radius: 9999px;
          pointer-events: none;
          filter: blur(130px);
          z-index: 0;
        }
        .bdl-glow-1 {
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          width: 640px;
          height: 420px;
          background: rgba(99, 102, 241, 0.14);
        }
        .bdl-glow-2 {
          top: -60px;
          right: -120px;
          width: 340px;
          height: 340px;
          background: rgba(255, 59, 92, 0.12);
        }
        .bdl-container {
          position: relative;
          z-index: 1;
          max-width: 980px;
          margin: 0 auto;
        }
        .bdl-header {
          text-align: center;
          margin-bottom: 52px;
        }
        .bdl-pill {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 6px 14px;
          border-radius: 9999px;
          border: 1px solid rgba(255, 59, 92, 0.35);
          background: rgba(255, 59, 92, 0.12);
          color: #fda4af;
          font-size: 12px;
          font-weight: 600;
          letter-spacing: 0.03em;
          margin-bottom: 18px;
        }
        .bdl-title {
          font-size: clamp(2rem, 4.5vw, 3.1rem);
          font-weight: 800;
          letter-spacing: -0.03em;
          line-height: 1.12;
          color: #ffffff;
          margin: 0 0 14px;
        }
        .bdl-title-grad {
          background: linear-gradient(90deg, #ff4d79, #818cf8, #22d3ee);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }
        .bdl-sub {
          max-width: 560px;
          margin: 0 auto;
          font-size: 16.5px;
          line-height: 1.65;
          color: #94a3b8;
        }
        .bdl-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 24px;
        }
        .bdl-card {
          position: relative;
          display: flex;
          flex-direction: column;
          border-radius: 26px;
          border: 1px solid rgba(255, 255, 255, 0.09);
          background: linear-gradient(180deg, rgba(255, 255, 255, 0.045), rgba(255, 255, 255, 0.015));
          backdrop-filter: blur(18px);
          padding: 32px;
          transition: border-color 180ms ease, transform 180ms ease;
        }
        .bdl-card:hover {
          border-color: rgba(255, 255, 255, 0.18);
          transform: translateY(-2px);
        }
        .bdl-card-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 22px;
        }
        .bdl-icon {
          width: 52px;
          height: 52px;
          border-radius: 16px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }
        .bdl-icon-ios {
          background: rgba(59, 130, 246, 0.14);
          border: 1px solid rgba(59, 130, 246, 0.3);
          color: #60a5fa;
        }
        .bdl-icon-android {
          background: rgba(16, 185, 129, 0.14);
          border: 1px solid rgba(16, 185, 129, 0.3);
          color: #34d399;
        }
        .bdl-os-badge {
          padding: 4px 11px;
          border-radius: 9999px;
          border: 1px solid rgba(255, 255, 255, 0.12);
          background: rgba(255, 255, 255, 0.05);
          color: #cbd5e1;
          font-size: 11.5px;
          font-weight: 600;
        }
        .bdl-card-title {
          font-size: 22px;
          font-weight: 700;
          color: #ffffff;
          margin: 0 0 10px;
        }
        .bdl-card-desc {
          font-size: 14.5px;
          line-height: 1.6;
          color: #94a3b8;
          margin: 0 0 24px;
        }
        .bdl-list {
          list-style: none;
          padding: 0;
          margin: 0 0 28px;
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
          line-height: 1.5;
          color: #cbd5e1;
        }
        .bdl-cta {
          margin-top: auto;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          width: 100%;
          padding: 13px 20px;
          border-radius: 14px;
          font-size: 14.5px;
          font-weight: 700;
          text-decoration: none;
          transition: opacity 150ms ease, transform 150ms ease;
        }
        .bdl-cta-primary {
          background: linear-gradient(90deg, #ff3b5c, #f43f5e);
          color: #ffffff;
        }
        .bdl-cta-primary:hover {
          opacity: 0.92;
          transform: translateY(-1px);
        }
        .bdl-cta-android {
          background: #ffffff;
          color: #0f172a;
        }
        .bdl-cta-android:hover {
          opacity: 0.92;
          transform: translateY(-1px);
        }
        .bdl-cta-disabled {
          border: 1px solid rgba(255, 255, 255, 0.12);
          background: rgba(255, 255, 255, 0.04);
          color: #94a3b8;
          cursor: default;
        }
        .bdl-cta:focus-visible,
        .bdl-link:focus-visible {
          outline: 2px solid #22d3ee;
          outline-offset: 2px;
        }
        .bdl-footer {
          margin-top: 48px;
          text-align: center;
        }
        .bdl-trust {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: center;
          gap: 24px;
          color: #94a3b8;
          font-size: 13.5px;
          font-weight: 500;
        }
        .bdl-trust-item {
          display: inline-flex;
          align-items: center;
          gap: 8px;
        }
        .bdl-feedback {
          margin: 22px auto 0;
          max-width: 560px;
          font-size: 13.5px;
          line-height: 1.6;
          color: #64748b;
        }
        .bdl-link {
          color: #67e8f9;
          text-decoration: none;
          font-weight: 600;
        }
        .bdl-link:hover {
          text-decoration: underline;
        }
        @media (max-width: 768px) {
          .bdl-grid {
            grid-template-columns: 1fr;
          }
          .bdl-card {
            padding: 24px;
          }
        }
      `}</style>

      <div className="bdl-glow-1" aria-hidden="true" />
      <div className="bdl-glow-2" aria-hidden="true" />

      <div className="bdl-container">
        <header className="bdl-header">
          <span className="bdl-pill">Download Now</span>
          <h2 id="download-heading" className="bdl-title">
            Ready for <span className="bdl-title-grad">Better Mornings?</span>
          </h2>
          <p className="bdl-sub">
            No ads. No third-party tracking SDKs. Core alarms and wake-up challenges work 100% offline.
          </p>
        </header>

        <div className="bdl-grid">
          {/* iOS Card */}
          <article className="bdl-card">
            <div className="bdl-card-top">
              <div className="bdl-icon bdl-icon-ios" aria-hidden="true">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.96 6.32c.67-.81 1.12-1.94 1-3.07-.96.04-2.13.64-2.82 1.45-.61.71-1.15 1.86-1.01 2.96 1.08.08 2.16-.54 2.83-1.34z" />
                </svg>
              </div>
              <span className="bdl-os-badge">iOS 15+</span>
            </div>

            <h3 className="bdl-card-title">iOS App Store</h3>
            <p className="bdl-card-desc">
              Native iOS experience with home screen quick actions, wake-up challenges, sleep tools, and focus timers.
            </p>

            <ul className="bdl-list" role="list">
              {IOS_FEATURES.map((item) => (
                <li key={item}>
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#60a5fa" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            {IOS_STORE_URL ? (
              <a
                href={IOS_STORE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="bdl-cta bdl-cta-primary"
                aria-label="Download ByDrop Alarm on iOS App Store"
              >
                Download on the App Store
              </a>
            ) : (
              <span
                className="bdl-cta bdl-cta-disabled"
                role="status"
                aria-label="ByDrop Alarm for iOS is coming soon to the App Store"
              >
                iOS release coming soon
              </span>
            )}
          </article>

          {/* Android Card */}
          <article className="bdl-card">
            <div className="bdl-card-top">
              <div className="bdl-icon bdl-icon-android" aria-hidden="true">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="5" y="10" width="14" height="10" rx="2" />
                  <path d="M8 10V8a4 4 0 0 1 8 0v2" />
                  <path d="M9 4 7.5 2.5" />
                  <path d="M15 4 16.5 2.5" />
                  <circle cx="9.5" cy="14" r="0.8" fill="currentColor" />
                  <circle cx="14.5" cy="14" r="0.8" fill="currentColor" />
                </svg>
              </div>
              <span className="bdl-os-badge">Android 8+</span>
            </div>

            <h3 className="bdl-card-title">Google Play Store</h3>
            <p className="bdl-card-desc">
              Native Android experience with exact alarms, wake locks, home screen quick actions, and four custom themes.
            </p>

            <ul className="bdl-list" role="list">
              {ANDROID_FEATURES.map((item) => (
                <li key={item}>
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#34d399" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <a
              href={ANDROID_STORE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="bdl-cta bdl-cta-android"
              aria-label="Download ByDrop Alarm on Google Play Store"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M3.61 1.814L13.793 12 3.61 22.186a.996.996 0 0 1-.61-.92V2.734a1 1 0 0 1 .61-.92zm10.89 10.893l2.302 2.302-10.937 6.333 8.635-8.635zm3.199-3.198l2.807 1.626a1 1 0 0 1 0 1.73l-2.808 1.626L15.206 12l2.493-2.491zM5.864 2.658L16.8 8.99l-2.302 2.302-8.634-8.634z" />
              </svg>
              Get it on Google Play
            </a>
          </article>
        </div>

        {/* Trust strip & feedback */}
        <div className="bdl-footer">
          <div className="bdl-trust">
            {TRUST_ITEMS.map((item) => (
              <span key={item.label} className="bdl-trust-item">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#67e8f9" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  {item.icon === 'shield' && <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />}
                  {item.icon === 'lock' && (
                    <>
                      <rect x="5" y="11" width="14" height="10" rx="2" />
                      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                    </>
                  )}
                  {item.icon === 'clock' && (
                    <>
                      <circle cx="12" cy="12" r="10" />
                      <path d="M12 6v6l4 2" />
                    </>
                  )}
                  {item.icon === 'code' && (
                    <>
                      <polyline points="16 18 22 12 16 6" />
                      <polyline points="8 6 2 12 8 18" />
                    </>
                  )}
                </svg>
                {item.label}
              </span>
            ))}
          </div>

          <p className="bdl-feedback">
            Have feedback or found a bug? Reach us at{' '}
            <a href={`mailto:${SUPPORT_EMAIL}`} className="bdl-link">
              {SUPPORT_EMAIL}
            </a>
            {GITHUB_URL ? (
              <>
                {' '}or open an issue on{' '}
                <a
                  href={`${GITHUB_URL}/issues`}
                  className="bdl-link"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  GitHub
                </a>
              </>
            ) : null}
            .
          </p>
        </div>
      </div>
    </section>
  )
}