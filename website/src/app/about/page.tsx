import type { Metadata } from 'next'
import Link from 'next/link'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import FeedbackComposer from '@/components/FeedbackComposer'

export const metadata: Metadata = {
  title: 'About',
  description:
    'The story behind Mornix — built by Arnav Khari as an offline-first, zero-ad Android smart alarm clock with 6 wake-up challenges and razor-sharp OLED performance.',
  alternates: { canonical: '/about' },
}

const SUPPORT_EMAIL = (
  process.env.NEXT_PUBLIC_SUPPORT_EMAIL || 'arnavkhari.77@gmail.com'
).trim()

const JOURNEY = [
  {
    num: '01',
    tag: 'Foundation',
    accent: '#FF3B5C',
    title: 'Exact Android Alarm Engine',
    text: 'Built around exact-alarm scheduling, wake lock, full-screen intent, and boot restore so Mornix rings on time even when the screen is locked or the app is closed.',
  },
  {
    num: '02',
    tag: 'Wake Verification',
    accent: '#F59E0B',
    title: '6 Anti-Snooze Missions',
    text: 'Added Math, Memory color sequences, vigorous Phone Shake, QR code scan, NFC tag tap, and product Barcode verification so turning off your alarm actually wakes you up.',
  },
  {
    num: '03',
    tag: 'Daily Companion',
    accent: '#10B981',
    title: 'Sleep, Focus & Keyless Weather',
    text: 'Expanded beyond alarms with 90-minute sleep cycles, wind-down routines, 10 offline ambient sounds, Pomodoro focus timers, Wake-Up Score analytics, and free keyless Open-Meteo weather.',
  },
  {
    num: '04',
    tag: 'v1.0.0 Launch',
    accent: '#38BDF8',
    title: 'Zero-Lag OLED & Indus Appstore',
    text: 'Engineered MinuteClockContext (60x fewer renders), lazy frozen tabs, floating glass dock, Mornix custom medallion alerts, and a signed APK ready for PhonePe Indus Appstore.',
  },
]

const STACK = [
  { name: 'React Native', role: '0.88 Native UI' },
  { name: 'Expo SDK 58', role: 'Android Runtime' },
  { name: 'Expo Router', role: 'Typed Navigation' },
  { name: 'Expo Audio', role: '16 Alarm + 10 Sleep Tones' },
  { name: 'Open-Meteo', role: 'Free Keyless Weather' },
  { name: 'NFC & Camera', role: 'QR, Tag & Barcode Missions' },
  { name: 'Next.js 14', role: 'Marketing Website' },
  { name: 'Indus Appstore', role: 'PhonePe Android Store' },
]

