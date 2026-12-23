'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import PhoneSimulator from './PhoneSimulator'

const METRICS = [
  { value: '6', label: 'Wake Missions' },
  { value: '16', label: 'Alarm Sounds' },
  { value: '10', label: 'Sleep Sounds' },
  { value: '6', label: 'App Themes' },
]

const TRUST_ITEMS = [
  'PhonePe Indus Appstore',
  'Google Play Soon',
  'Zero Ads',
  '100% Offline-First',
]

export default function Hero() {
  const [greeting, setGreeting] = useState('Mornix · Celestial Indigo Edition')

  useEffect(() => {
    const h = new Date().getHours()
    const g = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
    setGreeting(`${g} · v1.0.0 Live`)
  }, [])

  return (
    <section className="bhr-root" aria-labelledby="hero-heading">
      <style>{`
        .bhr-root {
          position: relative;
          min-height: 100vh;
          display: flex;
          align-items: center;
          padding: 122px 0 88px;
          overflow: clip;
        }
        .bhr-grid {
          position: absolute;
          inset: 0;
          pointer-events: none;
          opacity: 0.56;
        }
        .bhr-aurora-1,
        .bhr-aurora-2,
        .bhr-aurora-3 {
          position: absolute;
          border-radius: 9999px;
          pointer-events: none;
          filter: blur(118px);
        }
        .bhr-aurora-1 {
          width: 680px;
          height: 440px;
          top: -150px;
          left: -110px;
          background: var(--accent);
          opacity: 0.34;
          animation: bdaOrbDrift 15s ease-in-out infinite alternate;
        }
        .bhr-aurora-2 {
          width: 560px;
          height: 420px;
          bottom: -110px;
          right: -90px;
          background: var(--accent-2);
          opacity: 0.30;
          animation: bdaOrbDrift 19s ease-in-out infinite alternate-reverse;
        }
        .bhr-aurora-3 {
          width: 340px;
          height: 260px;
          top: 22%;
          right: 22%;
          background: var(--secondary);
          opacity: 0.10;
          filter: blur(110px);
        }
        @keyframes bdaOrbDrift {
          0% { transform: translate(0, 0) scale(1); }
          100% { transform: translate(42px, 28px) scale(1.09); }
        }
        .bhr-brand-pill {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          padding: 5px 15px 5px 6px;
          border-radius: 9999px;
          border: 1px solid color-mix(in srgb, var(--accent) 38%, var(--border-strong));
          background: var(--card-glass);
          backdrop-filter: blur(18px);
          -webkit-backdrop-filter: blur(18px);
          box-shadow: inset 0 1px 0 var(--rim), 0 14px 36px -14px var(--accent-glow);
          font-size: 12.5px;
          font-weight: 700;
          color: var(--text);
        }
        .bhr-brand-pill img {
          width: 24px;
          height: 24px;
          border-radius: 7px;
          display: block;
          border: 1px solid rgba(255, 255, 255, 0.2);
        }
        .bhr-layout {
          position: relative;
          z-index: 1;
          display: grid;
          grid-template-columns: minmax(0, 1.12fr) minmax(0, 0.88fr);
          align-items: center;
          gap: 54px;
        }
        .bhr-title {
          margin: 22px 0 18px;
          font-size: clamp(2.55rem, 6vw, 4.75rem);
          font-weight: 700;
          line-height: 1.03;
          letter-spacing: -0.04em;
          color: var(--text);
        }
        .bhr-sub {
          max-width: 530px;
          font-size: clamp(0.97rem, 1.55vw, 1.12rem);
          line-height: 1.68;
          color: var(--text-secondary);
          margin-bottom: 30px;
        }
        .bhr-ctas {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
          align-items: center;
        }
        .bhr-metrics {
          margin-top: 36px;
          padding: 18px 20px;
          border-radius: 24px;
          border: 1px solid var(--border-strong);
          background: var(--card-glass);
          backdrop-filter: blur(18px) saturate(140%);
          -webkit-backdrop-filter: blur(18px) saturate(140%);
          box-shadow: var(--shadow-card);
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 12px;
        }
        .bhr-metric {
          position: relative;
          padding: 4px 8px;
        }
        .bhr-metric:not(:first-child)::before {
          content: "";
          position: absolute;
          left: -6px;
          top: 8px;
          bottom: 8px;
          width: 1px;
          background: var(--border);
        }
        .bhr-metric-val {
          font-size: clamp(1.45rem, 2.5vw, 2.05rem);
          font-weight: 700;
          line-height: 1.1;
          letter-spacing: -0.03em;
        }
        .bhr-metric-lbl {
          margin-top: 4px;
          font-size: 10.5px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          color: var(--text-muted);
        }
        .bhr-ticks {
          margin-top: 24px;
          display: flex;
          flex-wrap: wrap;
          gap: 10px 20px;
          font-size: 13px;
          font-weight: 500;
          color: var(--text-secondary);
        }
        .bhr-tick {
          display: inline-flex;
          align-items: center;
          gap: 7px;
        }
        .bhr-tick-dot {
          width: 18px;
          height: 18px;
          border-radius: 9999px;
          background: var(--success-soft);
          color: var(--success);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .bhr-stage {
          position: relative;
        }
        .bhr-stage::before {
          content: "";
          position: absolute;
          inset: 14% 8%;
          border-radius: 9999px;
          background: radial-gradient(circle, var(--accent-glow) 0%, var(--accent-2-glow) 45%, transparent 72%);
          filter: blur(54px);
          opacity: 0.65;
          pointer-events: none;
        }
        @media (max-width: 980px) {
          .bhr-root {
            padding: 102px 0 72px;
          }
          .bhr-layout {
            grid-template-columns: 1fr;
            gap: 46px;
          }
          .bhr-copy {
            text-align: center;
          }
          .bhr-sub {
            margin-left: auto;
            margin-right: auto;
          }
          .bhr-ctas,
          .bhr-ticks {
            justify-content: center;
          }
        }
        @media (max-width: 560px) {
          .bhr-metrics {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            padding: 16px;
            gap: 14px 10px;
          }
          .bhr-metric:nth-child(odd)::before {
            display: none;
          }
          .bhr-ctas .bda-btn {
            width: 100%;
          }
        }
        @media (max-width: 390px) {
          .bhr-root {
            padding: 90px 0 56px;
          }
          .bhr-title {
            font-size: 2.25rem;
          }
          .bhr-ticks {
            font-size: 12px;
            gap: 8px 14px;
          }
        }
      `}</style>

      <div className="bhr-grid bda-grid-bg" aria-hidden="true" />
      <div className="bhr-aurora-1" aria-hidden="true" />
      <div className="bhr-aurora-2" aria-hidden="true" />
      <div className="bhr-aurora-3" aria-hidden="true" />

      <div className="bda-container bhr-layout">
        <div className="bhr-copy">
          <span className="bhr-brand-pill">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="Mornix" width={24} height={24} />
            <span className="bda-status-dot" aria-hidden="true" />
            {greeting}
          </span>

          <h1 id="hero-heading" className="bhr-title">
            Wake up sharp.
            <br />
            <span className="bda-text-gradient">Zero excuses.</span>
          </h1>

          <p className="bhr-sub">
            An offline-first smart alarm clock crafted in serene Celestial Indigo glass — with 6
            wake-up challenges, Pomodoro focus timers, 90-minute sleep cycles, ambient soundscapes,
            and rich wake analytics.
          </p>

          <div className="bhr-ctas">
            <Link href="/#download" className="bda-btn bda-btn-primary">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              Download Mornix
            </Link>

            <Link href="/#features" className="bda-btn bda-btn-ghost">
              Explore Features
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 12h14" />
                <path d="m12 5 7 7-7 7" />
              </svg>
            </Link>
          </div>

          <div className="bhr-metrics">
            {METRICS.map((m) => (
              <div key={m.label} className="bhr-metric">
                <div className="bhr-metric-val bda-text-gradient tabular-nums">{m.value}</div>
                <div className="bhr-metric-lbl">{m.label}</div>
              </div>
            ))}
          </div>

          <div className="bhr-ticks">
            {TRUST_ITEMS.map((label) => (
              <span key={label} className="bhr-tick">
                <span className="bhr-tick-dot" aria-hidden="true">
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </span>
                {label}
              </span>
            ))}
          </div>
        </div>

        <div className="bhr-stage">
          <PhoneSimulator />
        </div>
      </div>
    </section>
  )
}
