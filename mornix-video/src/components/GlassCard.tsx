import React from 'react';
import { COLORS } from '../constants';

interface GlassCardProps {
  children: React.ReactNode;
  style?: React.CSSProperties;
  accentColor?: string;
  glow?: number; // 0..1
  borderRadius?: number;
}

/**
 * Obsidian Sunrise glassmorphism card with top specular bevel,
 * backdrop blur, and optional sunrise glow rim.
 */
export const GlassCard: React.FC<GlassCardProps> = ({
  children,
  style,
  accentColor = COLORS.sunriseAmber,
  glow = 0.25,
  borderRadius = 28,
}) => {
  const clampedGlow = Math.max(0, Math.min(1, glow));
  const borderAlpha = Math.round((0.1 + clampedGlow * 0.28) * 255)
    .toString(16)
    .padStart(2, '0');
  const shadowAlpha = Math.round(clampedGlow * 0.34 * 255)
    .toString(16)
    .padStart(2, '0');

  return (
    <div
      style={{
        position: 'relative',
        borderRadius,
        background:
          'linear-gradient(155deg, rgba(255,255,255,0.06) 0%, rgba(14,14,22,0.82) 55%, rgba(10,10,16,0.92) 100%)',
        border: `1px solid ${clampedGlow > 0.12 ? `${accentColor}${borderAlpha}` : COLORS.border}`,
        boxShadow: `
          0 28px 72px rgba(0, 0, 0, 0.58),
          inset 0 1px 0 rgba(255, 255, 255, ${0.12 + clampedGlow * 0.12}),
          0 0 ${Math.round(52 * clampedGlow)}px ${accentColor}${shadowAlpha}
        `,
        backdropFilter: 'blur(26px)',
        WebkitBackdropFilter: 'blur(26px)',
        overflow: 'hidden',
        ...style,
      }}
    >
      {/* Subtle top-edge ambient glow wash */}
      <div
        style={{
          position: 'absolute',
          top: -90,
          left: '50%',
          transform: 'translateX(-50%)',
          width: '88%',
          height: 180,
          background: `radial-gradient(ellipse, ${accentColor}${Math.round(
            (0.1 + clampedGlow * 0.22) * 255,
          )
            .toString(16)
            .padStart(2, '0')} 0%, transparent 70%)`,
          pointerEvents: 'none',
        }}
      />
      <div style={{ position: 'relative', width: '100%', height: '100%' }}>
        {children}
      </div>
    </div>
  );
};
