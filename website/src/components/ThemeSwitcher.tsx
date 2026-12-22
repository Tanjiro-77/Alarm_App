'use client'

import React, { useEffect, useState } from 'react'

export const APP_THEMES = [
  { id: 'obsidian', label: 'Obsidian', bg: '#090B10', accent: '#FF3B5C' },
  { id: 'midnight', label: 'Midnight', bg: '#070B14', accent: '#3B82F6' },
  { id: 'graphite', label: 'Graphite', bg: '#0B0A09', accent: '#F59E0B' },
  { id: 'daylight', label: 'Daylight', bg: '#F3F4F6', accent: '#E11D48' },
] as const

export type ThemeId = (typeof APP_THEMES)[number]['id']

export default function ThemeSwitcher({ compact = false }: { compact?: boolean }) {
  const [themeId, setThemeId] = useState<ThemeId>('obsidian')

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem('bda-web-theme') as ThemeId | null
      if (saved && APP_THEMES.some((t) => t.id === saved)) {
        setThemeId(saved)
        document.documentElement.dataset.theme = saved
      }
    } catch {
      // ignore storage access errors
    }
  }, [])

  const applyTheme = (id: ThemeId) => {
    setThemeId(id)
    document.documentElement.dataset.theme = id
    try {
      window.localStorage.setItem('bda-web-theme', id)
    } catch {
      // ignore
    }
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
          padding: 5px 8px;
          border-radius: 9999px;
          border: 1px solid var(--border-strong);
          background: color-mix(in srgb, var(--card) 75%, transparent);
          backdrop-filter: blur(10px);
        }
        .bts-dot {
          width: 18px;
          height: 18px;
          border-radius: 9999px;
          border: 2px solid transparent;
          cursor: pointer;
          padding: 0;
          position: relative;
          transition: transform 160ms ease, border-color 160ms ease, box-shadow 160ms ease;
        }
        .bts-dot:hover {
          transform: scale(1.16);
        }
        .bts-dot.active {
          border-color: var(--text);
          transform: scale(1.14);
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
          border: 1px solid var(--border-strong);
          background: var(--card);
          color: var(--text-secondary);
          font-size: 13.5px;
          font-weight: 600;
          cursor: pointer;
          transition: transform 180ms ease, border-color 180ms ease, color 180ms ease, background 180ms ease;
        }
        .bts-pill:hover {
          transform: translateY(-2px);
          color: var(--text);
          border-color: var(--accent);
        }
        .bts-pill.active {
          color: var(--text);
          border-color: var(--accent);
          background: var(--accent-soft);
        }
        .bts-swatch {
          display: inline-flex;
          align-items: center;
        }
        .bts-swatch span {
          width: 14px;
          height: 14px;
          border-radius: 9999px;
          border: 1px solid rgba(255, 255, 255, 0.25);
        }
        .bts-swatch span + span {
          margin-left: -5px;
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
                background: `linear-gradient(135deg, ${t.bg} 45%, ${t.accent} 55%)`,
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
              <span style={{ background: t.accent }} />
            </span>
            {t.label}
          </button>
        )
      })}
    </div>
  )
}
