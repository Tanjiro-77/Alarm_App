'use client'

import React, { useEffect, useState } from 'react'

export const APP_THEMES = [
  { id: 'obsidian', label: 'Celestial Indigo', short: 'Indigo', bg: '#0B0E17', accent: '#5B8DEF', end: '#8B7EF8' },
  { id: 'midnight', label: 'Ocean Sapphire', short: 'Sapphire', bg: '#090D16', accent: '#4F9CF9', end: '#38BDF8' },
  { id: 'dusk', label: 'Nebula Violet', short: 'Violet', bg: '#0E0B17', accent: '#8B7EF8', end: '#C084FC' },
  { id: 'graphite', label: 'Graphite Amber', short: 'Amber', bg: '#0E0C0B', accent: '#E8A44A', end: '#F27D52' },
  { id: 'crimson', label: 'Alarmy Crimson', short: 'Crimson', bg: '#0C0B10', accent: '#E84D6B', end: '#F08A5D' },
  { id: 'daylight', label: 'Studio Daylight', short: 'Daylight', bg: '#F0F2F7', accent: '#4F73DF', end: '#7C6CE8' },
] as const

export type ThemeId = (typeof APP_THEMES)[number]['id']

const THEME_STORAGE_KEY = 'bda-web-theme'

export default function ThemeSwitcher({ compact = false }: { compact?: boolean }) {
  const [themeId, setThemeId] = useState<ThemeId>('obsidian')

  useEffect(() => {
    const syncFromDom = () => {
      try {
        const saved = window.localStorage.getItem(THEME_STORAGE_KEY) as ThemeId | null
        if (saved && APP_THEMES.some((t) => t.id === saved)) {
          setThemeId(saved)
          document.documentElement.dataset.theme = saved
          return
        }
        const attr = document.documentElement.dataset.theme as ThemeId | undefined
        if (attr && APP_THEMES.some((t) => t.id === attr)) {
          setThemeId(attr)
        }
      } catch {
        // ignore storage access errors
      }
    }

    syncFromDom()
    const onThemeChange = (e: Event) => {
      const next = (e as CustomEvent<ThemeId>).detail
      if (next && APP_THEMES.some((t) => t.id === next)) setThemeId(next)
    }
    window.addEventListener('mornix-theme-change', onThemeChange)
    return () => window.removeEventListener('mornix-theme-change', onThemeChange)
  }, [])

  const applyTheme = (id: ThemeId) => {
    setThemeId(id)
    document.documentElement.dataset.theme = id
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, id)
    } catch {
      // ignore
    }
    window.dispatchEvent(new CustomEvent('mornix-theme-change', { detail: id }))
  }

  return (
    <div
      className={compact ? 'bts-compact' : 'bts-full'}
      role="group"
      aria-label="Choose app theme"
    >
      <style>{`
        .bts-compact {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 5px 9px;
          border-radius: 9999px;
          border: 1px solid var(--border-refract);
          border-top-color: var(--rim-strong);
          background: var(--glass-sheen), var(--card-glass-elevated);
          box-shadow:
            inset 0 1px 0 var(--rim-strong),
            var(--glass-inner-shadow),
            0 8px 20px -12px rgba(2, 5, 14, 0.48);
          backdrop-filter: blur(18px) saturate(155%);
          -webkit-backdrop-filter: blur(18px) saturate(155%);
        }
        [data-theme="daylight"] .bts-compact {
          box-shadow:
            inset 0 1px 0 var(--rim-strong),
            var(--glass-inner-shadow),
            0 8px 18px -12px rgba(15, 23, 42, 0.16);
        }
        .bts-dot {
          width: 17px;
          height: 17px;
          border-radius: 9999px;
          border: 2px solid transparent;
          cursor: pointer;
          padding: 0;
          position: relative;
          flex-shrink: 0;
          box-shadow:
            inset 0 1px 1px rgba(255, 255, 255, 0.45),
            inset 0 -1px 1px rgba(0, 0, 0, 0.24);
          transition:
            transform 180ms cubic-bezier(0.22, 1, 0.36, 1),
            border-color 160ms ease,
            box-shadow 180ms ease;
        }
        .bts-dot:hover {
          transform: scale(1.18);
        }
        .bts-dot.active {
          border-color: var(--text);
          transform: scale(1.16);
          box-shadow:
            inset 0 1px 1px rgba(255, 255, 255, 0.55),
            0 0 0 2px var(--accent-soft),
            0 0 14px var(--accent-glow);
        }
        .bts-full {
          display: flex;
          flex-wrap: wrap;
          justify-content: center;
          gap: 10px;
        }
        .bts-pill {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          padding: 10px 18px;
          border-radius: 9999px;
          border: 1px solid var(--border-refract);
          border-top-color: var(--rim-strong);
          background: var(--glass-sheen), var(--card-glass-elevated);
          box-shadow:
            inset 0 1px 0 var(--rim-strong),
            var(--glass-inner-shadow),
            0 10px 24px -16px rgba(2, 5, 14, 0.46);
          backdrop-filter: blur(18px) saturate(155%);
          -webkit-backdrop-filter: blur(18px) saturate(155%);
          color: var(--text-secondary);
          font-size: 13.5px;
          font-weight: 600;
          cursor: pointer;
          transition:
            transform 200ms cubic-bezier(0.22, 1, 0.36, 1),
            border-color 180ms ease,
            color 180ms ease,
            background 180ms ease,
            box-shadow 180ms ease;
        }
        [data-theme="daylight"] .bts-pill {
          box-shadow:
            inset 0 1px 0 var(--rim-strong),
            var(--glass-inner-shadow),
            0 10px 22px -16px rgba(15, 23, 42, 0.16);
        }
        .bts-pill:hover {
          transform: translateY(-2px);
          color: var(--text);
          border-color: color-mix(in srgb, var(--accent) 54%, var(--border-refract));
          border-top-color: var(--rim-strong);
          box-shadow:
            inset 0 1px 0 var(--rim-strong),
            var(--glass-inner-shadow),
            0 14px 30px -16px var(--accent-glow);
        }
        .bts-pill.active {
          color: var(--text);
          border-color: color-mix(in srgb, var(--accent) 68%, var(--rim-strong));
          border-top-color: var(--rim-strong);
          background: var(--glass-sheen), var(--accent-soft);
          box-shadow:
            inset 0 1px 0 var(--rim-strong),
            var(--glass-inner-shadow),
            0 12px 28px -12px var(--accent-glow);
        }
        .bts-swatch {
          display: inline-flex;
          align-items: center;
        }
        .bts-swatch span {
          width: 15px;
          height: 15px;
          border-radius: 9999px;
          border: 1.5px solid color-mix(in srgb, var(--text) 22%, rgba(255, 255, 255, 0.25));
          box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.35);
        }
        .bts-swatch span + span {
          margin-left: -6px;
        }
        @supports not (backdrop-filter: blur(1px)) {
          .bts-compact,
          .bts-pill {
            background: var(--card);
          }
        }
        @media (max-width: 480px) {
          .bts-pill {
            padding: 8px 13px;
            font-size: 12.5px;
            gap: 8px;
          }
        }
      `}</style>

      {APP_THEMES.map((t) => {
        const active = themeId === t.id
        if (compact) {
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => applyTheme(t.id)}
              title={t.label}
              aria-label={`Switch theme to ${t.label}`}
              aria-pressed={active}
              className={`bts-dot ${active ? 'active' : ''}`}
              style={{
                background: `linear-gradient(135deg, ${t.accent} 0%, ${t.end} 100%)`,
              }}
            />
          )
        }
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => applyTheme(t.id)}
            aria-pressed={active}
            className={`bts-pill ${active ? 'active' : ''}`}
          >
            <span className="bts-swatch" aria-hidden="true">
              <span style={{ background: t.bg }} />
              <span style={{ background: `linear-gradient(135deg, ${t.accent}, ${t.end})` }} />
            </span>
            {t.label}
          </button>
        )
      })}
    </div>
  )
}
