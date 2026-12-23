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
          border: 1px solid var(--border-strong);
          background: var(--card-glass);
          box-shadow: var(--shadow-card);
          backdrop-filter: blur(18px);
          -webkit-backdrop-filter: blur(18px);
          overflow: hidden;
        }
        .mfb-top-bar {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 3px;
          background: var(--gradient-accent);
        }
        .mfb-head {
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
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 10px;
          margin-bottom: 18px;
        }
        .mfb-cat {
          padding: 11px 10px;
          border-radius: 14px;
          border: 1px solid var(--border);
          background: var(--bg-secondary);
          color: var(--text-secondary);
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          transition: border-color 150ms ease, background 150ms ease, color 150ms ease, transform 150ms ease;
        }
        .mfb-cat:hover {
          border-color: var(--border-strong);
          transform: translateY(-1px);
        }
        .mfb-field {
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
          border: 1px solid var(--border-strong);
          background: var(--bg-secondary);
          color: var(--text);
          padding: 12px 14px;
          font-family: inherit;
          font-size: 14px;
          outline: none;
          transition: border-color 150ms ease;
        }
        .mfb-input:focus,
        .mfb-textarea:focus {
          border-color: var(--accent);
        }
        .mfb-textarea {
          resize: vertical;
          min-height: 110px;
        }
        .mfb-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
          margin-top: 8px;
        }
        .mfb-sent {
          margin-top: 14px;
          padding: 11px 14px;
          border-radius: 14px;
          border: 1px solid color-mix(in srgb, var(--success) 38%, transparent);
          background: var(--success-soft);
          color: var(--success);
          font-size: 13px;
          font-weight: 600;
          text-align: center;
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
              className="mfb-cat"
              style={
                active
                  ? {
                      borderColor: c.color,
                      background: `${c.color}20`,
                      color: 'var(--text)',
                    }
                  : undefined
              }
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
