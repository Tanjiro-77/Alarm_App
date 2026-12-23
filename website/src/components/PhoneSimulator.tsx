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
  const [soundPlaying, setSoundPlaying] = useState(true)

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
          background: var(--card-glass);
          box-shadow: inset 0 1px 0 var(--rim), 0 12px 28px -18px rgba(0, 0, 0, 0.7);
          backdrop-filter: blur(16px);
          -webkit-backdrop-filter: blur(16px);
        }
        .ps-tab {
          flex: 1;
          padding: 7px 6px;
          border-radius: 9999px;
          border: none;
          background: transparent;
          color: var(--text-secondary);
          font-size: 11.5px;
          font-weight: 700;
          cursor: pointer;
          transition: background 180ms ease, color 180ms ease, box-shadow 180ms ease;
        }
        .ps-tab:hover {
          color: var(--text);
        }
        .ps-tab.active {
          background: var(--gradient-accent);
          color: #ffffff;
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.25), 0 8px 18px -8px var(--accent-glow);
        }
        .ps-chassis-wrap {
          position: relative;
        }
        .ps-side-btn {
          position: absolute;
          width: 3px;
          border-radius: 2px;
          background: linear-gradient(180deg, rgba(204, 220, 255, 0.28), rgba(148, 174, 232, 0.08));
          pointer-events: none;
        }
        .ps-side-btn.v1 { left: -2px; top: 108px; height: 28px; }
        .ps-side-btn.v2 { left: -2px; top: 148px; height: 42px; }
        .ps-side-btn.pwr { right: -2px; top: 132px; height: 52px; }
        .ps-chassis {
          position: relative;
          aspect-ratio: 9 / 18.6;
          width: 100%;
          border-radius: 48px;
          border: 1.5px solid var(--border-strong);
          background: linear-gradient(160deg, #1E2538 0%, #090C14 42%, #111626 100%);
          padding: 10px;
          box-shadow:
            inset 0 1px 0 rgba(255, 255, 255, 0.22),
            var(--shadow-phone);
        }
        .ps-screen {
          position: relative;
          height: 100%;
          width: 100%;
          border-radius: 39px;
          background:
            radial-gradient(ellipse 90% 38% at 50% -4%, color-mix(in srgb, var(--accent) 18%, transparent), transparent 70%),
            radial-gradient(ellipse 65% 32% at 96% 14%, color-mix(in srgb, var(--accent-2) 14%, transparent), transparent 70%),
            var(--bg);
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
          font-size: 11px;
          font-weight: 700;
          color: var(--text-secondary);
        }
        .ps-island {
          width: 82px;
          height: 21px;
          border-radius: 9999px;
          background: #04060B;
          border: 1px solid rgba(204, 220, 255, 0.12);
          display: flex;
          align-items: center;
          justify-content: flex-end;
          padding: 0 7px;
          gap: 5px;
        }
        .ps-island-cam {
          width: 7px;
          height: 7px;
          border-radius: 9999px;
          background: radial-gradient(circle at 35% 35%, #3B4F7A, #0E1525);
        }
        .ps-island-dot {
          width: 5px;
          height: 5px;
          border-radius: 9999px;
          background: var(--success);
          box-shadow: 0 0 8px var(--success);
        }
        .ps-body {
          flex: 1;
          padding: 10px 14px 8px;
          display: flex;
          flex-direction: column;
          overflow: hidden;
        }
        .ps-head {
          display: flex;
          align-items: baseline;
          justify-content: space-between;
          margin-bottom: 10px;
          padding: 0 2px;
        }
        .ps-title {
          font-size: 21px;
          font-weight: 700;
          letter-spacing: -0.03em;
          color: var(--text);
        }
        .ps-sub {
          font-size: 10.5px;
          color: var(--accent);
          font-weight: 600;
        }
        .ps-clock-chip {
          font-size: 10px;
          font-weight: 700;
          padding: 3px 8px;
          border-radius: 9999px;
          background: var(--secondary-soft);
          color: var(--secondary);
          border: 1px solid color-mix(in srgb, var(--secondary) 30%, transparent);
        }
        .ps-alarm-list {
          display: flex;
          flex-direction: column;
          gap: 8px;
          flex: 1;
        }
        .ps-alarm-card {
          border-radius: 18px;
          background: var(--card-glass);
          border: 1px solid var(--border);
          box-shadow: inset 0 1px 0 var(--rim);
          padding: 11px 13px;
          transition: opacity 200ms ease, border-color 200ms ease, transform 180ms ease;
        }
        .ps-alarm-card.on {
          border-color: color-mix(in srgb, var(--accent) 26%, var(--border));
        }
        .ps-alarm-card.off {
          opacity: 0.48;
        }
        .ps-alarm-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 6px;
          margin-bottom: 2px;
        }
        .ps-alarm-label {
          font-size: 11px;
          color: var(--text-secondary);
          font-weight: 600;
          display: inline-flex;
          align-items: center;
          gap: 6px;
        }
        .ps-badge {
          font-size: 9px;
          font-weight: 700;
          padding: 2px 7px;
          border-radius: 9999px;
          background: var(--accent-soft);
          color: var(--accent);
          border: 1px solid color-mix(in srgb, var(--accent) 28%, transparent);
        }
        .ps-alarm-mid {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .ps-time {
          font-size: 27px;
          font-weight: 700;
          letter-spacing: -0.04em;
          line-height: 1.08;
        }
        .ps-period {
          font-size: 10.5px;
          color: var(--text-muted);
          margin-left: 3px;
          font-weight: 600;
        }
        .ps-meta {
          font-size: 10px;
          color: var(--text-muted);
          margin-top: 2px;
        }
        .ps-switch {
          position: relative;
          width: 44px;
          height: 24px;
          border-radius: 9999px;
          border: 1px solid rgba(255, 255, 255, 0.08);
          cursor: pointer;
          background: var(--switch-off);
          transition: background 200ms ease, box-shadow 200ms ease;
          flex-shrink: 0;
        }
        .ps-switch.on {
          background: var(--gradient-accent);
          box-shadow: 0 4px 12px -2px var(--accent-glow);
        }
        .ps-switch::after {
          content: "";
          position: absolute;
          top: 2px;
          left: 2px;
          width: 18px;
          height: 18px;
          border-radius: 9999px;
          background: #ffffff;
          box-shadow: 0 2px 5px rgba(0, 0, 0, 0.28);
          transition: transform 200ms cubic-bezier(0.22, 1, 0.36, 1);
        }
        .ps-switch.on::after {
          transform: translateX(20px);
        }
        .ps-ring-preview-btn {
          margin-top: 8px;
          width: 100%;
          padding: 10px;
          border-radius: 9999px;
          border: 1px solid rgba(255, 255, 255, 0.16);
          background: var(--gradient-accent);
          color: #ffffff;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.25), 0 10px 24px -10px var(--accent-glow);
          transition: transform 160ms ease, opacity 160ms ease;
        }
        .ps-ring-preview-btn:hover {
          transform: translateY(-1px);
          opacity: 0.95;
        }
        /* Challenge */
        .ps-math-card {
          background: var(--card-glass);
          border: 1px solid var(--border-strong);
          box-shadow: inset 0 1px 0 var(--rim);
          border-radius: 18px;
          padding: 12px;
          text-align: center;
          margin-bottom: 9px;
        }
        .ps-math-q {
          font-size: 30px;
          font-weight: 700;
          letter-spacing: 0.03em;
        }
        .ps-math-in {
          font-size: 24px;
          font-weight: 700;
          color: var(--accent);
          min-height: 30px;
          margin-top: 2px;
        }
        .ps-keypad {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 6px;
          margin-bottom: 8px;
        }
        .ps-key {
          height: 41px;
          border-radius: 13px;
          border: 1px solid var(--border);
          background: var(--card-glass);
          box-shadow: inset 0 1px 0 var(--rim);
          color: var(--text);
          font-size: 15px;
          font-weight: 700;
          cursor: pointer;
          transition: background 140ms ease, transform 120ms ease, border-color 140ms ease;
        }
        .ps-key:hover {
          border-color: color-mix(in srgb, var(--accent) 45%, var(--border));
        }
        .ps-key:active {
          transform: scale(0.93);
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
          width: 58px;
          height: 58px;
          border-radius: 9999px;
          background: var(--success-soft);
          border: 1px solid color-mix(in srgb, var(--success) 40%, transparent);
          color: var(--success);
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 0 28px -6px rgba(76, 195, 155, 0.55);
        }
        /* Focus */
        .ps-presets {
          display: flex;
          gap: 6px;
          margin-bottom: 10px;
        }
        .ps-preset {
          flex: 1;
          padding: 6px 4px;
          border-radius: 9999px;
          border: 1px solid var(--border);
          background: var(--card-glass);
          color: var(--text-secondary);
          font-size: 10.5px;
          font-weight: 700;
          cursor: pointer;
          transition: all 160ms ease;
        }
        .ps-preset.active {
          background: var(--gradient-accent);
          border-color: transparent;
          color: #ffffff;
          box-shadow: 0 6px 16px -6px var(--accent-glow);
        }
        .ps-ring-box {
          position: relative;
          width: 158px;
          height: 158px;
          margin: 12px auto 14px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .ps-ring-aura {
          position: absolute;
          inset: 16px;
          border-radius: 9999px;
          background: radial-gradient(circle, var(--accent-soft) 0%, transparent 72%);
          pointer-events: none;
        }
        .ps-ring-center {
          position: relative;
          text-align: center;
        }
        .ps-ring-time {
          font-size: 32px;
          font-weight: 700;
          letter-spacing: -0.04em;
        }
        .ps-ring-lbl {
          font-size: 10px;
          color: var(--accent);
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          margin-top: 2px;
        }
        .ps-focus-btns {
          display: flex;
          gap: 8px;
          justify-content: center;
        }
        .ps-focus-main {
          flex: 1;
          padding: 10px;
          border-radius: 9999px;
          border: 1px solid rgba(255, 255, 255, 0.16);
          background: var(--gradient-accent);
          color: #ffffff;
          font-size: 12.5px;
          font-weight: 700;
          cursor: pointer;
          box-shadow: 0 8px 20px -8px var(--accent-glow);
        }
        .ps-focus-reset {
          padding: 10px 15px;
          border-radius: 9999px;
          border: 1px solid var(--border-strong);
          background: var(--card-glass);
          color: var(--text-secondary);
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
        }
        /* Sleep */
        .ps-wake-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          background: var(--card-glass);
          border: 1px solid var(--border-strong);
          box-shadow: inset 0 1px 0 var(--rim);
          border-radius: 16px;
          padding: 8px 11px;
          margin-bottom: 9px;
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
        .ps-step:hover {
          border-color: var(--accent);
        }
        .ps-cycles {
          display: flex;
          flex-direction: column;
          gap: 6px;
          margin-bottom: 9px;
        }
        .ps-cycle-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 8px 11px;
          border-radius: 12px;
          border: 1px solid var(--border);
          background: var(--card-glass);
          font-size: 11.5px;
        }
        .ps-cycle-row.opt {
          border-color: color-mix(in srgb, var(--success) 48%, var(--border));
          background: linear-gradient(90deg, color-mix(in srgb, var(--success) 10%, transparent), var(--card-glass));
        }
        .ps-sounds {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 6px;
        }
        .ps-sound {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 5px;
          padding: 7px 6px;
          border-radius: 12px;
          border: 1px solid var(--border);
          background: var(--card-glass);
          color: var(--text-secondary);
          font-size: 10.5px;
          font-weight: 600;
          cursor: pointer;
          transition: all 160ms ease;
        }
        .ps-sound.active {
          border-color: var(--accent);
          background: var(--accent-soft);
          color: var(--text);
        }
        .ps-eq {
          display: inline-flex;
          align-items: flex-end;
          gap: 2px;
          height: 10px;
        }
        .ps-eq span {
          width: 2px;
          height: 100%;
          border-radius: 2px;
          background: var(--accent);
          transform-origin: bottom;
          animation: bdaEqBar 0.85s ease-in-out infinite;
        }
        .ps-eq span:nth-child(2) { animation-delay: 0.18s; }
        .ps-eq span:nth-child(3) { animation-delay: 0.34s; }
        /* Mini floating bottom glass dock matching app _layout.jsx */
        .ps-dock {
          margin: 6px 14px 10px;
          padding: 6px 10px;
          border-radius: 9999px;
          border: 1px solid var(--border-strong);
          background: var(--header-bg);
          box-shadow: inset 0 1px 0 var(--rim), 0 12px 24px -10px rgba(0, 0, 0, 0.72);
          backdrop-filter: blur(18px);
          -webkit-backdrop-filter: blur(18px);
          display: flex;
          align-items: center;
          justify-content: space-around;
        }
        .ps-dock-btn {
          position: relative;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 2px;
          padding: 4px 10px;
          border-radius: 9999px;
          border: none;
          background: transparent;
          color: var(--text-muted);
          cursor: pointer;
          transition: color 180ms ease, background 180ms ease;
        }
        .ps-dock-btn.active {
          color: var(--accent);
          background: var(--accent-soft);
        }
        .ps-dock-dot {
          width: 4px;
          height: 4px;
          border-radius: 9999px;
          background: var(--accent);
          box-shadow: 0 0 8px var(--accent-glow);
          opacity: 0;
          transition: opacity 180ms ease;
        }
        .ps-dock-btn.active .ps-dock-dot {
          opacity: 1;
        }
        /* Ringing Overlay */
        .ps-ring-overlay {
          position: absolute;
          inset: 0;
          z-index: 20;
          background:
            radial-gradient(circle at 50% 44%, color-mix(in srgb, var(--accent) 34%, transparent), transparent 62%),
            radial-gradient(circle at 50% 60%, color-mix(in srgb, var(--accent-2) 22%, transparent), transparent 72%),
            var(--ring-bg);
          color: #ffffff;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: space-between;
          padding: 44px 18px 24px;
        }
        .ps-halo {
          position: relative;
          width: 102px;
          height: 102px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .ps-halo-ring {
          position: absolute;
          inset: 6px;
          border-radius: 9999px;
          border: 1.5px solid var(--accent);
          animation: bdaRingPulse 2.1s ease-out infinite;
        }
        .ps-halo-core {
          width: 58px;
          height: 58px;
          border-radius: 9999px;
          background: var(--gradient-accent);
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.3), 0 0 36px -4px var(--accent-glow);
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
        }
        /* Floating glass badges */
        .ps-float-a,
        .ps-float-b {
          position: absolute;
          display: inline-flex;
          align-items: center;
          gap: 7px;
          padding: 8px 13px;
          border-radius: 9999px;
          font-size: 11.5px;
          font-weight: 700;
          border: 1px solid var(--border-strong);
          background: var(--card-glass);
          box-shadow: inset 0 1px 0 var(--rim), 0 16px 36px -14px rgba(0, 0, 0, 0.65);
          backdrop-filter: blur(18px);
          -webkit-backdrop-filter: blur(18px);
          color: var(--text);
          white-space: nowrap;
          pointer-events: none;
        }
        .ps-float-a {
          top: 84px;
          right: -54px;
          border-color: color-mix(in srgb, var(--accent) 44%, var(--border-strong));
        }
        .ps-float-b {
          bottom: 72px;
          left: -54px;
          border-color: color-mix(in srgb, var(--success) 44%, var(--border-strong));
        }
        @media (max-width: 1020px) {
          .ps-float-a { right: -10px; top: 68px; }
          .ps-float-b { left: -10px; bottom: 52px; }
        }
        @media (max-width: 520px) {
          .ps-float-a, .ps-float-b { display: none; }
        }
        @media (max-width: 375px) {
          .ps-wrap { max-width: 312px; }
          .ps-key { height: 37px; }
          .ps-time { font-size: 24px; }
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

      <div className="ps-chassis-wrap">
        <span className="ps-side-btn v1" aria-hidden="true" />
        <span className="ps-side-btn v2" aria-hidden="true" />
        <span className="ps-side-btn pwr" aria-hidden="true" />

        <div className="ps-chassis">
          <div className="ps-screen">
            <div className="ps-status">
              <span className="tabular-nums">{nowText}</span>
              <div className="ps-island" aria-hidden="true">
                <span className="ps-island-dot" />
                <span className="ps-island-cam" />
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
                    <span className="ps-clock-chip tabular-nums">Next 6h 12m</span>
                  </div>
                  <div className="ps-alarm-list">
                    {alarms.map((a) => (
                      <div key={a.id} className={`ps-alarm-card ${a.enabled ? 'on' : 'off'}`}>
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
                      <div className="ps-sub">Solve to dismiss alarm</div>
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
                    <div className="ps-ring-aura" aria-hidden="true" />
                    <svg width="158" height="158" viewBox="0 0 158 158" style={{ position: 'absolute', inset: 0 }}>
                      <defs>
                        <linearGradient id="mornixSimRing" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="var(--accent)" />
                          <stop offset="100%" stopColor="var(--accent-2)" />
                        </linearGradient>
                      </defs>
                      <circle cx="79" cy="79" r={r} fill="none" stroke="var(--border-strong)" strokeWidth="7" />
                      <circle
                        cx="79"
                        cy="79"
                        r={r}
                        fill="none"
                        stroke="url(#mornixSimRing)"
                        strokeWidth="7"
                        strokeLinecap="round"
                        strokeDasharray={c}
                        strokeDashoffset={offset}
                        transform="rotate(-90 79 79)"
                        style={{ transition: 'stroke-dashoffset 400ms linear' }}
                      />
                    </svg>
                    <div className="ps-ring-center">
                      <div className="ps-ring-time tabular-nums">{formatClock(focusSecs)}</div>
                      <div className="ps-ring-lbl">{focusRunning ? 'Deep Focus' : 'Ready'}</div>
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
                      <div className="ps-sub">90-min cycle arc</div>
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
                      <div style={{ fontSize: 9, color: 'var(--text-muted)', fontWeight: 700, letterSpacing: '0.1em' }}>
                        WAKE TARGET
                      </div>
                      <div className="tabular-nums" style={{ fontSize: 17, fontWeight: 700 }}>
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
                  <svg viewBox="0 0 240 44" style={{ width: '100%', height: 36, marginBottom: 6 }} aria-hidden="true">
                    <defs>
                      <linearGradient id="mornixTwilight" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="var(--accent-2)" stopOpacity="0.35" />
                        <stop offset="50%" stopColor="var(--accent)" />
                        <stop offset="100%" stopColor="var(--secondary)" />
                      </linearGradient>
                    </defs>
                    <path d="M 14 38 Q 120 -6 226 38" fill="none" stroke="var(--border-strong)" strokeWidth="4" strokeLinecap="round" />
                    <path d="M 14 38 Q 120 -6 226 38" fill="none" stroke="url(#mornixTwilight)" strokeWidth="4" strokeLinecap="round" />
                    <circle cx="226" cy="38" r="5" fill="var(--secondary)" />
                  </svg>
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
                  <div style={{ fontSize: 9.5, color: 'var(--text-muted)', fontWeight: 700, letterSpacing: '0.08em', marginBottom: 5 }}>
                    AMBIENT SOUNDS {soundPlaying ? '· PLAYING' : ''}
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
                          {active && soundPlaying && (
                            <span className="ps-eq" aria-hidden="true">
                              <span />
                              <span />
                              <span />
                            </span>
                          )}
                          <span>{s}</span>
                        </button>
                      )
                    })}
                  </div>
                </>
              )}
            </div>

            {/* Floating mini bottom glass dock matching app _layout.jsx */}
            <div className="ps-dock" aria-label="App simulator dock">
              <button type="button" className={`ps-dock-btn ${tab === 'alarms' ? 'active' : ''}`} onClick={() => setTab('alarms')} aria-label="Alarms tab">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                  <circle cx="12" cy="13" r="8" /><path d="M12 9v4l2.5 2.5" /><path d="M5 3 2 6m20 0-3-3" />
                </svg>
                <span className="ps-dock-dot" />
              </button>
              <button type="button" className={`ps-dock-btn ${tab === 'challenge' ? 'active' : ''}`} onClick={() => setTab('challenge')} aria-label="Math challenge tab">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                  <rect x="4" y="4" width="16" height="16" rx="3" /><path d="M9 12h6M12 9v6" />
                </svg>
                <span className="ps-dock-dot" />
              </button>
              <button type="button" className={`ps-dock-btn ${tab === 'focus' ? 'active' : ''}`} onClick={() => setTab('focus')} aria-label="Focus tab">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                  <circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="4" />
                </svg>
                <span className="ps-dock-dot" />
              </button>
              <button type="button" className={`ps-dock-btn ${tab === 'sleep' ? 'active' : ''}`} onClick={() => setTab('sleep')} aria-label="Sleep tab">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                </svg>
                <span className="ps-dock-dot" />
              </button>
            </div>

            {ringing && (
              <div className="ps-ring-overlay">
                <div style={{ fontSize: 10.5, opacity: 0.78, letterSpacing: '0.1em', textTransform: 'uppercase', fontWeight: 700, color: 'var(--secondary)' }}>
                  Challenge Required
                </div>
                <div style={{ textAlign: 'center' }}>
                  <div className="ps-halo" style={{ margin: '0 auto 14px' }}>
                    <span className="ps-halo-ring" />
                    <span className="ps-halo-ring" style={{ animationDelay: '0.8s', borderColor: 'var(--accent-2)' }} />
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
                  <div style={{ fontSize: 13.5, opacity: 0.85, marginTop: 8, fontWeight: 500 }}>Morning Wake</div>
                </div>
                <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <button
                    type="button"
                    onClick={() => {
                      setRinging(false)
                      setTab('challenge')
                      setProblem(makeProblem())
                    }}
                    className="ps-ring-preview-btn"
                    style={{ marginTop: 0, padding: 11 }}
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
                      border: '1px solid rgba(204, 220, 255, 0.22)',
                      background: 'rgba(255, 255, 255, 0.06)',
                      color: '#F1F5FC',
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
      </div>

      <div className="ps-float-a bda-float" aria-hidden="true">
        <span style={{ width: 7, height: 7, borderRadius: 9999, background: 'var(--accent)', boxShadow: '0 0 8px var(--accent-glow)' }} />
        6 Wake Challenges
      </div>
      <div className="ps-float-b bda-float" style={{ animationDelay: '2.6s' }} aria-hidden="true">
        <span style={{ width: 7, height: 7, borderRadius: 9999, background: 'var(--success)', boxShadow: '0 0 8px rgba(76, 195, 155, 0.6)' }} />
        100% Offline-First
      </div>
    </div>
  )
}
