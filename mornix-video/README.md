# Mornix v1.0.0 — Silent Launch Video (Obsidian Sunrise)

Agency-grade, **visual-only (silent)** Remotion launch video designed for adding voiceover and background music later in **Filmora**.

- **Resolution:** `1920×1080` (16:9)
- **Frame Rate:** `60 fps`
- **Duration:** `40 seconds` (`2,400 frames`)
- **Audio:** None (strictly zero `<Audio>` tags)
- **Captions/Subtitles:** None (minimal headlines, UI labels, and feature badges only)

## Timeline

| Scene | Time | Frames | File |
|---|---|---|---|
| 1 · Cinematic Hook | `0s – 5s` | `0 – 300` | `src/scenes/Hook.tsx` |
| 2 · Smart Alarms | `5s – 14s` | `300 – 840` | `src/scenes/SmartAlarms.tsx` |
| 3 · Focus & Sleep | `14s – 23s` | `840 – 1380` | `src/scenes/FocusSleep.tsx` |
| 4 · Meet the Developer | `23s – 33s` | `1380 – 1980` | `src/scenes/AboutDeveloper.tsx` |
| 5 · Grand Finale & CTA | `33s – 40s` | `1980 – 2400` | `src/scenes/Outro.tsx` |

## Public Assets

- `public/mornix-logo.png` — copied from `assets/logo.png`
- `public/developer-photo.png` — 1:1 cropped portrait generated from `assets/developer-photo.jpg`
- *(Optional)* `public/screen-alarm.png` — drop your real dark-mode app screenshot here and set `useScreenImage: true` in `src/constants.ts` (or in the Remotion Studio Props sidebar). When disabled/missing, `PhoneMockup.tsx` displays a sleek coded dark-mode Mornix Alarms UI fallback.

## Project Structure

```text
mornix-video/
├── public/
│   ├── mornix-logo.png
│   └── developer-photo.png
└── src/
    ├── index.ts
    ├── Root.tsx
    ├── MornixVideo.tsx
    ├── constants.ts             # All colors, copy, springs, & scene durationInFrames
    ├── fonts.ts                 # Inter & JetBrains Mono
    ├── components/
    │   ├── GlassCard.tsx
    │   ├── GlowOrb.tsx
    │   ├── Icons.tsx
    │   ├── ObsidianBackdrop.tsx
    │   ├── PhoneMockup.tsx
    │   └── SceneTransition.tsx
    └── scenes/
        ├── Hook.tsx
        ├── SmartAlarms.tsx
        ├── FocusSleep.tsx
        ├── AboutDeveloper.tsx
        └── Outro.tsx
```

## Commands

```bash
cd mornix-video
npm run dev      # Preview & tweak props live in Remotion Studio
npm run render   # Export 1080p @ 60fps MP4 to out/mornix-launch.mp4
```

*Tip (local Chrome):* Append `--browser-executable="C:\Program Files\Google\Chrome\Application\chrome.exe"` to `remotion render` / `remotion still` to reuse your installed Chrome.
