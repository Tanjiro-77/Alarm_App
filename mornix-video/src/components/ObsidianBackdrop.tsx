import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { COLORS } from '../constants';
import { GlowOrb } from './GlowOrb';

interface ObsidianBackdropProps {
  backgroundColor?: string;
  primaryColor?: string;
  accentColor?: string;
  mood?: 'default' | 'dramatic' | 'spotlight' | 'finale';
}

/**
 * Deterministic floating dust particles (zero Math.random for frame purity).
 */
const PARTICLES = Array.from({ length: 30 }, (_, i) => ({
  id: i,
  x: (i * 37.3 + 11) % 100,
  y: (i * 53.7 + 7) % 100,
  size: 1.5 + (i % 3) * 1.15,
  speedX: 0.012 + (i % 4) * 0.004,
  speedY: 0.016 + (i % 5) * 0.005,
  phase: i * 1.15,
  warm: i % 4 !== 0,
}));

export const ObsidianBackdrop: React.FC<ObsidianBackdropProps> = ({
  backgroundColor = COLORS.obsidian,
  primaryColor = COLORS.sunriseOrange,
  accentColor = COLORS.sunriseAmber,
  mood = 'default',
}) => {
  const frame = useCurrentFrame();

  const orbBoost =
    mood === 'finale' ? 1.25 : mood === 'spotlight' ? 1.15 : mood === 'dramatic' ? 0.95 : 1;

  // Gentle dot-grid parallax motion
  const gridOffsetX = (frame * 0.16) % 48;
  const gridOffsetY = (frame * 0.1) % 48;

  return (
    <AbsoluteFill style={{ backgroundColor, overflow: 'hidden' }}>
      {/* Layered sunrise-amber & orange ambient glow orbs */}
      <GlowOrb
        color={primaryColor}
        size={mood === 'finale' ? 1150 : 960}
        left={mood === 'spotlight' ? '30%' : mood === 'finale' ? '50%' : '22%'}
        top={mood === 'spotlight' ? '48%' : mood === 'finale' ? '44%' : '24%'}
        opacity={0.2 * orbBoost}
        blur={120}
        driftX={42}
        driftY={28}
        driftSpeed={0.009}
        phase={0.4}
      />
      <GlowOrb
        color={accentColor}
        size={880}
        left={mood === 'spotlight' ? '74%' : '80%'}
        top={mood === 'spotlight' ? '28%' : '76%'}
        opacity={0.14 * orbBoost}
        blur={130}
        driftX={38}
        driftY={30}
        driftSpeed={0.007}
        phase={2.2}
      />
      {mood === 'spotlight' && (
        <GlowOrb
          color={COLORS.sunriseGold}
          size={720}
          left="50%"
          top="12%"
          opacity={0.13}
          blur={115}
          driftX={26}
          driftY={18}
          driftSpeed={0.006}
          phase={1.1}
        />
      )}
      {mood === 'default' && (
        <GlowOrb
          color={COLORS.coolSlate}
          size={760}
          left="78%"
          top="22%"
          opacity={0.09}
          blur={130}
          driftX={32}
          driftY={24}
          driftSpeed={0.006}
          phase={3.8}
        />
      )}

      {/* Subtle moving dot-grid depth layer */}
      <div
        style={{
          position: 'absolute',
          inset: -48,
          backgroundImage:
            'radial-gradient(rgba(255,255,255,0.14) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
          backgroundPosition: `${gridOffsetX}px ${gridOffsetY}px`,
          opacity: mood === 'dramatic' ? 0.36 : 0.28,
          maskImage:
            'radial-gradient(ellipse 78% 72% at 50% 50%, rgba(0,0,0,1) 18%, rgba(0,0,0,0.22) 68%, transparent 100%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 78% 72% at 50% 50%, rgba(0,0,0,1) 18%, rgba(0,0,0,0.22) 68%, transparent 100%)',
          pointerEvents: 'none',
        }}
      />

      {/* Deterministic luminous floating dust motes */}
      {PARTICLES.map((p) => {
        const px = (p.x + frame * p.speedX) % 100;
        const py = (p.y - frame * p.speedY + 200) % 100;
        const alpha = interpolate(
          Math.sin(frame * 0.025 + p.phase),
          [-1, 1],
          [0.08, 0.38],
        );
        return (
          <div
            key={p.id}
            style={{
              position: 'absolute',
              left: `${px}%`,
              top: `${py}%`,
              width: p.size,
              height: p.size,
              borderRadius: '50%',
              backgroundColor: p.warm ? accentColor : '#CBD5E1',
              opacity: alpha,
              boxShadow: p.warm ? `0 0 ${p.size * 5}px ${primaryColor}99` : undefined,
              pointerEvents: 'none',
            }}
          />
        );
      })}

      {/* Deep obsidian cinematic edge vignette */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(ellipse 84% 84% at 50% 50%, transparent 40%, rgba(3,3,6,0.78) 100%)',
          pointerEvents: 'none',
        }}
      />
    </AbsoluteFill>
  );
};
