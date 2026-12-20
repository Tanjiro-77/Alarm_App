import React from 'react'
import Link from 'next/link'

const TRUST_ITEMS = [
  { label: 'Offline-First', icon: 'clock' },
  { label: 'No Ads or Tracking', icon: 'shield' },
  { label: 'On-Device Privacy', icon: 'lock' },
] as const

export default function Hero() {
  return (
    <section className="bhr-root" aria-labelledby="hero-heading">
      <style>{`
        .bhr-root {
          position: relative;
          min-height: 100vh;
          display: flex;
          align-items: center;
          background: #06080f;
          color: #e2e8f0;
          padding: 124px 20px 96px;
          overflow: clip;
          font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        }
        .bhr-glow-1, .bhr-glow-2, .bhr-glow-3 {
          position: absolute;
          border-radius: 9999px;
          pointer-events: none;
          filter: blur(135px);
          z-index: 0;
        }
        .bhr-glow-1 {
          top: -160px;
          left: 50%;
          transform: translateX(-50%);
          width: 780px;
          height: 420px;
          background: rgba(99, 102, 241, 0.18);
        }
        .bhr-glow-2 {
          top: 28%;
          right: -160px;
          width: 400px;
          height: 400px;
          background: rgba(255, 59, 92, 0.15);
        }
        .bhr-glow-3 {
          bottom: -120px;
          left: -140px;
          width: 360px;
          height: 360px;
          background: rgba(34, 211, 238, 0.1);
        }
        .bhr-container {
          position: relative;
          z-index: 1;
          max-width: 1120px;
          width: 100%;
          margin: 0 auto;
        }
        .bhr-intro {
          max-width: 760px;
          margin: 0 auto;
          text-align: center;
        }
        .bhr-pill {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 6px 15px;
          border-radius: 9999px;
          border: 1px solid rgba(255, 59, 92, 0.35);
          background: rgba(255, 59, 92, 0.12);
          color: #fda4af;
          font-size: 12.5px;
          font-weight: 600;
          letter-spacing: 0.02em;
          margin-bottom: 24px;
        }
        .bhr-pill-dot {
          width: 7px;
          height: 7px;
          border-radius: 9999px;
          background: #ff3b5c;
          box-shadow: 0 0 10px #ff3b5c;
        }
        .bhr-title {
          font-size: clamp(2.5rem, 6vw, 4.35rem);
          font-weight: 800;
          letter-spacing: -0.035em;
          line-height: 1.08;
          color: #ffffff;
          margin: 0 0 20px;
        }
        .bhr-title-grad {
          background: linear-gradient(90deg, #ff4d79, #818cf8, #22d3ee);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }
        .bhr-sub {
          max-width: 600px;
          margin: 0 auto 34px;
          font-size: clamp(1rem, 2vw, 1.18rem);
          line-height: 1.65;
          color: #94a3b8;
        }
        .bhr-ctas {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: center;
          gap: 14px;
        }
        .bhr-btn-primary {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          padding: 14px 26px;
          border-radius: 14px;
          background: linear-gradient(90deg, #ff3b5c, #f43f5e);
          color: #ffffff;
          font-size: 15px;
          font-weight: 700;
          text-decoration: none;
          box-shadow: 0 12px 32px -10px rgba(255, 59, 92, 0.55);
          transition: opacity 150ms ease, transform 150ms ease;
        }
        .bhr-btn-primary:hover {
          opacity: 0.92;
          transform: translateY(-1px);
        }
        .bhr-btn-secondary {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          padding: 14px 24px;
          border-radius: 14px;
          border: 1px solid rgba(255, 255, 255, 0.14);
          background: rgba(255, 255, 255, 0.04);
          color: #e2e8f0;
          font-size: 15px;
          font-weight: 600;
          text-decoration: none;
          transition: background 150ms ease, border-color 150ms ease, color 150ms ease;
        }
        .bhr-btn-secondary:hover {
          background: rgba(255, 255, 255, 0.1);
          border-color: rgba(255, 255, 255, 0.24);
          color: #ffffff;
        }
        .bhr-btn-primary:focus-visible,
        .bhr-btn-secondary:focus-visible {
          outline: 2px solid #22d3ee;
          outline-offset: 2px;
        }
        .bhr-trust {
          margin-top: 38px;
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: center;
          gap: 24px;
          font-size: 13.5px;
          font-weight: 500;
          color: #94a3b8;
        }
        .bhr-trust-item {
          display: inline-flex;
          align-items: center;
          gap: 8px;
        }
        .bhr-mockup-section {
          margin-top: 64px;
          display: flex;
          justify-content: center;
        }
        .bhr-mockup-wrap {
          position: relative;
          width: 100%;
          max-width: 320px;
        }
        .bhr-phone {
          position: relative;
          aspect-ratio: 9 / 18.5;
          width: 100%;
          border-radius: 44px;
          border: 2px solid rgba(255, 255, 255, 0.14);
          background: linear-gradient(180deg, #101522 0%, #090b12 100%);
          padding: 12px;
          box-shadow:
            0 32px 80px -20px rgba(0, 0, 0, 0.85),
            0 0 0 6px rgba(255, 255, 255, 0.03);
        }
        .bhr-screen {
          height: 100%;
          width: 100%;
          border-radius: 34px;
          border: 1px solid rgba(255, 255, 255, 0.07);
          background: radial-gradient(circle at 50% 24%, rgba(255, 59, 92, 0.14), transparent 58%), #070910;
          padding: 14px 20px 22px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          box-sizing: border-box;
        }
        .bhr-notch {
          width: 86px;
          height: 22px;
          border-radius: 9999px;
          background: #020306;
          margin: 0 auto 16px;
          border: 1px solid rgba(255, 255, 255, 0.06);
        }
        .bhr-time-block {
          text-align: center;
        }
        .bhr-time {
          font-size: 54px;
          font-weight: 700;
          letter-spacing: -0.04em;
          line-height: 1;
          color: #ffffff;
          font-variant-numeric: tabular-nums;
          margin: 0;
        }
        .bhr-ampm {
          font-size: 13px;
          font-weight: 600;
          letter-spacing: 0.12em;
          color: #94a3b8;
          margin: 6px 0 0;
        }
        .bhr-alarm-center {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 12px;
          text-align: center;
        }
        .bhr-alarm-ring {
          width: 72px;
          height: 72px;
          border-radius: 9999px;
          background: rgba(255, 59, 92, 0.14);
          border: 1px solid rgba(255, 59, 92, 0.35);
          color: #ff4d79;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 0 32px rgba(255, 59, 92, 0.22);
        }
        .bhr-alarm-label {
          font-size: 17px;
          font-weight: 700;
          color: #ffffff;
          margin: 0;
        }
        .bhr-alarm-sub {
          font-size: 12.5px;
          color: #94a3b8;
          margin: 2px 0 0;
        }
        .bhr-challenge-tag {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 4px 11px;
          border-radius: 9999px;
          border: 1px solid rgba(129, 140, 248, 0.32);
          background: rgba(99, 102, 241, 0.14);
          color: #c7d2fe;
          font-size: 11px;
          font-weight: 600;
        }
        .bhr-mock-actions {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .bhr-mock-stop {
          width: 100%;
          padding: 13px 16px;
          border-radius: 9999px;
          background: linear-gradient(90deg, #ff3b5c, #f43f5e);
          color: #ffffff;
          font-size: 13.5px;
          font-weight: 700;
          text-align: center;
        }
        .bhr-mock-snooze {
          width: 100%;
          padding: 11px 16px;
          border-radius: 9999px;
          border: 1px solid rgba(255, 255, 255, 0.12);
          background: rgba(255, 255, 255, 0.05);
          color: #cbd5e1;
          font-size: 13px;
          font-weight: 600;
          text-align: center;
        }
        .bhr-float-top, .bhr-float-bottom {
          position: absolute;
          padding: 8px 14px;
          border-radius: 9999px;
          font-size: 12px;
          font-weight: 600;
          backdrop-filter: blur(14px);
          box-shadow: 0 12px 28px rgba(0, 0, 0, 0.45);
          white-space: nowrap;
        }
        .bhr-float-top {
          top: 26px;
          right: -46px;
          border: 1px solid rgba(255, 59, 92, 0.38);
          background: rgba(25, 14, 22, 0.88);
          color: #fda4af;
        }
        .bhr-float-bottom {
          bottom: 44px;
          left: -46px;
          border: 1px solid rgba(34, 211, 238, 0.35);
          background: rgba(10, 22, 30, 0.88);
          color: #a5f3fc;
        }
        @media (max-width: 540px) {
          .bhr-root {
            padding: 104px 18px 72px;
          }
          .bhr-btn-primary,
          .bhr-btn-secondary {
            width: 100%;
          }
          .bhr-float-top {
            right: -6px;
            top: -14px;
          }
          .bhr-float-bottom {
            left: -6px;
            bottom: -14px;
          }
        }
      `}</style>

      <div className="bhr-glow-1" aria-hidden="true" />
      <div className="bhr-glow-2" aria-hidden="true" />
      <div className="bhr-glow-3" aria-hidden="true" />

      <div className="bhr-container">
        <div className="bhr-intro">
          {/* Badge */}
          <span className="bhr-pill">
            <span className="bhr-pill-dot" aria-hidden="true" />
            Smart alarms · Wake-up challenges · Focus timer
          </span>

          {/* Main Headline */}
          <h1 id="hero-heading" className="bhr-title">
            Wake Up Refreshed,
            <br />
            <span className="bhr-title-grad">Every Single Morning</span>
          </h1>

          {/* Subheadline */}
          <p className="bhr-sub">
            Smart alarms with wake-up challenges, smart wake windows, focus timers, and personalized
            sleep routines. Your privacy-first sleep &amp; productivity companion.
          </p>

          {/* CTA Buttons */}
          <div className="bhr-ctas">
            <Link href="/#download" className="bhr-btn-primary">
              <svg
                width="19"
                height="19"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              Get ByDrop Alarm
            </Link>

            <Link href="/#features" className="bhr-btn-secondary">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="3" y="3" width="7" height="7" rx="1.5" />
                <rect x="14" y="3" width="7" height="7" rx="1.5" />
                <rect x="3" y="14" width="7" height="7" rx="1.5" />
                <rect x="14" y="14" width="7" height="7" rx="1.5" />
              </svg>
              Explore Features
            </Link>
          </div>

          {/* Trust indicators */}
          <div className="bhr-trust">
            {TRUST_ITEMS.map((item) => (
              <span key={item.label} className="bhr-trust-item">
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#67e8f9"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  {item.icon === 'clock' && (
                    <>
                      <circle cx="12" cy="12" r="10" />
                      <path d="M12 6v6l4 2" />
                    </>
                  )}
                  {item.icon === 'shield' && (
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                  )}
                  {item.icon === 'lock' && (
                    <>
                      <rect x="5" y="11" width="14" height="10" rx="2" />
                      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                    </>
                  )}
                </svg>
                {item.label}
              </span>
            ))}
          </div>
        </div>

        {/* Decorative Phone Mockup */}
        <div className="bhr-mockup-section" aria-hidden="true">
          <div className="bhr-mockup-wrap">
            <div className="bhr-phone">
              <div className="bhr-screen">
                <div>
                  <div className="bhr-notch" />
                  <div className="bhr-time-block">
                    <p className="bhr-time">07:30</p>
                    <p className="bhr-ampm">AM · MON–FRI</p>
                  </div>
                </div>

                <div className="bhr-alarm-center">
                  <div className="bhr-alarm-ring">
                    <svg
                      width="32"
                      height="32"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <circle cx="12" cy="13" r="8" />
                      <path d="M12 9v4l2.5 2.5" />
                      <path d="M5 3 2 6" />
                      <path d="m22 6-3-3" />
                    </svg>
                  </div>
                  <div>
                    <p className="bhr-alarm-label">Morning Alarm</p>
                    <p className="bhr-alarm-sub">Rings in 7h 30m</p>
                  </div>
                  <span className="bhr-challenge-tag">Math Challenge · Medium</span>
                </div>

                <div className="bhr-mock-actions">
                  <div className="bhr-mock-stop">Slide to Wake Up</div>
                  <div className="bhr-mock-snooze">Snooze 10 min</div>
                </div>
              </div>
            </div>

            <div className="bhr-float-top">6 Wake-Up Challenges</div>
            <div className="bhr-float-bottom">100% Offline-First</div>
          </div>
        </div>
      </div>
    </section>
  )
}