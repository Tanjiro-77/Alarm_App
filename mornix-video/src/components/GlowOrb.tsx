import React from 'react';
import { useCurrentFrame } from 'remotion';

interface GlowOrbProps {
  color: string;
  size: number;
  left: string;
  top: string;
  opacity?: number;
  blur?: number;
  driftX?: number;
  driftY?: number;
  driftSpeed?: number;
  phase?: number;
  pulseScale?: number;
}

/**
 * Smoothly drifting radial sunrise-amber / ambient glow orb for Obsidian Sunrise depth.
 */
export const GlowOrb: React.FC<GlowOrbProps> = ({
  color,
  size,
  left,
  top,
  opacity = 0.28,
  blur = 110,
  driftX = 48,
  driftY = 34,
  driftSpeed = 0.008,
  phase = 0,
  pulseScale = 0.06,
}) => {
  const frame = useCurrentFrame();

  const x = Math.sin(frame * driftSpeed + phase) * driftX;
  const y = Math.cos(frame * driftSpeed * 0.85 + phase) * driftY;
  const scale = 1 + Math.sin(frame * driftSpeed * 1.4 + phase) * pulseScale;

  return (
    <div
      style={{
        position: 'absolute',
        left,
        top,
        width: size,
        height: size,
        borderRadius: '50%',
        transform: `translate(-50%, -50%) translate3d(${x}px, ${y}px, 0) scale(${scale})`,
        background: `radial-gradient(circle, ${color} 0%, ${color}40 36%, transparent 72%)`,
        opacity,
        filter: `blur(${blur}px)`,
        pointerEvents: 'none',
      }}
    />
  );
};
