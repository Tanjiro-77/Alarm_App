import React from 'react';

interface IconProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
}

export const PuzzleChallengeIcon: React.FC<IconProps> = ({
  size = 24,
  color = 'currentColor',
  strokeWidth = 2,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <path
      d="M9 3.5h3.5a2 2 0 1 1 3 0H19v4a2 2 0 1 0 0 4v4h-3.5a2 2 0 1 1-3 0H9v-4a2 2 0 1 1 0-4v-4z"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
      fill={`${color}1F`}
    />
  </svg>
);

export const ShieldAlarmIcon: React.FC<IconProps> = ({
  size = 24,
  color = 'currentColor',
  strokeWidth = 2,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <path
      d="M12 2.5l7.5 3v5.75c0 4.6-3.1 8.85-7.5 10.25-4.4-1.4-7.5-5.65-7.5-10.25V5.5l7.5-3z"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
      fill={`${color}1F`}
    />
    <path
      d="M8.75 12.2l2.2 2.2 4.3-4.6"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const BoltNapIcon: React.FC<IconProps> = ({
  size = 24,
  color = 'currentColor',
  strokeWidth = 2,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <path
      d="M13 2.5L4.5 13.5h6.5l-1 8 8.5-11h-6.5l1-8z"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
      fill={`${color}20`}
    />
  </svg>
);

export const MoonStandIcon: React.FC<IconProps> = ({
  size = 24,
  color = 'currentColor',
  strokeWidth = 2,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <path
      d="M19.5 14.2A7.8 7.8 0 0 1 9.8 4.5a8.2 8.2 0 1 0 9.7 9.7z"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      fill={`${color}20`}
    />
  </svg>
);

export const AlarmBellIcon: React.FC<IconProps> = ({
  size = 20,
  color = 'currentColor',
  strokeWidth = 2,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <circle cx="12" cy="13" r="7.5" stroke={color} strokeWidth={strokeWidth} />
    <path
      d="M12 9v4l2.5 1.8M5 4.5L3 6.5M19 4.5l2 2"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
    />
  </svg>
);

export const TimerIcon: React.FC<IconProps> = ({
  size = 20,
  color = 'currentColor',
  strokeWidth = 2,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <circle cx="12" cy="13.5" r="7.5" stroke={color} strokeWidth={strokeWidth} />
    <path
      d="M9.5 3h5M12 3v3M12 10v3.5l2.5 1.5"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
    />
  </svg>
);

export const WavesIcon: React.FC<IconProps> = ({
  size = 22,
  color = 'currentColor',
  strokeWidth = 2,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <path
      d="M3 12c2-4 4-4 6 0s4 4 6 0 4-4 6 0M3 17c2-3 4-3 6 0s4 3 6 0 4-3 6 0"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
    />
  </svg>
);

export const BarChartIcon: React.FC<IconProps> = ({
  size = 22,
  color = 'currentColor',
  strokeWidth = 2,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <rect x="4" y="11" width="3.5" height="9" rx="1.2" fill={color} opacity="0.6" />
    <rect x="10.25" y="6" width="3.5" height="14" rx="1.2" fill={color} />
    <rect x="16.5" y="9" width="3.5" height="11" rx="1.2" fill={color} opacity="0.8" />
  </svg>
);

export const DownloadIcon: React.FC<IconProps> = ({
  size = 24,
  color = 'currentColor',
  strokeWidth = 2.4,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <path
      d="M12 4v11.5M7 11l5 5 5-5M5 19.5h14"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const OfflineWifiOffIcon: React.FC<IconProps> = ({
  size = 16,
  color = 'currentColor',
  strokeWidth = 2.2,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <path
      d="M2.5 12l3 3c3.6-3.6 9.4-3.6 13 0l3-3M6.5 16l2.5 2.5a4.2 4.2 0 0 1 6 0l2.5-2.5"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      opacity="0.45"
    />
    <path
      d="M4 4l16 16"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
    />
  </svg>
);
