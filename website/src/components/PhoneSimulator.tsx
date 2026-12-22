'use client'

import React, { useEffect, useMemo, useState } from 'react'

type SimTab = 'alarms' | 'challenge' | 'focus' | 'sleep'

interface SimAlarm {
  id: string
  time: string
  period: string
  label: string
  meta: string
  badge?: string
  enabled: boolean
}

const INITIAL_ALARMS: SimAlarm[] = [
  {
    id: 'morning',
    time: '06:30',
    period: 'AM',
    label: 'Morning Wake',
    meta: 'M T W T F · Sunrise Chime',
    badge: 'Math',
    enabled: true,
  },
  {
    id: 'gym',
    time: '07:15',
    period: 'AM',
    label: 'Gym Session',
    meta: 'Mon, Wed, Fri · Radar Pulse',
    badge: 'Shake',
    enabled: true,
  },
  {
    id: 'standup',
    time: '09:45',
    period: 'AM',
    label: 'Team Standup',
    meta: 'Weekdays · Smart 15m',
    enabled: false,
  },
]

const FOCUS_PRESETS = [
  { name: 'Classic', mins: 25 },
  { name: 'Quick', mins: 15 },
  { name: 'Extended', mins: 50 },
]

const SLEEP_SOUNDS = ['Midnight Rain', 'Brown Noise', 'Ocean Waves', 'Fireplace']

const KEYPAD = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⌫']

