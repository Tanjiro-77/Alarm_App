'use client'

import React, { useState } from 'react'

type Category = 'All' | 'Alarms' | 'Privacy' | 'Build'

interface ChangelogItem {
  id: string
  category: Exclude<Category, 'All'>
  badge: string
  title: string
  desc: string
  accent: string
}

const ITEMS: ChangelogItem[] = [
  {
    id: 'liquid-glass-v11',
    category: 'Alarms',
    badge: 'NEW · v1.1.0',
    title: 'Full Liquid Glass UI & Tactile Controls',
    desc: 'Redesigned floating capsule dock with long-press Timer menu, droplet-morph animations, optical glint buttons, instant 1-tap Liquid Glass switches, and dynamic sunrise/sunset auto-theme.',
    accent: '#5B9DFF',
  },
  {
    id: 'smart-wake-pack',
    category: 'Alarms',
    badge: 'NEW · v1.1.0',
    title: 'Smart Snooze, Multi-Stage Audio & Mood Stats',
    desc: 'Shrinking snooze intervals (10→5→3m), soft-to-loud multi-stage escalation, 24-hour alarm timeline, natural-text quick alarms, exam countdowns, and morning mood check-ins.',
    accent: '#4CC39B',
  },
  {
    id: 'weather-upgrade',
    category: 'Alarms',
    badge: 'WEATHER UX',
    title: 'Interactive Weather, °C/°F & Curved Sun Arc',
    desc: 'Live keyless Open-Meteo weather with saved °C/°F toggle, curved sunrise/sunset arc, interactive hourly temperature sparkline, expandable 7-day forecast, and US/EU AQI.',
    accent: '#38BDF8',
  },
  {
    id: 'native-android-engine',
    category: 'Build',
    badge: 'ANDROID',
    title: 'Continuous Alarm Engine & Store-Ready Builds',
    desc: 'Native Android STREAM_ALARM looping service, volume-button actions, lock-screen wake override, Wake-Up Check receiver, Quick Settings tile, and signed Play Store + PhonePe Indus APK builds.',
    accent: '#F06A7E',
  },
  {
    id: 'morning-ecosystem',
    category: 'Alarms',
    badge: 'DAILY FLOW',
    title: 'Morning Briefing, Routine & Sound Mixer',
    desc: 'Spoken morning briefing (weather, outfit tip & streak), chained countdown morning routine, 4-track ambient sound mixer, and holiday auto-skip calendar.',
    accent: '#F0B262',
  },
  {
    id: 'widgets-exp',
    category: 'Privacy',
    badge: 'EXPERIMENTAL',
    title: '5 Customizable Home Screen Widgets (Beta)',
    desc: 'Live in-app widget studio with 5 Liquid Glass Android home screen widgets (Clock, Quick Dock, Weather, Quick Actions with 20m Nap, Streak) — offline-first and zero RECORD_AUDIO.',
    accent: '#9A82FF',
  },
]

const CATEGORIES: Category[] = ['All', 'Alarms', 'Privacy', 'Build']

function getCategoryCount(cat: Category): number {
  if (cat === 'All') return ITEMS.length
  return ITEMS.filter((item) => item.category === cat).length
}

