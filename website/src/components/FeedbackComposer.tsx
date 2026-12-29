'use client'

import React, { useState } from 'react'

const SUPPORT_EMAIL = (
  process.env.NEXT_PUBLIC_SUPPORT_EMAIL || 'arnavkhari.77@gmail.com'
).trim()

const CATEGORIES = [
  { key: 'Bug Report', label: 'Bug Report', color: '#F06A7E' },
  { key: 'UI / UX Polish', label: 'UI / UX', color: '#8B7EF8' },
  { key: 'Feature Idea', label: 'Feature Idea', color: '#F0B262' },
  { key: 'Performance', label: 'Speed', color: '#4CC39B' },
]

export default function FeedbackComposer() {
  const [category, setCategory] = useState('Feature Idea')
  const [device, setDevice] = useState('Android Device')
  const [details, setDetails] = useState('')
  const [opened, setOpened] = useState(false)

  const mailtoHref = (() => {
    const subject = encodeURIComponent(`Mornix Feedback: [${category}]`)
    const body = encodeURIComponent(
      `Hi Arnav,\n\nCategory: ${category}\nDevice: ${device}\n\nDetails:\n${details || '[Write your message here]'}\n\nThanks!`
    )
    return `mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`
  })()

  return (
    <div className="mfb-card">
      <style>{`
        .mfb-card {
          position: relative;
          padding: 36px;
          border-radius: 28px;
          border: 1px solid var(--border-refract);
          border-top-color: var(--rim-strong);
          background: var(--glass-sheen), var(--card-glass-elevated);
          box-shadow:
            var(--shadow-card),
            0 0 60px -38px var(--accent-glow);
          backdrop-filter: blur(22px) saturate(160%);
          -webkit-backdrop-filter: blur(22px) saturate(160%);
          overflow: hidden;
        }
        .mfb-card::before {
          content: "";
          position: absolute;
          inset: 0;
          border-radius: inherit;
          padding: 1px;
          background: linear-gradient(
            145deg,
            var(--rim-strong) 0%,
            color-mix(in srgb, var(--accent) 48%, transparent) 24%,
            transparent 50%,
            color-mix(in srgb, var(--accent-2) 38%, transparent) 100%
          );
          -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
          -webkit-mask-composite: xor;
          mask-composite: exclude;
          opacity: 0.42;
          pointer-events: none;
        }
        .mfb-top-bar {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 3px;
          background: var(--gradient-accent-wide);
        }
        .mfb-head {
          position: relative;
          z-index: 1;
          text-align: center;
          max-width: 540px;
          margin: 0 auto 26px;
        }
        .mfb-head h2 {
          font-size: clamp(1.6rem, 3.2vw, 2.25rem);
          font-weight: 700;
          letter-spacing: -0.025em;
          color: var(--text);
          margin-top: 8px;
        }
        .mfb-head p {
          font-size: 14.5px;
          color: var(--text-secondary);
          margin-top: 8px;
        }
        .mfb-cats {
          position: relative;
          z-index: 1;
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 10px;
          margin-bottom: 18px;
        }
        .mfb-cat {
          padding: 11px 10px;
          border-radius: 14px;
          border: 1px solid var(--border-refract);
          border-top-color: var(--rim);
          background: var(--glass-sheen), var(--surface-sunken);
          box-shadow: inset 0 1px 0 var(--rim), var(--glass-inner-shadow);
          color: var(--text-secondary);
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          transition:
            border-color 160ms ease,
            background 160ms ease,
            color 160ms ease,
            box-shadow 160ms ease,
            transform 160ms ease;
        }
        .mfb-cat:hover {
          border-color: color-mix(in srgb, var(--accent) 44%, var(--border-refract));
          color: var(--text);
          transform: translateY(-1px);
        }
        .mfb-cat.active {
          border-color: color-mix(in srgb, var(--cat-color) 72%, var(--rim-strong));
          border-top-color: var(--rim-strong);
          background: var(--glass-sheen), color-mix(in srgb, var(--cat-color) 16%, transparent);
          box-shadow:
            inset 0 1px 0 var(--rim-strong),
            var(--glass-inner-shadow),
            0 10px 22px -12px color-mix(in srgb, var(--cat-color) 58%, transparent);
          color: var(--text);
        }
        .mfb-field {
          position: relative;
          z-index: 1;
          margin-bottom: 14px;
        }
        .mfb-label {
          display: block;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: var(--text-muted);
          margin-bottom: 6px;
        }
        .mfb-input,
        .mfb-textarea {
          width: 100%;
          border-radius: 14px;
          border: 1px solid var(--border-refract);
          background: var(--surface-sunken);
          box-shadow:
            inset 0 1px 2px rgba(0, 0, 0, 0.14),
            inset 0 -1px 0 color-mix(in srgb, var(--rim) 40%, transparent);
          color: var(--text);
          padding: 12px 14px;
          font-family: inherit;
          font-size: 14px;
          outline: none;
          transition: border-color 160ms ease, box-shadow 160ms ease, background 160ms ease;
        }
        [data-theme="daylight"] .mfb-input,
        [data-theme="daylight"] .mfb-textarea {
          background: rgba(255, 255, 255, 0.72);
          box-shadow:
            inset 0 1px 2px rgba(15, 23, 42, 0.06),
            inset 0 -1px 0 rgba(255, 255, 255, 0.9);
        }
        .mfb-input:focus,
        .mfb-textarea:focus {
          border-color: var(--accent);
          box-shadow:
            inset 0 1px 2px rgba(0, 0, 0, 0.12),
            0 0 0 3px var(--accent-soft);
        }
        .mfb-textarea {
          resize: vertical;
          min-height: 110px;
        }
        .mfb-actions {
          position: relative;
          z-index: 1;
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
          margin-top: 8px;
        }
        .mfb-sent {
          position: relative;
          z-index: 1;
          margin-top: 14px;
          padding: 11px 14px;
          border-radius: 14px;
          border: 1px solid color-mix(in srgb, var(--success) 42%, var(--border-refract));
          background: var(--glass-sheen), var(--success-soft);
          box-shadow: inset 0 1px 0 var(--rim-strong), var(--glass-inner-shadow);
          color: var(--success);
          font-size: 13px;
          font-weight: 600;
          text-align: center;
        }
        @supports not (backdrop-filter: blur(1px)) {
          .mfb-card {
            background: var(--card);
          }
        }
        @media (max-width: 640px) {
          .mfb-card { padding: 24px 18px; }
          .mfb-cats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
          .mfb-actions .bda-btn { width: 100%; }
        }
      `}</style>

      <div className="mfb-top-bar" aria-hidden="true" />
      <div className="mfb-head">
        <span className="bda-chip">
          <span className="bda-status-dot" aria-hidden="true" />
          Feedback Hub
        </span>
        <h2>Shape the next Mornix release</h2>
        <p>Spotted a bug or have an idea? Send it straight to {SUPPORT_EMAIL}.</p>
      </div>

      <div className="mfb-cats" role="group" aria-label="Feedback category">
        {CATEGORIES.map((c) => {
          const active = category === c.key
          return (
            <button
              key={c.key}
              type="button"
              onClick={() => {
                setCategory(c.key)
                setOpened(false)
              }}
              aria-pressed={active}
              className={`mfb-cat ${active ? 'active' : ''}`}
              style={{ ['--cat-color' as string]: c.color }}
            >
              {c.label}
            </button>
          )
        })}
      </div>

      <div className="mfb-field">
        <label htmlFor="mornix-device" className="mfb-label">
          Device Model &amp; Android Version
        </label>
        <input
          id="mornix-device"
          type="text"
          value={device}
          onChange={(e) => setDevice(e.target.value)}
          placeholder="e.g. Samsung Galaxy S24 (Android 15)"
          className="mfb-input"
        />
      </div>

      <div className="mfb-field">
        <label htmlFor="mornix-details" className="mfb-label">
          Details
        </label>
        <textarea
          id="mornix-details"
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          placeholder="Describe your idea, UI suggestion, or steps to reproduce a bug..."
          className="mfb-textarea"
        />
      </div>

      <div className="mfb-actions">
        <a
          href={mailtoHref}
          onClick={() => setOpened(true)}
          className="bda-btn bda-btn-primary"
          style={{ flex: 1, justifyContent: 'center' }}
        >
          Send Feedback via Email
        </a>
      </div>

      {opened && (
        <div className="mfb-sent" role="status">
          Your email app has been opened with your {category.toLowerCase()} pre-filled. Thank you!
        </div>
      )}
    </div>
  )
}
