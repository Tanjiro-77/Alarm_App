'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import PhoneSimulator from './PhoneSimulator'

const METRICS = [
  { value: '9', label: 'Wake Missions' },
  { value: '16', label: 'Alarm Sounds' },
  { value: '10', label: 'Sleep Sounds' },
  { value: '6', label: 'App Themes' },
]

const TRUST_ITEMS = [
  'Zero Ads',
  'Zero Subscriptions',
  'Offline-First',
  'Direct Android APK',
  'PhonePe Indus Appstore',
]

const HERO_HIGHLIGHTS = [
  'Combo Chaining',
  'Heavy-Sleeper Engine',
  'Live Weather & AQI',
]

export default function Hero() {
  const [greeting, setGreeting] = useState('Mornix')

  useEffect(() => {
    const h = new Date().getHours()
    const g = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
    setGreeting(g)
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
        [data-theme="daylight"] .bhr-aurora-1 { opacity: 0.18; }
        [data-theme="daylight"] .bhr-aurora-2 { opacity: 0.15; }
        [data-theme="daylight"] .bhr-aurora-3 { opacity: 0.08; }
        @keyframes bdaOrbDrift {
          0% { transform: translate(0, 0) scale(1); }
          100% { transform: translate(42px, 28px) scale(1.09); }
        }
        .bhr-copy {
          position: relative;
        }
        .bhr-copy-aura {
          position: absolute;
          top: -42px;
          left: -54px;
          width: min(560px, 115%);
          height: 360px;
          border-radius: 9999px;
          background:
            radial-gradient(ellipse 60% 56% at 34% 42%, var(--accent-glow) 0%, transparent 72%),
            radial-gradient(ellipse 52% 48% at 68% 58%, var(--accent-2-glow) 0%, transparent 74%);
          filter: blur(52px);
          opacity: 0.42;
          pointer-events: none;
          z-index: 0;
        }
        [data-theme="daylight"] .bhr-copy-aura {
          opacity: 0.24;
        }
        .bhr-copy > *:not(.bhr-copy-aura) {
          position: relative;
          z-index: 1;
        }
        .bhr-brand-pill {
          display: inline-flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 8px;
          padding: 5px 10px 5px 6px;
          border-radius: 9999px;
          border: 1px solid color-mix(in srgb, var(--accent) 36%, var(--border-refract));
          border-top-color: var(--rim-strong);
          background: var(--glass-sheen), var(--card-glass);
          backdrop-filter: blur(20px) saturate(155%);
          -webkit-backdrop-filter: blur(20px) saturate(155%);
          box-shadow:
            inset 0 1px 0 var(--rim-strong),
            var(--glass-inner-shadow),
            0 14px 36px -14px var(--accent-glow);
          font-size: 12.5px;
          font-weight: 600;
          color: var(--text);
          max-width: 100%;
        }
        .bhr-pill-logo {
          width: 24px;
          height: 24px;
          border-radius: 7px;
          display: block;
          border: 1px solid rgba(255, 255, 255, 0.2);
          flex-shrink: 0;
        }
        .bhr-pill-greeting {
          font-weight: 700;
          letter-spacing: -0.01em;
          white-space: nowrap;
        }
        .bhr-pill-version {
          display: inline-flex;
          align-items: center;
          padding: 2px 7px;
          border-radius: 9999px;
          font-size: 10.5px;
          font-weight: 700;
          letter-spacing: 0.03em;
          color: var(--accent);
          background: var(--accent-soft);
          border: 1px solid color-mix(in srgb, var(--accent) 38%, var(--border-refract));
          box-shadow: inset 0 1px 0 var(--rim-strong), 0 0 12px -4px var(--accent-glow);
          white-space: nowrap;
        }
        [data-theme="daylight"] .bhr-pill-version {
          color: color-mix(in srgb, var(--accent) 86%, #0f172a);
        }
        .bhr-pill-sep {
          width: 1px;
          height: 13px;
          background: var(--border-strong);
          flex-shrink: 0;
        }
        .bhr-pill-author {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 2px 8px 2px 3px;
          border-radius: 9999px;
          font-size: 12px;
          font-weight: 600;
          color: var(--text-secondary);
          border: 1px solid transparent;
          transition: color 180ms ease, background 180ms ease, border-color 180ms ease;
          white-space: nowrap;
        }
        .bhr-pill-author:hover {
          color: var(--text);
          background: color-mix(in srgb, var(--accent) 12%, transparent);
          border-color: color-mix(in srgb, var(--accent) 32%, var(--border-refract));
        }
        .bhr-pill-avatar {
          width: 18px;
          height: 18px;
          border-radius: 9999px;
          object-fit: cover;
          object-position: center top;
          border: 1px solid color-mix(in srgb, var(--accent) 55%, var(--rim-strong));
          display: block;
          flex-shrink: 0;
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
          margin: 24px 0 18px;
          font-size: clamp(2.65rem, 6.2vw, 4.95rem);
          font-weight: 700;
          line-height: 1.01;
          letter-spacing: -0.045em;
          color: var(--text);
          text-wrap: balance;
        }
        .bhr-title-accent {
          display: inline-block;
          filter: drop-shadow(0 8px 26px color-mix(in srgb, var(--accent-glow) 55%, transparent));
        }
        [data-theme="daylight"] .bhr-title-accent {
          filter: none;
        }
        .bhr-sub {
          max-width: 536px;
          font-size: clamp(0.97rem, 1.55vw, 1.11rem);
          line-height: 1.68;
          color: var(--text-secondary);
          margin-bottom: 28px;
        }
        .bhr-ctas {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
          align-items: center;
        }
        .bhr-dev-link {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          padding: 10px 12px;
          border-radius: 9999px;
          font-size: 13.5px;
          font-weight: 600;
          color: var(--text-secondary);
          white-space: nowrap;
          transition: color 180ms ease, background 180ms ease, transform 180ms ease;
        }
        .bhr-dev-link:hover {
          color: var(--text);
          background: color-mix(in srgb, var(--text) 6%, transparent);
          transform: translateY(-1px);
        }
        .bhr-dev-link-dot {
          width: 22px;
          height: 22px;
          border-radius: 9999px;
          overflow: hidden;
          border: 1.5px solid color-mix(in srgb, var(--accent) 52%, var(--rim-strong));
          box-shadow: 0 0 10px -2px var(--accent-glow);
          flex-shrink: 0;
        }
        .bhr-dev-link-dot img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          object-position: center top;
          display: block;
        }
        .bhr-dev-link-arrow {
          opacity: 0.65;
          transition: transform 180ms ease, opacity 180ms ease;
        }
        .bhr-dev-link:hover .bhr-dev-link-arrow {
          opacity: 1;
          transform: translateX(3px);
        }
        .bhr-highlights {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin: -8px 0 26px;
        }
        .bhr-highlight-pill {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 5px 12px;
          border-radius: 9999px;
          font-size: 12px;
          font-weight: 600;
          color: var(--text);
          background: var(--glass-sheen), var(--card-glass-elevated);
          border: 1px solid var(--border-refract);
          border-top-color: var(--rim-strong);
          box-shadow: inset 0 1px 0 var(--rim-strong), var(--glass-inner-shadow), 0 8px 20px -14px rgba(0, 0, 0, 0.45);
        }
        [data-theme="daylight"] .bhr-highlight-pill {
          box-shadow: inset 0 1px 0 var(--rim-strong), var(--glass-inner-shadow), 0 8px 18px -14px rgba(15, 23, 42, 0.14);
        }
        .bhr-highlight-dot {
          width: 6px;
          height: 6px;
          border-radius: 9999px;
          background: var(--gradient-accent);
          box-shadow: 0 0 8px var(--accent-glow);
          flex-shrink: 0;
        }
        .bhr-metrics {
          margin-top: 34px;
          padding: 18px 20px;
          border-radius: 24px;
          border: 1px solid var(--border-refract);
          border-top-color: var(--rim-strong);
          background: var(--glass-sheen), var(--card-glass);
          backdrop-filter: blur(20px) saturate(155%);
          -webkit-backdrop-filter: blur(20px) saturate(155%);
          box-shadow: var(--shadow-card);
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 12px;
        }
        .bhr-metric {
          position: relative;
          padding: 4px 8px;
          transition: transform 200ms cubic-bezier(0.22, 1, 0.36, 1);
        }
        .bhr-metric:hover {
          transform: translateY(-2px);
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
          font-size: clamp(1.5rem, 2.55vw, 2.1rem);
          font-weight: 700;
          line-height: 1.08;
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
            padding: 104px 0 72px;
          }
          .bhr-layout {
            grid-template-columns: 1fr;
            gap: 46px;
          }
          .bhr-copy {
            text-align: center;
          }
          .bhr-copy-aura {
            left: 50%;
            transform: translateX(-50%);
          }
          .bhr-brand-pill {
            justify-content: center;
          }
          .bhr-sub {
            margin-left: auto;
            margin-right: auto;
          }
          .bhr-ctas,
          .bhr-highlights,
          .bhr-ticks {
            justify-content: center;
          }
        }
        @media (max-width: 560px) {
          .bhr-brand-pill {
            border-radius: 20px;
            padding: 6px 12px;
            gap: 6px 8px;
          }
          .bhr-pill-sep {
            display: none;
          }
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
          .bhr-dev-link {
            width: 100%;
            justify-content: center;
          }
        }
        @media (max-width: 390px) {
          .bhr-root {
            padding: 92px 0 56px;
          }
          .bhr-title {
            font-size: 2.3rem;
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
          <div className="bhr-copy-aura" aria-hidden="true" />

          <div className="bhr-brand-pill">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="bhr-pill-logo" src="/logo.png" alt="Mornix" width={24} height={24} />
            <span className="bda-status-dot" aria-hidden="true" />
            <span className="bhr-pill-greeting">{greeting}</span>
            <span className="bhr-pill-version tabular-nums">v1.0.2</span>
            <span className="bhr-pill-sep" aria-hidden="true" />
            <Link href="/about" className="bhr-pill-author">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className="bhr-pill-avatar"
                src="/developer-photo.jpg"
                alt=""
                width={18}
                height={18}
              />
              <span>by Arnav Khari</span>
            </Link>
          </div>

          <h1 id="hero-heading" className="bhr-title">
            Wake up sharp.
            <br />
            <span className="bda-text-gradient bhr-title-accent">Zero excuses.</span>
          </h1>

          <p className="bhr-sub">
            An offline-first Liquid Glass alarm clock built for heavy sleepers — with 9 wake-up
            missions &amp; combo chaining, anti-cheat lock, Wake-Up Check, OEM battery wizard, and
            keyless live weather &amp; AQI. Zero ads. Zero subscriptions.
          </p>

          <div className="bhr-highlights" aria-label="Key capabilities">
            {HERO_HIGHLIGHTS.map((item) => (
              <span key={item} className="bhr-highlight-pill">
                <span className="bhr-highlight-dot" aria-hidden="true" />
                {item}
              </span>
            ))}
          </div>

          <div className="bhr-ctas">
            <Link href="/#download" className="bda-btn bda-btn-primary">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              Download APK
            </Link>

            <Link href="/#features" className="bda-btn bda-btn-ghost">
              Explore Features
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 12h14" />
                <path d="m12 5 7 7-7 7" />
              </svg>
            </Link>

            <Link href="/#developer" className="bhr-dev-link">
              <span className="bhr-dev-link-dot" aria-hidden="true">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/developer-photo.jpg" alt="" width={22} height={22} />
              </span>
              <span>Meet Arnav Khari</span>
              <svg
                className="bhr-dev-link-arrow"
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="m9 18 6-6-6-6" />
              </svg>
            </Link>
          </div>

          <div className="bhr-metrics bda-glass-shimmer">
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