function formatClock(secs: number) {
  const m = Math.floor(secs / 60)
  const s = secs % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

function makeProblem() {
  const a = Math.floor(Math.random() * 14) + 6
  const b = Math.floor(Math.random() * 12) + 4
  return { q: `${a} + ${b}`, a: String(a + b) }
}

function computeBedtimes(wakeTotalMins: number) {
  return [6, 5, 4].map((cycles) => {
    let bed = (wakeTotalMins - (cycles * 90 + 15)) % 1440
    if (bed < 0) bed += 1440
    const h24 = Math.floor(bed / 60)
    const m = bed % 60
    const period = h24 >= 12 ? 'PM' : 'AM'
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12
    return {
      cycles,
      hours: `${((cycles * 90) / 60).toFixed(cycles % 2 === 0 ? 0 : 1)}h`,
      label: `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${period}`,
      optimal: cycles >= 5,
    }
  })
}

export default function PhoneSimulator() {
  const [tab, setTab] = useState<SimTab>('alarms')
  const [alarms, setAlarms] = useState<SimAlarm[]>(INITIAL_ALARMS)
  const [ringing, setRinging] = useState(false)
  const [nowText, setNowText] = useState('06:29')

  // Challenge state
  const [problem, setProblem] = useState({ q: '12 + 9', a: '21' })
  const [mathInput, setMathInput] = useState('')
  const [mathSolved, setMathSolved] = useState(false)
  const [mathWrong, setMathWrong] = useState(false)

  // Focus timer state
  const [focusMins, setFocusMins] = useState(25)
  const [focusSecs, setFocusSecs] = useState(25 * 60)
  const [focusRunning, setFocusRunning] = useState(false)

  // Sleep state
  const [wakeMins, setWakeMins] = useState(7 * 60)
  const [activeSound, setActiveSound] = useState('Midnight Rain')
  const [soundPlaying, setSoundPlaying] = useState(false)

  useEffect(() => {
    const tick = () => {
      const d = new Date()
      setNowText(`${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`)
    }
    tick()
    const id = setInterval(tick, 15000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    if (!focusRunning) return
    const id = setInterval(() => {
      setFocusSecs((prev) => {
        if (prev <= 1) {
          setFocusRunning(false)
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(id)
  }, [focusRunning])

  const toggleAlarm = (id: string) => {
    setAlarms((prev) => prev.map((a) => (a.id === id ? { ...a, enabled: !a.enabled } : a)))
  }

  const handleMathKey = (k: string) => {
    if (mathSolved) return
    if (k === 'C') setMathInput('')
    else if (k === '⌫') setMathInput((v) => v.slice(0, -1))
    else if (mathInput.length < 4) setMathInput((v) => v + k)
  }

  const submitMath = () => {
    if (!mathInput) return
    if (mathInput === problem.a) {
      setMathSolved(true)
      setRinging(false)
      setTimeout(() => {
        setMathSolved(false)
        setMathInput('')
        setProblem(makeProblem())
      }, 1500)
    } else {
      setMathWrong(true)
      setMathInput('')
      setTimeout(() => setMathWrong(false), 380)
    }
  }

  const bedtimes = useMemo(() => computeBedtimes(wakeMins), [wakeMins])
  const wakeLabel = useMemo(() => {
    const h24 = Math.floor(wakeMins / 60)
    const m = wakeMins % 60
    const p = h24 >= 12 ? 'PM' : 'AM'
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12
    return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${p}`
  }, [wakeMins])

  const totalFocus = focusMins * 60
  const r = 64
  const c = 2 * Math.PI * r
  const offset = c * (1 - (totalFocus > 0 ? focusSecs / totalFocus : 0))

  const activeCount = alarms.filter((a) => a.enabled).length

  return (
    <div className="ps-wrap">
      <style>{`
        .ps-wrap {
          position: relative;
          width: 100%;
          max-width: 344px;
          margin: 0 auto;
        }
        .ps-tabs {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 4px;
          padding: 4px;
          margin-bottom: 14px;
          border-radius: 9999px;
          border: 1px solid var(--border-strong);
          background: color-mix(in srgb, var(--card) 85%, transparent);
          backdrop-filter: blur(12px);
        }
        .ps-tab {
          flex: 1;
          padding: 7px 8px;
          border-radius: 9999px;
          border: none;
          background: transparent;
          color: var(--text-secondary);
          font-size: 11.5px;
          font-weight: 700;
          cursor: pointer;
          transition: background 180ms ease, color 180ms ease;
        }
        .ps-tab.active {
          background: var(--accent);
          color: #ffffff;
        }
        .ps-chassis {
          position: relative;
          aspect-ratio: 9 / 18.2;
          width: 100%;
          border-radius: 46px;
          border: 3px solid var(--border-strong);
          background: #05060A;
          padding: 11px;
          box-shadow:
            0 36px 90px -24px rgba(0, 0, 0, 0.8),
            0 0 80px -26px var(--accent-glow);
        }
        .ps-screen {
          position: relative;
          height: 100%;
          width: 100%;
          border-radius: 36px;
          background: var(--bg);
          color: var(--text);
          display: flex;
          flex-direction: column;
          overflow: hidden;
          border: 1px solid var(--border);
        }
        .ps-status {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 11px 22px 6px;
          font-size: 11.5px;
          font-weight: 700;
          color: var(--text-secondary);
        }
        .ps-island {
          width: 82px;
          height: 21px;
          border-radius: 9999px;
          background: #000000;
          border: 1px solid rgba(255, 255, 255, 0.08);
          display: flex;
          align-items: center;
          justify-content: flex-end;
          padding: 0 7px;
        }
        .ps-island-dot {
          width: 6px;
          height: 6px;
          border-radius: 9999px;
          background: var(--success);
        }
        .ps-body {
          flex: 1;
          padding: 12px 16px 14px;
          display: flex;
          flex-direction: column;
          overflow: hidden;
        }
        .ps-head {
          display: flex;
          align-items: baseline;
          justify-content: space-between;
          margin-bottom: 12px;
        }
        .ps-title {
          font-size: 22px;
          font-weight: 700;
          letter-spacing: -0.03em;
          color: var(--text);
        }
        .ps-sub {
          font-size: 11px;
          color: var(--accent);
          font-weight: 600;
        }
        .ps-alarm-list {
          display: flex;
          flex-direction: column;
          gap: 9px;
          flex: 1;
        }
        .ps-alarm-card {
          border-radius: 16px;
          background: var(--card);
          border: 1px solid var(--border);
          padding: 11px 13px;
          transition: opacity 200ms ease, border-color 200ms ease;
        }
        .ps-alarm-card.off {
          opacity: 0.5;
        }
        .ps-alarm-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 6px;
          margin-bottom: 3px;
        }
        .ps-alarm-label {
          font-size: 11.5px;
          color: var(--text-secondary);
          font-weight: 500;
          display: inline-flex;
          align-items: center;
          gap: 6px;
        }
        .ps-badge {
          font-size: 9.5px;
          font-weight: 700;
          padding: 2px 7px;
          border-radius: 9999px;
          background: var(--accent-soft);
          color: var(--accent);
        }
        .ps-alarm-mid {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .ps-time {
          font-size: 28px;
          font-weight: 700;
          letter-spacing: -0.04em;
          line-height: 1.08;
        }
        .ps-period {
          font-size: 11px;
          color: var(--text-muted);
          margin-left: 4px;
          font-weight: 500;
        }
        .ps-meta {
          font-size: 10px;
          color: var(--text-muted);
          margin-top: 3px;
        }
        .ps-switch {
          position: relative;
          width: 42px;
          height: 24px;
          border-radius: 9999px;
          border: none;
          cursor: pointer;
          background: var(--switch-off);
          transition: background 200ms ease, box-shadow 200ms ease;
          flex-shrink: 0;
        }
        .ps-switch.on {
          background: var(--accent);
          box-shadow: 0 3px 10px -1px var(--accent-glow);
        }
        .ps-switch::after {
          content: "";
          position: absolute;
          top: 3px;
          left: 3px;
          width: 18px;
          height: 18px;
          border-radius: 9999px;
          background: #ffffff;
          transition: transform 200ms cubic-bezier(0.22, 1, 0.36, 1);
        }
        .ps-switch.on::after {
          transform: translateX(18px);
        }
        .ps-ring-preview-btn {
          margin-top: 10px;
          width: 100%;
          padding: 11px;
          border-radius: 9999px;
          border: none;
          background: var(--gradient-accent);
          color: #ffffff;
          font-size: 12.5px;
          font-weight: 700;
          cursor: pointer;
          box-shadow: 0 10px 24px -10px var(--accent-glow);
          transition: transform 150ms ease, opacity 150ms ease;
        }
        .ps-ring-preview-btn:hover {
          transform: translateY(-1px);
          opacity: 0.94;
        }
        /* Challenge */
        .ps-math-card {
          background: var(--card);
          border: 1px solid var(--border);
          border-radius: 16px;
          padding: 14px;
          text-align: center;
          margin-bottom: 10px;
        }
        .ps-math-q {
          font-size: 32px;
          font-weight: 700;
          letter-spacing: 0.04em;
        }
        .ps-math-in {
          font-size: 26px;
          font-weight: 700;
          color: var(--accent);
          min-height: 34px;
          margin-top: 4px;
        }
        .ps-keypad {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 7px;
          margin-bottom: 10px;
        }
        .ps-key {
          height: 44px;
          border-radius: 12px;
          border: 1px solid var(--border);
          background: var(--card);
          color: var(--text);
          font-size: 16px;
          font-weight: 700;
          cursor: pointer;
          transition: background 140ms ease, transform 120ms ease;
        }
        .ps-key:active {
          transform: scale(0.94);
          background: var(--accent-soft);
        }
        .ps-solve-msg {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 10px;
          text-align: center;
        }
        .ps-solve-badge {
          width: 56px;
          height: 56px;
          border-radius: 9999px;
          background: var(--success-soft);
          color: var(--success);
          display: flex;
          align-items: center;
          justify-content: center;
        }
        /* Focus */
        .ps-presets {
          display: flex;
          gap: 6px;
          margin-bottom: 14px;
        }
        .ps-preset {
          flex: 1;
          padding: 6px 4px;
          border-radius: 9999px;
          border: 1px solid var(--border);
          background: var(--card);
          color: var(--text-secondary);
          font-size: 11px;
          font-weight: 700;
          cursor: pointer;
        }
        .ps-preset.active {
          background: var(--accent);
          border-color: var(--accent);
          color: #ffffff;
        }
        .ps-ring-box {
          position: relative;
          width: 156px;
          height: 156px;
          margin: 10px auto 16px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .ps-ring-center {
          position: absolute;
          text-align: center;
        }
        .ps-ring-time {
          font-size: 32px;
          font-weight: 700;
          letter-spacing: -0.04em;
        }
        .ps-ring-lbl {
          font-size: 10.5px;
          color: var(--accent);
          font-weight: 600;
        }
        .ps-focus-btns {
          display: flex;
          gap: 8px;
          justify-content: center;
        }
        .ps-focus-main {
          flex: 1;
          padding: 11px;
          border-radius: 9999px;
          border: none;
          background: var(--accent);
          color: #ffffff;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
        }
        .ps-focus-reset {
          padding: 11px 16px;
          border-radius: 9999px;
          border: 1px solid var(--border-strong);
          background: var(--card);
          color: var(--text-secondary);
          font-size: 12.5px;
          font-weight: 600;
          cursor: pointer;
        }
        /* Sleep */
        .ps-wake-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          background: var(--card);
          border: 1px solid var(--border);
          border-radius: 14px;
          padding: 10px 12px;
          margin-bottom: 12px;
        }
        .ps-step {
          width: 28px;
          height: 28px;
          border-radius: 9999px;
          border: 1px solid var(--border-strong);
          background: var(--bg-secondary);
          color: var(--text);
          font-weight: 700;
          cursor: pointer;
        }
        .ps-cycles {
          display: flex;
          flex-direction: column;
          gap: 7px;
          margin-bottom: 12px;
        }
        .ps-cycle-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 9px 12px;
          border-radius: 12px;
          border: 1px solid var(--border);
          background: var(--card);
          font-size: 12px;
        }
        .ps-cycle-row.opt {
          border-color: color-mix(in srgb, var(--success) 55%, var(--border));
        }
        .ps-sounds {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 7px;
        }
        .ps-sound {
          padding: 8px;
          border-radius: 12px;
          border: 1px solid var(--border);
          background: var(--card);
          color: var(--text-secondary);
          font-size: 11px;
          font-weight: 600;
          cursor: pointer;
        }
        .ps-sound.active {
          border-color: var(--accent);
          background: var(--accent-soft);
          color: var(--text);
        }
        /* Ringing Overlay */
        .ps-ring-overlay {
          position: absolute;
          inset: 0;
          z-index: 20;
          background: var(--ring-bg);
          color: #ffffff;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: space-between;
          padding: 46px 20px 26px;
        }
        .ps-halo {
          position: relative;
          width: 96px;
          height: 96px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .ps-halo-ring {
          position: absolute;
          inset: 8px;
          border-radius: 9999px;
          border: 1.5px solid var(--accent);
          animation: bdaRingPulse 2s ease-out infinite;
        }
        .ps-halo-core {
          width: 56px;
          height: 56px;
          border-radius: 9999px;
          background: var(--accent);
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
        }
        .ps-home-ind {
          width: 96px;
          height: 4px;
          border-radius: 9999px;
          background: var(--border-strong);
          margin: 6px auto 8px;
        }
        /* Floating pills */
        .ps-float-a,
        .ps-float-b {
          position: absolute;
          padding: 8px 14px;
          border-radius: 9999px;
          font-size: 12px;
          font-weight: 700;
          border: 1px solid var(--border-strong);
          background: color-mix(in srgb, var(--card) 92%, transparent);
          backdrop-filter: blur(12px);
          color: var(--text);
          box-shadow: 0 14px 32px rgba(0, 0, 0, 0.35);
          white-space: nowrap;
        }
        .ps-float-a {
          top: 72px;
          right: -46px;
          border-color: color-mix(in srgb, var(--accent) 50%, var(--border));
        }
        .ps-float-b {
          bottom: 54px;
          left: -46px;
          border-color: color-mix(in srgb, var(--success) 50%, var(--border));
        }
        @media (max-width: 960px) {
          .ps-float-a { right: -8px; top: 56px; }
          .ps-float-b { left: -8px; bottom: 24px; }
        }
        @media (max-width: 480px) {
          .ps-float-a, .ps-float-b { display: none; }
        }
      `}</style>

      <div className="ps-tabs" role="tablist" aria-label="Interactive app preview">
        {([
          { id: 'alarms', label: 'Alarms' },
          { id: 'challenge', label: 'Math' },
          { id: 'focus', label: 'Focus' },
          { id: 'sleep', label: 'Sleep' },
        ] as const).map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => {
              setTab(t.id)
              setRinging(false)
            }}
            className={`ps-tab ${tab === t.id ? 'active' : ''}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="ps-chassis">
        <div className="ps-screen">
          <div className="ps-status">
            <span className="tabular-nums">{nowText}</span>
            <div className="ps-island" aria-hidden="true">
              <span className="ps-island-dot" />
            </div>
            <span>100%</span>
          </div>

          <div className="ps-body">
            {tab === 'alarms' && (
              <>
                <div className="ps-head">
                  <div>
                    <div className="ps-title">Alarm</div>
                    <div className="ps-sub">{activeCount} active · All Alarms</div>
                  </div>
                </div>
                <div className="ps-alarm-list">
                  {alarms.map((a) => (
                    <div key={a.id} className={`ps-alarm-card ${a.enabled ? '' : 'off'}`}>
                      <div className="ps-alarm-top">
                        <span className="ps-alarm-label">
                          {a.label}
                          {a.badge && <span className="ps-badge">{a.badge}</span>}
                        </span>
                      </div>
                      <div className="ps-alarm-mid">
                        <div className="tabular-nums">
                          <span className="ps-time">{a.time}</span>
                          <span className="ps-period">{a.period}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleAlarm(a.id)}
                          aria-label={`Toggle ${a.label}`}
                          aria-pressed={a.enabled}
                          className={`ps-switch ${a.enabled ? 'on' : ''}`}
                        />
                      </div>
                      <div className="ps-meta">{a.meta}</div>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setRinging(true)}
                  className="ps-ring-preview-btn"
                >
                  Preview Ringing Screen
                </button>
              </>
            )}

            {tab === 'challenge' && (
              <>
                <div className="ps-head">
                  <div>
                    <div className="ps-title">Math Challenge</div>
                    <div className="ps-sub">Solve to turn off alarm</div>
                  </div>
                </div>
                {mathSolved ? (
                  <div className="ps-solve-msg">
                    <div className="ps-solve-badge">
                      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    </div>
                    <div style={{ fontWeight: 700, fontSize: 16 }}>Alarm Dismissed!</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      You&apos;re awake. Good morning.
                    </div>
                  </div>
                ) : (
                  <>
                    <div className={`ps-math-card ${mathWrong ? 'bda-shake' : ''}`}>
                      <div className="ps-math-q tabular-nums">{problem.q} = ?</div>
                      <div className="ps-math-in tabular-nums">{mathInput || '—'}</div>
                    </div>
                    <div className="ps-keypad">
                      {KEYPAD.map((k) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() => handleMathKey(k)}
                          className="ps-key tabular-nums"
                        >
                          {k}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={submitMath}
                      className="ps-ring-preview-btn"
                      style={{ marginTop: 'auto' }}
                    >
                      Submit Answer
                    </button>
                  </>
                )}
              </>
            )}

            {tab === 'focus' && (
              <>
                <div className="ps-head">
                  <div>
                    <div className="ps-title">Focus</div>
                    <div className="ps-sub">Pomodoro Timer</div>
                  </div>
                </div>
                <div className="ps-presets">
                  {FOCUS_PRESETS.map((p) => (
                    <button
                      key={p.name}
                      type="button"
                      onClick={() => {
                        setFocusRunning(false)
                        setFocusMins(p.mins)
                        setFocusSecs(p.mins * 60)
                      }}
                      className={`ps-preset ${focusMins === p.mins ? 'active' : ''}`}
                    >
                      {p.name} {p.mins}m
                    </button>
                  ))}
                </div>
                <div className="ps-ring-box">
                  <svg width="156" height="156" viewBox="0 0 156 156">
                    <circle cx="78" cy="78" r={r} fill="none" stroke="var(--border-strong)" strokeWidth="6" />
                    <circle
                      cx="78"
                      cy="78"
                      r={r}
                      fill="none"
                      stroke="var(--accent)"
                      strokeWidth="6"
                      strokeLinecap="round"
                      strokeDasharray={c}
                      strokeDashoffset={offset}
                      transform="rotate(-90 78 78)"
                      style={{ transition: 'stroke-dashoffset 400ms linear' }}
                    />
                  </svg>
                  <div className="ps-ring-center">
                    <div className="ps-ring-time tabular-nums">{formatClock(focusSecs)}</div>
                    <div className="ps-ring-lbl">{focusRunning ? 'In Focus' : 'Paused'}</div>
                  </div>
                </div>
                <div className="ps-focus-btns" style={{ marginTop: 'auto' }}>
                  <button
                    type="button"
                    onClick={() => setFocusRunning((v) => !v)}
                    className="ps-focus-main"
                  >
                    {focusRunning ? 'Pause' : 'Start Focus'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFocusRunning(false)
                      setFocusSecs(focusMins * 60)
                    }}
                    className="ps-focus-reset"
                  >
                    Reset
                  </button>
                </div>
              </>
            )}

            {tab === 'sleep' && (
              <>
                <div className="ps-head">
                  <div>
                    <div className="ps-title">Sleep</div>
                    <div className="ps-sub">90-min cycle calculator</div>
                  </div>
                </div>
                <div className="ps-wake-row">
                  <button
                    type="button"
                    className="ps-step"
                    onClick={() => setWakeMins((v) => (v - 15 + 1440) % 1440)}
                    aria-label="Earlier wake time"
                  >
                    -
                  </button>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 700 }}>
                      WAKE TARGET
                    </div>
                    <div className="tabular-nums" style={{ fontSize: 18, fontWeight: 700 }}>
                      {wakeLabel}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="ps-step"
                    onClick={() => setWakeMins((v) => (v + 15) % 1440)}
                    aria-label="Later wake time"
                  >
                    +
                  </button>
                </div>
                <div className="ps-cycles">
                  {bedtimes.map((b) => (
                    <div key={b.cycles} className={`ps-cycle-row ${b.optimal ? 'opt' : ''}`}>
                      <span className="tabular-nums" style={{ fontWeight: 700 }}>
                        {b.label}
                      </span>
                      <span style={{ color: b.optimal ? 'var(--success)' : 'var(--text-muted)', fontWeight: 600 }}>
                        {b.cycles} cycles · {b.hours}
                      </span>
                    </div>
                  ))}
                </div>
                <div style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 700, marginBottom: 6 }}>
                  SLEEP SOUNDS {soundPlaying ? `· PLAYING` : ''}
                </div>
                <div className="ps-sounds" style={{ marginTop: 'auto' }}>
                  {SLEEP_SOUNDS.map((s) => {
                    const active = activeSound === s
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => {
                          if (active) setSoundPlaying((v) => !v)
                          else {
                            setActiveSound(s)
                            setSoundPlaying(true)
                          }
                        }}
                        className={`ps-sound ${active && soundPlaying ? 'active' : ''}`}
                      >
                        {active && soundPlaying ? '♪ ' : ''}{s}
                      </button>
                    )
                  })}
                </div>
              </>
            )}
          </div>

          <div className="ps-home-ind" aria-hidden="true" />

          {ringing && (
            <div className="ps-ring-overlay">
              <div style={{ fontSize: 11, opacity: 0.72, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                Complete challenge to turn off
              </div>
              <div style={{ textAlign: 'center' }}>
                <div className="ps-halo" style={{ margin: '0 auto 14px' }}>
                  <span className="ps-halo-ring" />
                  <span className="ps-halo-ring" style={{ animationDelay: '0.8s' }} />
                  <span className="ps-halo-core">
                    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2">
                      <circle cx="12" cy="13" r="8" />
                      <path d="M12 9v4l2.5 2.5" />
                      <path d="M5 3 2 6" />
                      <path d="m22 6-3-3" />
                    </svg>
                  </span>
                </div>
                <div className="tabular-nums" style={{ fontSize: 52, fontWeight: 700, letterSpacing: '-0.04em', lineHeight: 1 }}>
                  06:30
                </div>
                <div style={{ fontSize: 14, opacity: 0.8, marginTop: 8 }}>Morning Wake</div>
              </div>
              <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 9 }}>
                <button
                  type="button"
                  onClick={() => {
                    setRinging(false)
                    setTab('challenge')
                    setProblem(makeProblem())
                  }}
                  className="ps-ring-preview-btn"
                  style={{ marginTop: 0 }}
                >
                  Solve Math Challenge
                </button>
                <button
                  type="button"
                  onClick={() => setRinging(false)}
                  style={{
                    width: '100%',
                    padding: 10,
                    borderRadius: 9999,
                    border: '1px solid rgba(255,255,255,0.2)',
                    background: 'rgba(255,255,255,0.06)',
                    color: '#ffffff',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Dismiss Preview
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="ps-float-a bda-float" aria-hidden="true">
        6 Wake Challenges
      </div>
      <div className="ps-float-b bda-float" style={{ animationDelay: '2.5s' }} aria-hidden="true">
        100% Offline-First
      </div>
    </div>
  )
}
