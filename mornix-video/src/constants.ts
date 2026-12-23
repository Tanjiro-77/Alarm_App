import { z } from 'zod';

/**
 * Video canvas & timing configuration (1920x1080 @ 60 fps, 40s = 2,400 frames)
 * Strictly visual-only (silent): NO <Audio>, NO speech captions/subtitles.
 * Designed for easy timing tweaks before rendering to MP4 for Filmora.
 */
export const VIDEO_CONFIG = {
  width: 1920,
  height: 1080,
  fps: 60,
  durationInSeconds: 40,
  durationInFrames: 40 * 60, // 2,400 frames
  transitionFrames: 28, // ~0.47s ultra-smooth overlapping transitions
} as const;

/**
 * Central scene timeline table (frames at 60 fps).
 * Tweak `durationInFrames` values here to adjust pacing effortlessly.
 */
export const SCENES = {
  hook: {
    id: 'Scene1-Hook',
    from: 0, // 0s
    durationInFrames: 5 * 60, // 300 frames (0s – 5s)
  },
  smartAlarms: {
    id: 'Scene2-SmartAlarms',
    from: 5 * 60, // 300 (5s)
    durationInFrames: 9 * 60, // 540 frames (5s – 14s)
  },
  focusSleep: {
    id: 'Scene3-FocusSleep',
    from: 14 * 60, // 840 (14s)
    durationInFrames: 9 * 60, // 540 frames (14s – 23s)
  },
  aboutDeveloper: {
    id: 'Scene4-AboutDeveloper',
    from: 23 * 60, // 1380 (23s)
    durationInFrames: 10 * 60, // 600 frames (23s – 33s)
  },
  outro: {
    id: 'Scene5-Outro',
    from: 33 * 60, // 1980 (33s)
    durationInFrames: 7 * 60, // 420 frames (33s – 40s, holds final 1.5s cleanly)
  },
} as const;

/**
 * Tuned spring presets for Apple-keynote fluid, non-robotic motion (60 fps)
 */
export const SPRINGS = {
  snappy: { damping: 16, stiffness: 190, mass: 0.85 },
  smooth: { damping: 20, stiffness: 120, mass: 1.0 },
  dramatic: { damping: 22, stiffness: 95, mass: 1.15 },
  bouncy: { damping: 12, stiffness: 180, mass: 0.8 },
} as const;

/**
 * "Obsidian Sunrise" design palette
 */
export const COLORS = {
  obsidian: '#07070A',
  obsidianElevated: '#0E0E15',
  surface: 'rgba(255, 255, 255, 0.04)',
  surfaceStrong: 'rgba(255, 255, 255, 0.07)',
  border: 'rgba(255, 255, 255, 0.10)',
  borderBright: 'rgba(255, 179, 71, 0.35)',

  sunriseOrange: '#FF6B00',
  sunriseAmber: '#FFB347',
  sunriseGold: '#FFD66B',
  sunriseEmber: '#D9480F',

  coolSlate: '#6366F1',
  coolCyan: '#38BDF8',
  emerald: '#10B981',

  textPrimary: '#F8FAFC',
  textSecondary: '#A8B0C2',
  textMuted: '#687084',
} as const;

/**
 * Zod schema so copy, colors, and screenshot mode can be tweaked live in Remotion Studio
 */
export const mornixLaunchSchema = z.object({
  brandName: z.string(),
  versionLabel: z.string(),

  // Scene 1: Hook
  hookLineTop: z.string(),
  hookLineBottom: z.string(),

  // Scene 2: Smart Alarms
  alarmsEyebrow: z.string(),
  alarmsHeading: z.string(),
  useScreenImage: z.boolean(),
  alarmBadges: z.array(
    z.object({
      title: z.string(),
      meta: z.string(),
      icon: z.enum(['challenge', 'safety', 'nap', 'nightstand']),
      accent: z.string(),
    }),
  ),

  // Scene 3: Focus & Sleep
  focusEyebrow: z.string(),
  focusHeading: z.string(),
  focusPresets: z.array(z.string()),
  ambientTracks: z.array(z.string()),

  // Scene 4: About Developer
  devEyebrow: z.string(),
  devName: z.string(),
  devSubtitle: z.string(),
  devTagline: z.string(),
  techStack: z.array(z.string()),

  // Scene 5: Outro
  outroHeadline: z.string(),
  ctaText: z.string(),

  // Theme
  backgroundColor: z.string(),
  primaryColor: z.string(),
  accentColor: z.string(),
});

export type MornixLaunchProps = z.infer<typeof mornixLaunchSchema>;

/**
 * Default launch video configuration & copy
 */
export const defaultProps: MornixLaunchProps = {
  brandName: 'Mornix',
  versionLabel: 'v1.0.0',

  hookLineTop: 'STILL HITTING',
  hookLineBottom: 'SNOOZE?',

  alarmsEyebrow: 'SMART ALARMS',
  alarmsHeading: 'Wake Up. Actually.',
  useScreenImage: false, // Set true after placing public/screen-alarm.png
  alarmBadges: [
    {
      title: 'Wake-Up Challenges',
      meta: 'Math · QR · NFC · Shake',
      icon: 'challenge',
      accent: COLORS.sunriseOrange,
    },
    {
      title: 'Safety Snooze',
      meta: 'Auto re-ring safeguard',
      icon: 'safety',
      accent: COLORS.sunriseAmber,
    },
    {
      title: 'Power Nap',
      meta: 'One-tap recovery',
      icon: 'nap',
      accent: COLORS.coolCyan,
    },
    {
      title: 'Nightstand Mode',
      meta: 'Dim OLED bedside clock',
      icon: 'nightstand',
      accent: COLORS.coolSlate,
    },
  ],

  focusEyebrow: 'FOCUS & SLEEP',
  focusHeading: 'Flow Deeper. Rest Better.',
  focusPresets: ['Deep 50/10', 'Focus 25/5', 'Sprint 15/3'],
  ambientTracks: ['Rain', 'Ocean', 'Forest', 'Pink Noise'],

  devEyebrow: 'BUILT BY',
  devName: 'Arnav Khari',
  devSubtitle: 'Creator & Developer of Mornix',
  devTagline: '100% Offline-First. Built for Better Mornings.',
  techStack: ['React Native', 'Expo', 'TypeScript', 'Next.js'],

  outroHeadline: 'Own Your Morning.',
  ctaText: 'Download Mornix v1.0.0',

  backgroundColor: COLORS.obsidian,
  primaryColor: COLORS.sunriseOrange,
  accentColor: COLORS.sunriseAmber,
};

/**
 * Sleep statistics dataset (hours per night, Mon–Sun)
 */
export const SLEEP_STATS_DATA = [
  { day: 'M', hours: 7.4 },
  { day: 'T', hours: 7.8 },
  { day: 'W', hours: 8.1 },
  { day: 'T', hours: 7.6 },
  { day: 'F', hours: 8.4 },
  { day: 'S', hours: 8.8 },
  { day: 'S', hours: 8.2 },
] as const;

/**
 * Coded dark-mode Mornix alarms displayed inside PhoneMockup when screen-alarm.png is absent
 */
export const MOCKUP_ALARMS = [
  { time: '06:30', period: 'AM', label: 'Morning Routine', tag: 'Math · Weekdays', active: true },
  { time: '07:15', period: 'AM', label: 'Safety Backup', tag: 'Shake · Every day', active: true },
  { time: '09:00', period: 'AM', label: 'Weekend Rest', tag: 'Sunrise · Sat, Sun', active: false },
  { time: '02:00', period: 'PM', label: 'Power Nap', tag: '20 min · One-time', active: true },
] as const;