export default function AboutPage() {
  return (
    <>
      <Header />
      <main id="main-content" className="mab-root">
        <style>{`
          .mab-root {
            position: relative;
            min-height: 100vh;
            padding: 124px 0 88px;
            overflow: clip;
          }
          .mab-glow-1,
          .mab-glow-2 {
            position: absolute;
            border-radius: 9999px;
            filter: blur(120px);
            pointer-events: none;
            opacity: 0.34;
          }
          .mab-glow-1 {
            width: 540px;
            height: 360px;
            top: -120px;
            left: -80px;
            background: var(--accent);
          }
          .mab-glow-2 {
            width: 440px;
            height: 340px;
            top: 240px;
            right: -100px;
            background: var(--accent-2);
            opacity: 0.24;
          }
          .mab-wrap {
            position: relative;
            z-index: 1;
            display: flex;
            flex-direction: column;
            gap: 56px;
          }
          .mab-hero {
            position: relative;
            display: grid;
            grid-template-columns: minmax(0, 1.15fr) minmax(260px, 0.85fr);
            gap: 40px;
            align-items: center;
            padding: 40px;
            border-radius: 32px;
            border: 1px solid var(--border-strong);
            background: var(--card);
            overflow: hidden;
          }
          .mab-hero-bar {
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            height: 3px;
            background: var(--gradient-accent);
          }
          .mab-brand-row {
            display: flex;
            align-items: center;
            gap: 12px;
            margin-bottom: 18px;
          }
          .mab-logo {
            width: 44px;
            height: 44px;
            border-radius: 13px;
            overflow: hidden;
            border: 1px solid rgba(255,255,255,0.16);
            background: #040713;
            flex-shrink: 0;
          }
          .mab-logo img {
            width: 100%;
            height: 100%;
            object-fit: cover;
            display: block;
          }
          .mab-eyebrow {
            font-size: 11px;
            font-weight: 700;
            letter-spacing: 0.14em;
            text-transform: uppercase;
            color: var(--accent);
          }
          .mab-title {
            font-size: clamp(2.2rem, 4.6vw, 3.4rem);
            font-weight: 700;
            line-height: 1.04;
            letter-spacing: -0.03em;
            color: var(--text);
            margin: 6px 0 14px;
          }
          .mab-bio {
            font-size: 1rem;
            line-height: 1.7;
            color: var(--text-secondary);
            max-width: 560px;
          }
          .mab-stats {
            margin: 26px 0;
            padding-top: 20px;
            border-top: 1px solid var(--border);
            display: grid;
            grid-template-columns: repeat(3, minmax(0, 1fr));
            gap: 16px;
          }
          .mab-stat-val {
            font-size: 1.55rem;
            font-weight: 700;
            letter-spacing: -0.02em;
            color: var(--accent);
          }
          .mab-stat-lbl {
            font-size: 11.5px;
            color: var(--text-muted);
            margin-top: 2px;
          }
          .mab-actions {
            display: flex;
            flex-wrap: wrap;
            gap: 12px;
          }
          .mab-portrait-wrap {
            display: flex;
            justify-content: center;
          }
          .mab-portrait-ring {
            position: relative;
            width: 100%;
            max-width: 318px;
            aspect-ratio: 4 / 5;
            padding: 3px;
            border-radius: 30px;
            background: var(--gradient-accent);
            box-shadow: 0 26px 64px -20px var(--accent-glow);
          }
          .mab-portrait-inner {
            position: relative;
            width: 100%;
            height: 100%;
            border-radius: 27px;
            overflow: hidden;
            background: #040713;
          }
          .mab-portrait-inner img {
            width: 100%;
            height: 100%;
            object-fit: cover;
            object-position: center 15%;
            display: block;
          }
          .mab-glass-badge {
            position: absolute;
            left: 14px;
            right: 14px;
            bottom: 14px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 10px;
            padding: 12px 14px;
            border-radius: 18px;
            border: 1px solid rgba(255,255,255,0.18);
            background: rgba(4, 7, 19, 0.72);
            backdrop-filter: blur(14px);
            -webkit-backdrop-filter: blur(14px);
            color: #fff;
          }
          .mab-portrait-name {
            font-size: 15px;
            font-weight: 700;
            letter-spacing: -0.01em;
          }
          .mab-portrait-role {
            font-size: 11px;
            color: rgba(255,255,255,0.75);
            margin-top: 1px;
          }
          .mab-active-pill {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            padding: 4px 10px;
            border-radius: 9999px;
            border: 1px solid rgba(16, 185, 129, 0.4);
            background: rgba(16, 185, 129, 0.18);
            color: #6EE7B7;
            font-size: 10.5px;
            font-weight: 700;
            flex-shrink: 0;
          }
          .mab-active-dot {
            width: 6px;
            height: 6px;
            border-radius: 9999px;
            background: #34D399;
          }
          .mab-sec-head {
            text-align: center;
            max-width: 620px;
            margin: 0 auto 24px;
          }
          .mab-sec-title {
            font-size: clamp(1.65rem, 3.2vw, 2.3rem);
            font-weight: 700;
            letter-spacing: -0.025em;
            color: var(--text);
            margin-top: 8px;
          }
          .mab-journey {
            display: grid;
            grid-template-columns: repeat(4, minmax(0, 1fr));
            gap: 14px;
          }
          .mab-chapter {
            padding: 22px;
            border-radius: 22px;
            border: 1px solid var(--border);
            background: var(--card);
            display: flex;
            flex-direction: column;
            gap: 10px;
            transition: border-color 180ms ease, transform 180ms ease;
          }
          .mab-chapter:hover {
            border-color: var(--border-strong);
            transform: translateY(-2px);
          }
          .mab-chapter-top {
            display: flex;
            align-items: center;
            justify-content: space-between;
          }
          .mab-chapter-num {
            font-size: 1.4rem;
            font-weight: 700;
            opacity: 0.32;
            letter-spacing: -0.03em;
          }
          .mab-chapter-tag {
            font-size: 10px;
            font-weight: 700;
            letter-spacing: 0.08em;
            text-transform: uppercase;
            padding: 4px 9px;
            border-radius: 9999px;
          }
          .mab-chapter h3 {
            font-size: 16.5px;
            font-weight: 700;
            color: var(--text);
            line-height: 1.25;
          }
          .mab-chapter p {
            font-size: 13.5px;
            line-height: 1.6;
            color: var(--text-secondary);
          }
          .mab-feedback-wrap {
            max-width: 760px;
            width: 100%;
            margin: 0 auto;
          }
          .mab-stack {
            display: grid;
            grid-template-columns: repeat(4, minmax(0, 1fr));
            gap: 12px;
          }
          .mab-stack-item {
            padding: 18px;
            border-radius: 18px;
            border: 1px solid var(--border);
            background: var(--card);
            transition: border-color 160ms ease;
          }
          .mab-stack-item:hover {
            border-color: var(--accent);
          }
          .mab-stack-name {
            font-size: 15px;
            font-weight: 700;
            color: var(--text);
          }
          .mab-stack-role {
            font-size: 12.5px;
            color: var(--text-muted);
            margin-top: 3px;
          }
          @media (max-width: 980px) {
            .mab-journey {
              grid-template-columns: repeat(2, minmax(0, 1fr));
            }
          }
          @media (max-width: 860px) {
            .mab-hero {
              grid-template-columns: 1fr;
              padding: 28px;
            }
            .mab-stack {
              grid-template-columns: repeat(2, minmax(0, 1fr));
            }
          }
          @media (max-width: 520px) {
            .mab-root { padding: 102px 0 68px; }
            .mab-journey,
            .mab-stack {
              grid-template-columns: 1fr;
            }
            .mab-stats {
              grid-template-columns: repeat(3, minmax(0, 1fr));
              gap: 10px;
            }
          }
        `}</style>

        <div className="mab-glow-1" aria-hidden="true" />
        <div className="mab-glow-2" aria-hidden="true" />

        <div className="bda-container mab-wrap">
          {/* Creator Spotlight */}
          <section className="mab-hero" aria-labelledby="about-heading">
            <div className="mab-hero-bar" aria-hidden="true" />
            <div>
              <div className="mab-brand-row">
                <span className="mab-logo">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/logo.png" alt="Mornix logo" width={44} height={44} />
                </span>
                <span className="bda-chip">
                  <span className="bda-status-dot" aria-hidden="true" />
                  Story Behind Mornix
                </span>
              </div>

              <div className="mab-eyebrow">Built by Arnav Khari</div>
              <h1 id="about-heading" className="mab-title">
                Why <span className="bda-text-gradient">Mornix</span> was built.
              </h1>
              <p className="mab-bio">
                Most alarm apps are slow, cluttered with ads, and lock basic wake-up tools behind
                subscriptions. Mornix was built from scratch to prove an Android alarm clock can
                be ultra-fast, pure OLED, 100% offline-first, and genuinely fun to use every morning.
              </p>

              <div className="mab-stats">
                <div>
                  <div className="mab-stat-val">6</div>
                  <div className="mab-stat-lbl">Wake Missions</div>
                </div>
                <div>
                  <div className="mab-stat-val">Zero</div>
                  <div className="mab-stat-lbl">Ads &amp; Trackers</div>
                </div>
                <div>
                  <div className="mab-stat-val">v1.0</div>
                  <div className="mab-stat-lbl">Indus Live</div>
                </div>
              </div>

              <div className="mab-actions">
                <a href={`mailto:${SUPPORT_EMAIL}?subject=Mornix%20Feedback`} className="bda-btn bda-btn-primary">
                  Email Arnav
                </a>
                <Link href="/#download" className="bda-btn bda-btn-ghost">
                  Download Mornix
                </Link>
              </div>
            </div>

            <div className="mab-portrait-wrap">
              <div className="mab-portrait-ring">
                <div className="mab-portrait-inner">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/developer-photo.jpg"
                    alt="Arnav Khari — Creator of Mornix"
                    width={318}
                    height={398}
                  />
                  <div className="mab-glass-badge">
                    <div>
                      <div className="mab-portrait-name">Arnav Khari</div>
                      <div className="mab-portrait-role">Creator &amp; Developer</div>
                    </div>
                    <span className="mab-active-pill">
                      <span className="mab-active-dot" aria-hidden="true" />
                      Active Dev
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 4-Chapter Mornix Journey */}
          <section aria-labelledby="journey-heading">
            <div className="mab-sec-head">
              <div className="mab-eyebrow">Progression</div>
              <h2 id="journey-heading" className="mab-sec-title">
                From first alarm trigger to v1.0.0 launch
              </h2>
            </div>
            <div className="mab-journey">
              {JOURNEY.map((ch) => (
                <article key={ch.num} className="mab-chapter">
                  <div className="mab-chapter-top">
                    <span
                      className="mab-chapter-tag"
                      style={{
                        color: ch.accent,
                        background: `${ch.accent}1A`,
                        border: `1px solid ${ch.accent}40`,
                      }}
                    >
                      {ch.tag}
                    </span>
                    <span className="mab-chapter-num">{ch.num}</span>
                  </div>
                  <h3>{ch.title}</h3>
                  <p>{ch.text}</p>
                </article>
              ))}
            </div>
          </section>

          {/* Interactive Feedback Composer */}
          <section className="mab-feedback-wrap" aria-label="Feedback and bug reports">
            <FeedbackComposer />
          </section>

          {/* Tech Stack */}
          <section aria-labelledby="stack-heading">
            <div className="mab-sec-head">
              <div className="mab-eyebrow">Tech Stack</div>
              <h2 id="stack-heading" className="mab-sec-title">
                Technologies behind Mornix
              </h2>
            </div>
            <div className="mab-stack">
              {STACK.map((item) => (
                <div key={item.name} className="mab-stack-item">
                  <div className="mab-stack-name">{item.name}</div>
                  <div className="mab-stack-role">{item.role}</div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>
      <Footer />
    </>
  )
}
