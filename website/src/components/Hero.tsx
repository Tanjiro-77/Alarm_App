'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import PhoneSimulator from './PhoneSimulator'

const METRICS = [
  { value: '6', label: 'Wake Challenges' },
  { value: '16', label: 'Alarm Sounds' },
  { value: '10', label: 'Sleep Sounds' },
  { value: '4', label: 'OLED Themes' },
]

export default function Hero() {
  const [greeting, setGreeting] = useState('Welcome to Mornix')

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
          padding: 126px 0 88px;
          overflow: clip;
        }
        .bhr-grid {
          position: absolute;
          inset: 0;
          pointer-events: none;
          opacity: 0.48;
        }
        .bhr-orb-1,
        .bhr-orb-2 {
          position: absolute;
          border-radius: 9999px;
          filter: blur(120px);
          pointer-events: none;
          opacity: 0.42;
        }
        .bhr-orb-1 {
          width: 620px;
          height: 400px;
          top: -130px;
          left: -90px;
          background: var(--accent);
          animation: bdaOrbDrift 14s ease-in-out infinite alternate;
        }
        .bhr-orb-2 {
          width: 520px;
          height: 400px;
          bottom: -110px;
          right: -70px;
          background: var(--accent-2);
          opacity: 0.34;
          animation: bdaOrbDrift 18s ease-in-out infinite alternate-reverse;
        }
        @keyframes bdaOrbDrift {
          0% { transform: translate(0, 0) scale(1); }
          100% { transform: translate(38px, 26px) scale(1.08); }
        }
        .bhr-brand-pill {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          padding: 5px 14px 5px 6px;
          border-radius: 9999px;
          border: 1px solid color-mix(in srgb, var(--accent-2) 40%, var(--border-strong));
          background: color-mix(in srgb, var(--card) 86%, transparent);
          backdrop-filter: blur(16px);
          -webkit-backdrop-filter: blur(16px);
          box-shadow: 0 12px 32px -12px var(--accent-glow);
          font-size: 12.5px;
          font-weight: 700;
          color: var(--text);
        }
        .bhr-brand-pill img {
          width: 24px;
          height: 24px;
          border-radius: 7px;
          display: block;
          border: 1px solid rgba(255, 255, 255, 0.16);
        }
        .bhr-layout {
          position: relative;
          z-index: 1;
          display: grid;
          grid-template-columns: minmax(0, 1.12fr) minmax(0, 0.88fr);
          align-items: center;
          gap: 56px;
        }
        .bhr-title {
          margin: 22px 0 18px;
          font-size: clamp(2.8rem, 6vw, 4.7rem);
          font-weight: 700;
          line-height: 1.03;
          letter-spacing: -0.04em;
          color: var(--text);
        }
        .bhr-sub {
          max-width: 520px;
          font-size: clamp(1rem, 1.6vw, 1.14rem);
          line-height: 1.68;
          color: var(--text-secondary);
          margin-bottom: 32px;
        }
        .bhr-ctas {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
          align-items: center;
        }
        .bhr-metrics {
          margin-top: 38px;
          padding: 20px 22px;
          border-radius: 22px;
          border: 1px solid var(--border-strong);
          background: color-mix(in srgb, var(--card) 78%, transparent);
          backdrop-filter: blur(14px);
          -webkit-backdrop-filter: blur(14px);
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08), var(--shadow-card);
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 16px;
        }
        .bhr-metric-val {
          font-size: clamp(1.5rem, 2.5vw, 2rem);
          font-weight: 700;
          line-height: 1.1;
          letter-spacing: -0.03em;
        }
        .bhr-metric-lbl {
          margin-top: 4px;
          font-size: 11px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          color: var(--text-muted);
        }
        .bhr-ticks {
          margin-top: 24px;
          display: flex;
          flex-wrap: wrap;
          gap: 10px 22px;
          font-size: 13px;
          font-weight: 500;
          color: var(--text-secondary);
        }
        .bhr-tick {
          display: inline-flex;
          align-items: center;
          gap: 7px;
        }
        @media (max-width: 960px) {
          .bhr-root {
            padding: 104px 0 72px;
          }
          .bhr-layout {
            grid-template-columns: 1fr;
            gap: 48px;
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
        @media (max-width: 520px) {
          .bhr-metrics {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
          .bhr-ctas .bda-btn {
            width: 100%;
          }
        }
      `}</style>

      <div className="bhr-grid bda-grid-bg" aria-hidden="true" />
      <div className="bhr-orb-1" aria-hidden="true" />
      <div className="bhr-orb-2" aria-hidden="true" />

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
            An offline-first alarm clock crafted in pure OLED dark — with 6 wake-up challenges,
            smart wake windows, Pomodoro focus timers, 90-minute sleep cycles, and wake analytics.
          </p>

          <div className="bhr-ctas">
            <Link href="/#download" className="bda-btn bda-btn-primary">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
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
              <div key={m.label}>
                <div className="bhr-metric-val bda-text-gradient tabular-nums">{m.value}</div>
                <div className="bhr-metric-lbl">{m.label}</div>
              </div>
            ))}
          </div>

          <div className="bhr-ticks">
            {['PhonePe Indus Appstore', 'Google Play Soon', 'No Ads', 'On-Device Privacy'].map((label) => (
              <span key={label} className="bhr-tick">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--success)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                {label}
              </span>
            ))}
          </div>
        </div>

        <div>
          <PhoneSimulator />
        </div>
      </div>
    </section>
  )
}
