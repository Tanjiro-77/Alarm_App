'use client'

import React, { useState } from 'react'

const FAQS = [
  {
    q: 'Is Mornix really 100% free with zero ads?',
    a: 'Yes. All 9 wake-up missions, Combo Chaining, 16 alarm options, 10 offline sleep sounds, Pomodoro Focus, live weather & AQI, analytics, JSON backup, and all 6 Liquid Glass themes are unlocked free with zero ads and zero subscriptions.',
  },
  {
    q: 'Will my alarm still ring if my phone is locked or closed?',
    a: 'Mornix uses a native Android AlarmManager + ForegroundService engine with exact alarms, wake lock, full-screen intent, and boot rescheduling. For Xiaomi, Samsung, Oppo, Realme, OnePlus, or Vivo devices, follow the built-in OEM Battery Wizard to prevent aggressive battery killing.',
  },
  {
    q: 'How does Mornix handle live weather & location privacy?',
    a: 'Live weather, UV index, and air quality (PM2.5/PM10) come directly from Open-Meteo without requiring an API key. Foreground location is optional — you can skip GPS and search any city manually. Coordinates are never stored on any Mornix server.',
  },
  {
    q: 'Does Mornix record audio or use my microphone?',
    a: 'Never. android.permission.RECORD_AUDIO is explicitly blocked in Mornix’s Android build configuration. Even the gentle Wake Window is calculated locally on-device with zero microphone usage.',
  },
  {
    q: 'What if I cannot scan my QR code or NFC tag during an alarm?',
    a: 'Mornix includes a deliberate 3-second hold Emergency Stop button on the ringing screen so you are never locked out of silencing an alarm in an urgent situation.',
  },
  {
    q: 'How do I install the Android APK built via GitHub Actions?',
    a: 'Run the Build Android APK workflow in GitHub Actions (or grab the release APK attached to any v* tag), download Mornix-v1.1.0.apk on your Android device, allow installing from your browser/files app once, and install directly.',
  },
]

const SUPPORT_EMAIL = (
  process.env.NEXT_PUBLIC_SUPPORT_EMAIL || 'arnavkhari.77@gmail.com'
).trim()

