import React from 'react';
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { DownloadIcon } from '../components/Icons';
import { ObsidianBackdrop } from '../components/ObsidianBackdrop';
import { SceneTransition } from '../components/SceneTransition';
import { COLORS, MornixLaunchProps, SPRINGS } from '../constants';
import { FONT_MONO, FONT_SANS } from '../fonts';

interface OutroProps {
  props: MornixLaunchProps;
  durationInFrames: number;
}

/**
 * Scene 5: Grand Finale & CTA (33s – 40s | Frames 1980–2400 @ 60 fps)
 * Zoom-out into Mornix sunrise-M logo with light-sweep effect,
 * headline "Own Your Morning.", glowing pulsing CTA button,
 * and a clean final 1.5s hold (frames 330–420) for Filmora handoff.
 */
export const Outro: React.FC<OutroProps> = ({ props, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Dramatic zoom-out landing cleanly on the Mornix sunrise-M logo
  const zoomOutSpring = spring({
    frame,
    fps,
    config: SPRINGS.dramatic,
  });
  const sceneScale = interpolate(zoomOutSpring, [0, 1], [1.46, 1]);

  const headlineSpring = spring({
    frame: frame - 36,
    fps,
    config: SPRINGS.smooth,
  });
  const ctaSpring = spring({
    frame: frame - 68,
    fps,
    config: SPRINGS.bouncy,
  });

  // Clean diagonal light sweep across logo icon
  const logoSweep = interpolate(frame % 220, [32, 136], [-130, 230], {
    easing: Easing.inOut(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Subtle CTA breathing pulse glow
  const ctaPulse = 1 + Math.sin(frame * 0.065) * 0.022;
  const glowPulse = 0.72 + Math.sin(frame * 0.055) * 0.28;

  // Shimmer across CTA button surface
  const ctaSweep = interpolate(frame % 180, [70, 152], [-140, 240], {
    easing: Easing.inOut(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill>
      <ObsidianBackdrop
        backgroundColor={props.backgroundColor}
        primaryColor={props.primaryColor}
        accentColor={props.accentColor}
        mood="finale"
      />

      <SceneTransition
        durationInFrames={durationInFrames}
        fadeInFrames={24}
        fadeOutFrames={0} // Clean crisp hold for the final 1.5s
        enterScale={1}
        exitScale={1}
        enterY={0}
        exitY={0}
      >
        <AbsoluteFill
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            transform: `scale(${sceneScale})`,
            transformOrigin: 'center center',
          }}
        >
          {/* Concentric sunrise horizon rings */}
          {[420, 680, 960].map((diameter, i) => (
            <div
              key={diameter}
              style={{
                position: 'absolute',
                width: diameter,
                height: diameter,
                borderRadius: '50%',
                border: `1px solid rgba(255, 195, 110, ${0.11 - i * 0.03})`,
                transform: `scale(${1 + Math.sin(frame * 0.02 + i) * 0.02})`,
                pointerEvents: 'none',
              }}
            />
          ))}

          {/* Mornix Sunrise-M Logo with Clean Light Sweep */}
          <div
            style={{
              position: 'relative',
              width: 212,
              height: 212,
              borderRadius: 54,
              overflow: 'hidden',
              marginBottom: 44,
              border: '1.5px solid rgba(255, 200, 115, 0.45)',
              backgroundColor: '#06070D',
              boxShadow: `
                0 34px 86px rgba(0,0,0,0.72),
                0 0 96px ${props.primaryColor}${Math.round(glowPulse * 110)
                  .toString(16)
                  .padStart(2, '0')},
                inset 0 1px 1px rgba(255,255,255,0.36)
              `,
            }}
          >
            <Img
              src={staticFile('mornix-logo.png')}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                transform: 'scale(1.06)',
              }}
            />
            <div
              style={{
                position: 'absolute',
                top: -40,
                bottom: -40,
                left: `${logoSweep}%`,
                width: 82,
                transform: 'skewX(-24deg)',
                background:
                  'linear-gradient(90deg, transparent, rgba(255,255,255,0.38), transparent)',
                pointerEvents: 'none',
              }}
            />
          </div>

          {/* Bold Finale Headline */}
          <div
            style={{
              opacity: headlineSpring,
              transform: `translateY(${interpolate(headlineSpring, [0, 1], [32, 0])}px)`,
              textAlign: 'center',
              marginBottom: 46,
            }}
          >
            <h1
              style={{
                margin: 0,
                fontFamily: FONT_SANS,
                fontSize: 94,
                fontWeight: 800,
                letterSpacing: '-0.04em',
                lineHeight: 1.02,
                background: `linear-gradient(180deg, #FFFFFF 30%, #FFE0AD 100%)`,
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                textShadow: `0 14px 48px ${props.primaryColor}30`,
              }}
            >
              {props.outroHeadline}
            </h1>
          </div>

          {/* Glowing Pulsing CTA Button */}
          <div
            style={{
              position: 'relative',
              opacity: ctaSpring,
              transform: `scale(${interpolate(ctaSpring, [0, 1], [0.86, 1]) * ctaPulse}) translateY(${interpolate(ctaSpring, [0, 1], [24, 0])}px)`,
            }}
          >
            {/* Outer warm bloom */}
            <div
              style={{
                position: 'absolute',
                inset: -14,
                borderRadius: 999,
                background: `linear-gradient(95deg, ${props.primaryColor}, ${props.accentColor})`,
                filter: 'blur(30px)',
                opacity: 0.45 * glowPulse,
                pointerEvents: 'none',
              }}
            />

            <div
              style={{
                position: 'relative',
                padding: '26px 56px',
                borderRadius: 999,
                background: `linear-gradient(95deg, ${props.primaryColor} 0%, #FF8E24 52%, ${COLORS.sunriseGold} 100%)`,
                boxShadow: `0 16px 46px ${props.primaryColor}66, inset 0 1px 1px rgba(255,255,255,0.6)`,
                display: 'flex',
                alignItems: 'center',
                gap: 16,
                overflow: 'hidden',
              }}
            >
              {/* Surface light sweep */}
              <div
                style={{
                  position: 'absolute',
                  top: -24,
                  bottom: -24,
                  left: `${ctaSweep}%`,
                  width: 88,
                  transform: 'skewX(-24deg)',
                  background:
                    'linear-gradient(90deg, transparent, rgba(255,255,255,0.48), transparent)',
                  pointerEvents: 'none',
                }}
              />

              <div style={{ position: 'relative', display: 'flex' }}>
                <DownloadIcon size={28} color="#07070A" strokeWidth={2.7} />
              </div>
              <span
                style={{
                  position: 'relative',
                  fontFamily: FONT_SANS,
                  fontSize: 31,
                  fontWeight: 800,
                  letterSpacing: '-0.02em',
                  color: '#07070A',
                }}
              >
                {props.ctaText}
              </span>
            </div>
          </div>

          {/* Minimal offline-first version footer pill */}
          <div
            style={{
              marginTop: 32,
              opacity: ctaSpring * 0.85,
              fontFamily: FONT_MONO,
              fontSize: 15,
              fontWeight: 600,
              letterSpacing: '0.16em',
              color: COLORS.textMuted,
            }}
          >
            ALARM · SLEEP · FOCUS · OFFLINE-FIRST
          </div>
        </AbsoluteFill>
      </SceneTransition>
    </AbsoluteFill>
  );
};
