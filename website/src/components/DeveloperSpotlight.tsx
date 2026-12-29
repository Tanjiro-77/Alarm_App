import React from 'react'
import Link from 'next/link'

const GITHUB_URL = (process.env.NEXT_PUBLIC_GITHUB_URL || '').trim().replace(/\/$/, '')
const SUPPORT_EMAIL = (
  process.env.NEXT_PUBLIC_SUPPORT_EMAIL || 'arnavkhari.77@gmail.com'
).trim()

const HIGHLIGHTS = [
  { label: 'v1.0.2 Live', dot: '#4CC39B' },
  { label: 'Expo & React Native', dot: '#5B8DEF' },
  { label: 'Zero Ads Forever', dot: '#8B7EF8' },
  { label: '9 Free Missions', dot: '#F0B262' },
]

function ArrowRightIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  )
}

function MailIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect width="20" height="16" x="2" y="4" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  )
}

function GitHubIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12.017C22 6.484 17.522 2 12 2z" />
    </svg>
  )
}

export default function DeveloperSpotlight() {
  return (
    <section id="developer" className="bds-root" aria-labelledby="developer-heading">
      <style>{`
        .bds-root {
          position: relative;
          padding: 88px 0;
          overflow: clip;
        }
        .bds-glow-royal,
        .bds-glow-sunrise {
          position: absolute;
          border-radius: 9999px;
          filter: blur(126px);
          pointer-events: none;
        }
        .bds-glow-royal {
          top: 46%;
          right: 14%;
          width: 480px;
          height: 320px;
          background: var(--accent);
          opacity: 0.2;
        }
        .bds-glow-sunrise {
          top: 38%;
          left: 12%;
          width: 400px;
          height: 290px;
          background: #F0B262;
          opacity: 0.14;
        }
        [data-theme="daylight"] .bds-glow-royal {
          opacity: 0.12;
        }
        [data-theme="daylight"] .bds-glow-sunrise {
          opacity: 0.09;
        }
        .bds-card {
          position: relative;
          z-index: 1;
          display: grid;
          grid-template-columns: minmax(250px, 320px) minmax(0, 1fr);
          gap: 44px;
          align-items: center;
          padding: 42px;
          border-radius: 34px;
          border: 1px solid var(--border-refract);
          border-top-color: var(--rim-strong);
          background:
            radial-gradient(72% 85% at 0% 0%, rgba(240, 178, 98, 0.11), transparent 58%),
            radial-gradient(76% 88% at 100% 0%, color-mix(in srgb, var(--accent) 16%, transparent), transparent 62%),
            radial-gradient(64% 70% at 96% 100%, color-mix(in srgb, var(--accent-2) 14%, transparent), transparent 64%),
            var(--glass-sheen),
            var(--card-glass-elevated);
          box-shadow:
            var(--shadow-card),
            0 0 68px -34px color-mix(in srgb, var(--accent) 52%, transparent);
          backdrop-filter: blur(22px) saturate(160%);
          -webkit-backdrop-filter: blur(22px) saturate(160%);
        }
        [data-theme="daylight"] .bds-card {
          background:
            radial-gradient(72% 85% at 0% 0%, rgba(240, 178, 98, 0.1), transparent 58%),
            radial-gradient(76% 88% at 100% 0%, color-mix(in srgb, var(--accent) 11%, transparent), transparent 62%),
            radial-gradient(64% 70% at 96% 100%, color-mix(in srgb, var(--accent-2) 9%, transparent), transparent 64%),
            var(--glass-sheen),
            var(--card-glass-elevated);
        }
        .bds-card:hover {
          transform: translateY(-2px);
        }
        .bds-portrait-col {
          position: relative;
          display: flex;
          justify-content: center;
        }
        .bds-portrait-aura {
          position: absolute;
          inset: -14px;
          border-radius: 38px;
          background:
            radial-gradient(58% 58% at 16% 14%, rgba(240, 178, 98, 0.34), transparent 72%),
            radial-gradient(64% 64% at 88% 82%, color-mix(in srgb, var(--accent) 44%, transparent), transparent 72%);
          filter: blur(24px);
          pointer-events: none;
          z-index: 0;
        }
        [data-theme="daylight"] .bds-portrait-aura {
          opacity: 0.55;
        }
        .bds-portrait-ring {
          position: relative;
          z-index: 1;
          width: 100%;
          max-width: 320px;
          aspect-ratio: 4 / 5;
          padding: 3px;
          border-radius: 30px;
          background: linear-gradient(
            142deg,
            rgba(240, 178, 98, 0.92) 0%,
            rgba(91, 141, 239, 0.92) 52%,
            rgba(139, 126, 248, 0.92) 100%
          );
          box-shadow:
            inset 0 1px 0 rgba(255, 255, 255, 0.55),
            0 24px 56px -22px color-mix(in srgb, var(--accent) 54%, transparent),
            -12px -8px 36px -20px rgba(240, 178, 98, 0.38);
        }
        [data-theme="daylight"] .bds-portrait-ring {
          box-shadow:
            inset 0 1px 0 rgba(255, 255, 255, 0.8),
            0 22px 48px -22px color-mix(in srgb, var(--accent) 36%, transparent),
            -10px -6px 30px -18px rgba(217, 138, 58, 0.28);
        }
        .bds-portrait-inner {
          position: relative;
          width: 100%;
          height: 100%;
          border-radius: 27px;
          overflow: hidden;
          background: #0B1020;
        }
        .bds-portrait-inner img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          object-position: center 12%;
          display: block;
          transition: transform 520ms cubic-bezier(0.22, 1, 0.36, 1);
        }
        .bds-card:hover .bds-portrait-inner img {
          transform: scale(1.03);
        }
        .bds-portrait-scrim {
          position: absolute;
          inset: 0;
          background: linear-gradient(
            180deg,
            rgba(7, 10, 20, 0.14) 0%,
            transparent 34%,
            transparent 62%,
            rgba(7, 10, 20, 0.82) 100%
          );
          pointer-events: none;
        }
        .bds-float-badge {
          position: absolute;
          left: 50%;
          bottom: 14px;
          transform: translateX(-50%);
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 8px 15px;
          border-radius: 9999px;
          border: 1px solid rgba(255, 255, 255, 0.28);
          border-top-color: rgba(255, 255, 255, 0.44);
          background: linear-gradient(
            155deg,
            rgba(255, 255, 255, 0.16) 0%,
            rgba(12, 16, 30, 0.72) 100%
          );
          backdrop-filter: blur(18px) saturate(160%);
          -webkit-backdrop-filter: blur(18px) saturate(160%);
          box-shadow:
            inset 0 1px 0 rgba(255, 255, 255, 0.32),
            0 12px 26px -10px rgba(2, 5, 14, 0.72);
          color: #F8FAFC;
          font-size: 12px;
          font-weight: 700;
          letter-spacing: 0.03em;
          white-space: nowrap;
        }
        .bds-float-dot {
          width: 7px;
          height: 7px;
          border-radius: 9999px;
          background: #4CC39B;
          box-shadow: 0 0 10px rgba(76, 195, 155, 0.8);
          flex-shrink: 0;
        }
        .bds-content {
          position: relative;
          z-index: 1;
          display: flex;
          flex-direction: column;
          align-items: flex-start;
        }
        .bds-title {
          margin: 14px 0 16px;
          font-size: clamp(2rem, 4vw, 3.05rem);
          font-weight: 700;
          letter-spacing: -0.032em;
          line-height: 1.07;
          color: var(--text);
        }
        .bds-story {
          font-size: 16px;
          line-height: 1.72;
          color: var(--text-secondary);
          max-width: 58ch;
        }
        .bds-pills {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, max-content));
          gap: 10px;
          margin: 24px 0 28px;
          width: 100%;
        }
        .bds-pill {
          display: inline-flex;
          align-items: center;
          gap: 9px;
          padding: 9px 15px;
          border-radius: 9999px;
          border: 1px solid var(--border-refract);
          border-top-color: var(--rim-strong);
          background: var(--glass-sheen), color-mix(in srgb, var(--card-glass-elevated) 82%, transparent);
          box-shadow:
            inset 0 1px 0 var(--rim-strong),
            var(--glass-inner-shadow),
            0 8px 20px -14px rgba(2, 5, 14, 0.45);
          font-size: 13px;
          font-weight: 600;
          color: var(--text);
          white-space: nowrap;
        }
        [data-theme="daylight"] .bds-pill {
          box-shadow:
            inset 0 1px 0 var(--rim-strong),
            var(--glass-inner-shadow),
            0 8px 18px -14px rgba(15, 23, 42, 0.22);
        }
        .bds-pill-dot {
          width: 7px;
          height: 7px;
          border-radius: 9999px;
          flex-shrink: 0;
        }
        .bds-actions {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 12px;
        }
        @supports not (backdrop-filter: blur(1px)) {
          .bds-card {
            background: var(--card);
          }
          .bds-float-badge {
            background: rgba(12, 16, 30, 0.92);
          }
        }
        @media (min-width: 1080px) {
          .bds-pills {
            grid-template-columns: repeat(4, minmax(0, max-content));
          }
        }
        @media (max-width: 820px) {
          .bds-root {
            padding: 68px 0;
          }
          .bds-card {
            grid-template-columns: 1fr;
            gap: 30px;
            padding: 30px 22px;
            border-radius: 28px;
          }
          .bds-portrait-ring {
            max-width: 280px;
          }
          .bds-content {
            align-items: center;
            text-align: center;
          }
          .bds-story {
            max-width: 48ch;
          }
          .bds-pills {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            max-width: 420px;
          }
          .bds-pill {
            justify-content: center;
            padding: 9px 12px;
            font-size: 12.5px;
          }
          .bds-actions {
            justify-content: center;
            width: 100%;
          }
        }
        @media (max-width: 440px) {
          .bds-actions .bda-btn {
            width: 100%;
          }
        }
      `}</style>

      <div className="bds-glow-sunrise" aria-hidden="true" />
      <div className="bds-glow-royal" aria-hidden="true" />

      <div className="bda-container">
        <div className="bda-spotlight bda-reveal bds-card">
          <div className="bds-portrait-col">
            <div className="bds-portrait-aura" aria-hidden="true" />
            <div className="bds-portrait-ring">
              <div className="bds-portrait-inner">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/developer-photo.jpg"
                  alt="Arnav Khari — Creator & Developer of Mornix"
                  width={320}
                  height={400}
                  loading="lazy"
                />
                <div className="bds-portrait-scrim" aria-hidden="true" />
                <div className="bds-float-badge">
                  <span className="bds-float-dot" aria-hidden="true" />
                  <span>Creator · v1.0.2</span>
                </div>
              </div>
            </div>
          </div>

          <div className="bds-content">
            <span className="bda-overline">Meet the Developer</span>
            <h2 id="developer-heading" className="bds-title">
              Built solo by <span className="bda-text-gradient">Arnav Khari</span>.
            </h2>
            <p className="bds-story">
              I&apos;m a student indie developer from Meerut, India building Mornix from scratch
              to prove an Android alarm clock can be fast, beautiful, offline-first, and 100% free
              with zero ads and zero subscriptions.
            </p>

            <ul className="bds-pills" aria-label="Mornix release highlights">
              {HIGHLIGHTS.map((item) => (
                <li key={item.label} className="bds-pill">
                  <span
                    className="bds-pill-dot"
                    style={{
                      background: item.dot,
                      boxShadow: `0 0 10px ${item.dot}80`,
                    }}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </li>
              ))}
            </ul>

            <div className="bds-actions">
              <Link href="/about" className="bda-btn bda-btn-primary">
                <span>Full Story &amp; Specs</span>
                <ArrowRightIcon />
              </Link>
              <a
                href={`mailto:${SUPPORT_EMAIL}?subject=Mornix%20Feedback`}
                className="bda-btn bda-btn-ghost"
              >
                <MailIcon />
                <span>Email Arnav</span>
              </a>
              {GITHUB_URL ? (
                <a
                  href={GITHUB_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bda-btn bda-btn-ghost"
                >
                  <GitHubIcon />
                  <span>GitHub</span>
                </a>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