export default function Faq() {
  const [openIdx, setOpenIdx] = useState<number | null>(0)

  return (
    <section id="faq" className="bfq-root" aria-labelledby="faq-heading">
      <style>{`
        .bfq-root {
          position: relative;
          padding: 88px 0;
          overflow: clip;
        }
        .bfq-glow {
          position: absolute;
          top: 52%;
          left: 50%;
          transform: translate(-50%, -50%);
          width: 640px;
          height: 360px;
          border-radius: 9999px;
          background: var(--accent-2);
          opacity: 0.1;
          filter: blur(130px);
          pointer-events: none;
        }
        [data-theme="daylight"] .bfq-glow {
          opacity: 0.06;
        }
        .bfq-head {
          position: relative;
          z-index: 1;
          text-align: center;
          max-width: 640px;
          margin: 0 auto 40px;
        }
        .bfq-title {
          margin: 14px 0 10px;
          font-size: clamp(1.9rem, 4vw, 2.9rem);
          font-weight: 700;
          letter-spacing: -0.032em;
          line-height: 1.09;
        }
        .bfq-sub {
          font-size: 15.5px;
          color: var(--text-secondary);
        }
        .bfq-list {
          position: relative;
          z-index: 1;
          max-width: 820px;
          margin: 0 auto;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        .bfq-item {
          position: relative;
          border-radius: 22px;
          border: 1px solid var(--border-refract);
          border-top-color: var(--rim);
          background: var(--glass-sheen), var(--card-glass-elevated);
          backdrop-filter: blur(18px) saturate(150%);
          -webkit-backdrop-filter: blur(18px) saturate(150%);
          box-shadow: inset 0 1px 0 var(--rim), var(--glass-inner-shadow), 0 14px 36px -24px rgba(2, 5, 14, 0.56);
          overflow: hidden;
          transition:
            border-color 220ms ease,
            box-shadow 260ms ease,
            transform 220ms cubic-bezier(0.22, 1, 0.36, 1);
        }
        .bfq-item:hover {
          border-color: color-mix(in srgb, var(--accent) 34%, var(--border-refract));
        }
        .bfq-item-open {
          border-color: color-mix(in srgb, var(--accent) 56%, var(--border-refract));
          border-top-color: var(--rim-strong);
          box-shadow:
            inset 0 1px 0 var(--rim-strong),
            var(--glass-inner-shadow),
            0 0 0 1px color-mix(in srgb, var(--accent) 18%, transparent),
            0 20px 46px -22px var(--accent-glow);
        }
        .bfq-item-open::before {
          content: "";
          position: absolute;
          top: 14px;
          bottom: 14px;
          left: 0;
          width: 3px;
          border-radius: 0 3px 3px 0;
          background: var(--gradient-accent);
          box-shadow: 0 0 14px var(--accent-glow);
        }
        .bfq-btn {
          width: 100%;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          padding: 20px 22px;
          background: transparent;
          border: none;
          color: var(--text);
          font-size: 15.5px;
          font-weight: 600;
          letter-spacing: -0.01em;
          text-align: left;
          cursor: pointer;
        }
        .bfq-q-wrap {
          display: flex;
          align-items: center;
          gap: 14px;
          min-width: 0;
        }
        .bfq-num {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 30px;
          height: 24px;
          border-radius: 8px;
          font-size: 11.5px;
          font-weight: 700;
          letter-spacing: 0.04em;
          font-variant-numeric: tabular-nums;
          flex-shrink: 0;
          color: var(--text-muted);
          background: var(--surface-sunken);
          border: 1px solid var(--border);
          transition: color 220ms ease, background 220ms ease, border-color 220ms ease;
        }
        .bfq-num-open {
          color: var(--accent);
          background: var(--accent-soft);
          border-color: color-mix(in srgb, var(--accent) 42%, transparent);
        }
        .bfq-icon {
          width: 30px;
          height: 30px;
          border-radius: 9999px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          background: var(--surface-sunken);
          border: 1px solid var(--border-refract);
          color: var(--accent);
          box-shadow: inset 0 1px 0 var(--rim);
          transition:
            transform 260ms cubic-bezier(0.22, 1, 0.36, 1),
            background 220ms ease,
            border-color 220ms ease,
            color 220ms ease,
            box-shadow 220ms ease;
        }
        .bfq-icon-open {
          transform: rotate(45deg);
          background: var(--gradient-accent);
          border-color: rgba(255, 255, 255, 0.28);
          color: #ffffff;
          box-shadow: 0 8px 20px -6px var(--accent-glow);
        }
        .bfq-panel {
          display: grid;
          grid-template-rows: 0fr;
          opacity: 0;
          transition:
            grid-template-rows 280ms cubic-bezier(0.22, 1, 0.36, 1),
            opacity 220ms ease;
        }
        .bfq-panel-open {
          grid-template-rows: 1fr;
          opacity: 1;
        }
        .bfq-panel-inner {
          overflow: hidden;
        }
        .bfq-body {
          padding: 0 22px 22px 66px;
          font-size: 14.25px;
          line-height: 1.7;
          color: var(--text-secondary);
        }
        .bfq-support {
          position: relative;
          z-index: 1;
          max-width: 820px;
          margin: 28px auto 0;
          padding: 22px 26px;
          border-radius: 22px;
          border: 1px solid color-mix(in srgb, var(--accent) 34%, var(--border-refract));
          border-top-color: var(--rim-strong);
          background:
            radial-gradient(85% 90% at 0% 50%, color-mix(in srgb, var(--accent) 12%, transparent), transparent 62%),
            var(--glass-sheen),
            var(--card-glass-elevated);
          backdrop-filter: blur(20px) saturate(155%);
          -webkit-backdrop-filter: blur(20px) saturate(155%);
          box-shadow: var(--shadow-card);
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;
          flex-wrap: wrap;
        }
        .bfq-support-copy {
          display: flex;
          align-items: center;
          gap: 14px;
          min-width: 0;
        }
        .bfq-support-icon {
          width: 42px;
          height: 42px;
          border-radius: 14px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          background: var(--accent-soft);
          border: 1px solid color-mix(in srgb, var(--accent) 36%, var(--border-refract));
          color: var(--accent);
          box-shadow: inset 0 1px 0 var(--rim);
        }
        .bfq-support-title {
          font-size: 15.5px;
          font-weight: 700;
          color: var(--text);
          line-height: 1.25;
        }
        .bfq-support-sub {
          font-size: 13px;
          color: var(--text-secondary);
          margin-top: 2px;
        }
        .bfq-support-btn {
          padding: 11px 20px;
          font-size: 13.5px;
        }
        @media (max-width: 640px) {
          .bfq-root { padding: 64px 0; }
          .bfq-btn { padding: 16px 18px; font-size: 14.5px; }
          .bfq-q-wrap { gap: 10px; }
          .bfq-body { padding: 0 18px 18px 18px; }
          .bfq-support { padding: 20px 18px; flex-direction: column; align-items: stretch; }
          .bfq-support-btn { width: 100%; }
        }
      `}</style>

      <div className="bfq-glow" aria-hidden="true" />
      <div className="bda-container">
        <header className="bfq-head bda-reveal">
          <span className="bda-overline">FAQ</span>
          <h2 id="faq-heading" className="bfq-title">
            Answers, <span className="bda-text-gradient">no fine print.</span>
          </h2>
          <p className="bfq-sub">
            Everything you need to know about reliability, offline privacy, and installing Mornix v1.1.0.
          </p>
        </header>

        <div className="bfq-list">
          {FAQS.map((item, idx) => {
            const open = openIdx === idx
            const num = String(idx + 1).padStart(2, '0')
            const panelId = `bfq-panel-${idx}`
            const btnId = `bfq-btn-${idx}`
            return (
              <div key={item.q} className={`bfq-item ${open ? 'bfq-item-open' : ''}`}>
                <button
                  id={btnId}
                  type="button"
                  className="bfq-btn"
                  aria-expanded={open}
                  aria-controls={panelId}
                  onClick={() => setOpenIdx(open ? null : idx)}
                >
                  <span className="bfq-q-wrap">
                    <span className={`bfq-num ${open ? 'bfq-num-open' : ''}`} aria-hidden="true">
                      {num}
                    </span>
                    <span>{item.q}</span>
                  </span>
                  <span className={`bfq-icon ${open ? 'bfq-icon-open' : ''}`} aria-hidden="true">
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                      <path
                        d="M7 2.2v9.6M2.2 7h9.6"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                      />
                    </svg>
                  </span>
                </button>
                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={btnId}
                  className={`bfq-panel ${open ? 'bfq-panel-open' : ''}`}
                >
                  <div className="bfq-panel-inner">
                    <div className="bfq-body">{item.a}</div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        <div className="bfq-support bda-glass-shimmer">
          <div className="bfq-support-copy">
            <span className="bfq-support-icon" aria-hidden="true">
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="4" width="20" height="16" rx="3" />
                <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
              </svg>
            </span>
            <div>
              <p className="bfq-support-title">Still have a question? Reach Arnav Khari directly</p>
              <p className="bfq-support-sub">Bug reports, mission ideas, or Android OEM setup help.</p>
            </div>
          </div>
          <a
            href={`mailto:${SUPPORT_EMAIL}`}
            className="bda-btn bda-btn-primary bfq-support-btn"
          >
            Email {SUPPORT_EMAIL}
          </a>
        </div>
      </div>
    </section>
  )
}