export default function WhatsNew() {
  const [active, setActive] = useState<Category>('All')
  const visible = active === 'All' ? ITEMS : ITEMS.filter((item) => item.category === active)

  return (
    <section id="whats-new" className="bwn-root" aria-labelledby="whats-new-heading">
      <style>{`
        .bwn-root {
          position: relative;
          padding: 92px 0;
          overflow: clip;
        }
        .bwn-glow {
          position: absolute;
          top: 46%;
          left: 50%;
          transform: translate(-50%, -50%);
          width: 720px;
          height: 380px;
          border-radius: 9999px;
          background: radial-gradient(circle, var(--accent) 0%, var(--accent-2) 55%, transparent 100%);
          opacity: 0.13;
          filter: blur(130px);
          pointer-events: none;
        }
        [data-theme="daylight"] .bwn-glow {
          opacity: 0.08;
        }
        .bwn-head {
          position: relative;
          z-index: 1;
          text-align: center;
          max-width: 700px;
          margin: 0 auto 30px;
        }
        .bwn-title {
          margin: 14px 0 12px;
          font-size: clamp(1.95rem, 4.2vw, 3.05rem);
          font-weight: 700;
          letter-spacing: -0.034em;
          line-height: 1.07;
        }
        .bwn-sub {
          font-size: 15.5px;
          color: var(--text-secondary);
          max-width: 600px;
          margin: 0 auto;
        }
        .bwn-meta {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          margin-top: 18px;
          padding: 6px 14px;
          border-radius: 9999px;
          font-size: 12px;
          font-weight: 600;
          letter-spacing: 0.01em;
          color: var(--text-secondary);
          background: var(--glass-sheen), var(--surface-sunken);
          border: 1px solid var(--border-refract);
          box-shadow: inset 0 1px 0 var(--rim);
        }
        .bwn-meta-dot {
          width: 6px;
          height: 6px;
          border-radius: 9999px;
          background: var(--success);
          box-shadow: 0 0 10px color-mix(in srgb, var(--success) 75%, transparent);
          flex-shrink: 0;
        }
        .bwn-meta strong {
          color: var(--text);
          font-weight: 700;
        }
        .bwn-filters-wrap {
          position: relative;
          z-index: 1;
          display: flex;
          justify-content: center;
          margin-bottom: 34px;
        }
        .bwn-filters {
          display: inline-flex;
          flex-wrap: wrap;
          justify-content: center;
          gap: 6px;
          padding: 6px;
          border-radius: 9999px;
          border: 1px solid var(--border-refract);
          border-top-color: var(--rim);
          background: var(--glass-sheen), var(--surface-sunken);
          box-shadow: inset 0 1px 0 var(--rim), var(--glass-inner-shadow), 0 14px 36px -24px rgba(2, 5, 14, 0.72);
          backdrop-filter: blur(16px) saturate(145%);
          -webkit-backdrop-filter: blur(16px) saturate(145%);
        }
        .bwn-pill {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          padding: 8px 16px;
          border-radius: 9999px;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          border: 1px solid transparent;
          background: transparent;
          color: var(--text-secondary);
          transition:
            color 200ms ease,
            background 220ms ease,
            border-color 200ms ease,
            box-shadow 260ms ease,
            transform 180ms cubic-bezier(0.22, 1, 0.36, 1);
        }
        .bwn-pill:hover {
          color: var(--text);
          background: color-mix(in srgb, var(--text) 6%, transparent);
        }
        .bwn-pill:active {
          transform: scale(0.97);
        }
        .bwn-pill-count {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-width: 20px;
          height: 19px;
          padding: 0 6px;
          border-radius: 9999px;
          font-size: 11px;
          font-weight: 700;
          font-variant-numeric: tabular-nums;
          background: color-mix(in srgb, var(--text) 8%, transparent);
          color: var(--text-muted);
          transition: background 200ms ease, color 200ms ease;
        }
        .bwn-pill-active {
          color: #ffffff;
          background: var(--gradient-accent);
          border-color: rgba(255, 255, 255, 0.24);
          box-shadow:
            inset 0 1px 0 rgba(255, 255, 255, 0.34),
            0 10px 26px -8px var(--accent-glow),
            0 0 18px -6px var(--accent-2-glow);
        }
        .bwn-pill-active:hover {
          color: #ffffff;
          background: var(--gradient-accent);
        }
        .bwn-pill-active .bwn-pill-count {
          background: rgba(255, 255, 255, 0.22);
          color: #ffffff;
        }
        .bwn-grid {
          position: relative;
          z-index: 1;
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 18px;
        }
        .bwn-card {
          position: relative;
          padding: 26px 24px 24px;
          border-radius: 24px;
          border: 1px solid var(--border-refract);
          border-top-color: var(--rim-strong);
          background:
            radial-gradient(90% 65% at 100% 0%, color-mix(in srgb, var(--item-accent) 12%, transparent), transparent 62%),
            var(--glass-sheen),
            var(--card-glass-elevated);
          backdrop-filter: blur(20px) saturate(155%);
          -webkit-backdrop-filter: blur(20px) saturate(155%);
          box-shadow:
            inset 0 1px 0 var(--rim-strong),
            inset 1px 0 0 rgba(255, 255, 255, 0.06),
            var(--glass-inner-shadow),
            0 24px 56px -26px rgba(2, 5, 14, 0.72);
          display: flex;
          flex-direction: column;
          gap: 12px;
          animation: bwnCardIn 320ms cubic-bezier(0.22, 1, 0.36, 1) both;
          transition:
            transform 240ms cubic-bezier(0.22, 1, 0.36, 1),
            border-color 220ms ease,
            box-shadow 260ms ease;
        }
        .bwn-specular-rim {
          position: absolute;
          top: 0;
          left: 16%;
          right: 16%;
          height: 1px;
          background: linear-gradient(
            90deg,
            transparent 0%,
            color-mix(in srgb, var(--item-accent) 70%, rgba(255, 255, 255, 0.75)) 50%,
            transparent 100%
          );
          opacity: 0.78;
          pointer-events: none;
          transition: left 280ms ease, right 280ms ease, opacity 240ms ease;
        }
        .bwn-card:hover {
          transform: translateY(-4px);
          border-color: color-mix(in srgb, var(--item-accent) 44%, var(--rim-strong));
          box-shadow:
            inset 0 1px 0 var(--rim-strong),
            var(--glass-inner-shadow),
            0 28px 64px -26px color-mix(in srgb, var(--item-accent) 34%, transparent);
        }
        .bwn-card:hover .bwn-specular-rim {
          left: 6%;
          right: 6%;
          opacity: 1;
        }
        .bwn-card-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
        }
        .bwn-badge {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 4px 10px;
          border-radius: 9999px;
          font-size: 10.5px;
          font-weight: 700;
          letter-spacing: 0.06em;
          color: color-mix(in srgb, var(--item-accent) 82%, var(--text));
          background: color-mix(in srgb, var(--item-accent) 14%, transparent);
          border: 1px solid color-mix(in srgb, var(--item-accent) 36%, transparent);
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.14);
        }
        [data-theme="daylight"] .bwn-badge {
          color: color-mix(in srgb, var(--item-accent) 62%, #0f172a);
          background: color-mix(in srgb, var(--item-accent) 13%, #ffffff);
          border-color: color-mix(in srgb, var(--item-accent) 34%, transparent);
        }
        .bwn-badge-dot {
          width: 5px;
          height: 5px;
          border-radius: 9999px;
          background: var(--item-accent);
          flex-shrink: 0;
        }
        .bwn-cat-tag {
          font-size: 11px;
          font-weight: 600;
          letter-spacing: 0.04em;
          text-transform: uppercase;
          color: var(--text-muted);
        }
        .bwn-card-title {
          font-size: 17.5px;
          font-weight: 700;
          letter-spacing: -0.018em;
          color: var(--text);
          line-height: 1.24;
        }
        .bwn-card-desc {
          font-size: 13.75px;
          line-height: 1.62;
          color: var(--text-secondary);
        }
        @keyframes bwnCardIn {
          from {
            opacity: 0;
            transform: translateY(8px) scale(0.985);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
        @media (max-width: 960px) {
          .bwn-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        }
        @media (max-width: 640px) {
          .bwn-root { padding: 68px 0; }
          .bwn-grid { grid-template-columns: 1fr; }
          .bwn-filters { border-radius: 22px; }
          .bwn-pill { padding: 7px 13px; font-size: 12.5px; }
        }
      `}</style>

      <div className="bwn-glow" aria-hidden="true" />
      <div className="bda-container">
        <header className="bwn-head bda-reveal">
          <span className="bda-overline">Release Highlights · v1.1.0</span>
          <h2 id="whats-new-heading" className="bwn-title">
            What&apos;s New in <span className="bda-text-gradient">Mornix v1.1.0</span>
          </h2>
          <p className="bwn-sub">
            Sharper reliability, transparent privacy, faster onboarding replay, and automated GitHub Android APK builds.
          </p>
          <div className="bwn-meta">
            <span className="bwn-meta-dot" aria-hidden="true" />
            <span>
              <strong>Release v1.1.0</strong> · Maintained by Arnav Khari
            </span>
          </div>
        </header>

        <div className="bwn-filters-wrap">
          <div className="bwn-filters" role="tablist" aria-label="Filter release notes">
            {CATEGORIES.map((cat) => {
              const isActive = active === cat
              const count = getCategoryCount(cat)
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActive(cat)}
                  className={`bwn-pill ${isActive ? 'bwn-pill-active' : ''}`}
                >
                  <span>{cat}</span>
                  <span className="bwn-pill-count" aria-hidden="true">
                    {count}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        <div className="bwn-grid" role="tabpanel" aria-label={`${active} release highlights`}>
          {visible.map((item) => (
            <article
              key={item.id}
              className="bda-spotlight bda-glass-shimmer bwn-card"
              style={{ ['--item-accent' as string]: item.accent }}
            >
              <span className="bwn-specular-rim" aria-hidden="true" />
              <div className="bwn-card-top">
                <span className="bwn-badge">
                  <span className="bwn-badge-dot" aria-hidden="true" />
                  {item.badge}
                </span>
                <span className="bwn-cat-tag">{item.category}</span>
              </div>
              <h3 className="bwn-card-title">{item.title}</h3>
              <p className="bwn-card-desc">{item.desc}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
