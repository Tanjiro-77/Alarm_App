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
import { ObsidianBackdrop } from '../components/ObsidianBackdrop';
import { SceneTransition } from '../components/SceneTransition';
import { COLORS, MornixLaunchProps, SPRINGS } from '../constants';
import { FONT_MONO, FONT_SANS } from '../fonts';

interface HookProps {
  props: MornixLaunchProps;
  durationInFrames: number;
}

/**
 * Scene 1: Cinematic Hook (0s – 5s | Frames 0–300 @ 60 fps)
 * Fast punchy headline "STILL HITTING SNOOZE?" with deterministic shake/glitch,
 * transitioning into a glowing 3D-tilted reveal of staticFile("mornix-logo.png").
 */
export const Hook: React.FC<HookProps> = ({ props, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // --- Phase A: "STILL HITTING SNOOZE?" (frames 0 – 130) ---
  const topSpring = spring({
    frame: frame - 4,
    fps,
    config: SPRINGS.snappy,
  });
  const bottomSpring = spring({
    frame: frame - 18,
    fps,
    config: SPRINGS.bouncy,
  });

  // Deterministic subtle shake + RGB-split glitch burst on "SNOOZE?" (frames 34 – 88)
  const glitchWindow =
    frame >= 34 && frame <= 88
      ? Math.sin((frame - 34) * 1.45) *
        interpolate(frame, [34, 48, 72, 88], [0, 1, 0.85, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      : 0;
  const shakeX = Math.sin(frame * 2.7) * 7 * Math.abs(glitchWindow);
  const shakeY = Math.cos(frame * 3.1) * 3.5 * Math.abs(glitchWindow);
  const rgbSplit = Math.abs(glitchWindow) * 9;

  // Phase A crisp exit snap
  const hookExit = interpolate(frame, [104, 130], [0, 1], {
    easing: Easing.in(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // --- Phase B: 3D-tilted Mornix logo reveal (frames 118 – 300) ---
  const logoSpring = spring({
    frame: frame - 118,
    fps,
    config: SPRINGS.dramatic,
  });
  const wordmarkSpring = spring({
    frame: frame - 148,
    fps,
    config: SPRINGS.smooth,
  });

  // Gentle 3D perspective settle into cinematic resting tilt
  const tiltY =
    interpolate(logoSpring, [0, 1], [-28, -8]) +
    Math.sin((frame - 118) * 0.025) * 4;
  const tiltX =
    interpolate(logoSpring, [0, 1], [18, 5]) +
    Math.cos((frame - 118) * 0.02) * 2;

  // Sweeping light sheen over logo card
  const sweepX = interpolate(frame, [152, 238], [-120, 220], {
    easing: Easing.inOut(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Expanding sunrise ring burst right as logo arrives
  const ringScale = interpolate(frame, [120, 240], [0.6, 2.5], {
    easing: Easing.out(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const ringOpacity = interpolate(frame, [120, 145, 240], [0, 0.45, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const logoBreath = 0.85 + Math.sin(frame * 0.045) * 0.15;

  return (
    <AbsoluteFill>
      <ObsidianBackdrop
        backgroundColor={props.backgroundColor}
        primaryColor={props.primaryColor}
        accentColor={props.accentColor}
        mood="dramatic"
      />

      <SceneTransition
        durationInFrames={durationInFrames}
        fadeInFrames={12}
        fadeOutFrames={28}
        enterScale={1}
        exitScale={1.08}
        enterY={0}
        exitY={-18}
      >
        {/* Phase A: Punchy Kinetic Headline */}
        {hookExit < 0.99 && (
          <AbsoluteFill
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              opacity: 1 - hookExit,
              transform: `scale(${interpolate(hookExit, [0, 1], [1, 1.18])}) translate3d(${shakeX}px, ${shakeY}px, 0)`,
            }}
          >
            {/* Flash rim line behind hook */}
            <div
              style={{
                width: interpolate(topSpring, [0, 1], [0, 180]),
                height: 4,
                borderRadius: 99,
                marginBottom: 28,
                background: `linear-gradient(90deg, transparent, ${props.primaryColor}, ${props.accentColor}, transparent)`,
                boxShadow: `0 0 24px ${props.primaryColor}`,
              }}
            />

            <div
              style={{
                fontFamily: FONT_SANS,
                fontSize: 66,
                fontWeight: 700,
                letterSpacing: '0.16em',
                color: COLORS.textSecondary,
                opacity: topSpring,
                transform: `translateY(${interpolate(topSpring, [0, 1], [36, 0])}px)`,
                lineHeight: 1.1,
              }}
            >
              {props.hookLineTop}
            </div>

            {/* Glitch-layered hero word "SNOOZE?" */}
            <div
              style={{
                position: 'relative',
                marginTop: 8,
                opacity: bottomSpring,
                transform: `scale(${interpolate(bottomSpring, [0, 1], [1.35, 1])}) translateY(${interpolate(bottomSpring, [0, 1], [28, 0])}px)`,
              }}
            >
              {/* Subtle cyan offset ghost during glitch */}
              {rgbSplit > 0.3 && (
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    fontFamily: FONT_SANS,
                    fontSize: 168,
                    fontWeight: 800,
                    letterSpacing: '-0.04em',
                    lineHeight: 0.96,
                    color: COLORS.coolCyan,
                    opacity: 0.55,
                    transform: `translate(${-rgbSplit}px, 2px)`,
                    mixBlendMode: 'screen',
                  }}
                >
                  {props.hookLineBottom}
                </div>
              )}

              {/* Subtle orange offset ghost during glitch */}
              {rgbSplit > 0.3 && (
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    fontFamily: FONT_SANS,
                    fontSize: 168,
                    fontWeight: 800,
                    letterSpacing: '-0.04em',
                    lineHeight: 0.96,
                    color: props.primaryColor,
                    opacity: 0.65,
                    transform: `translate(${rgbSplit}px, -2px)`,
                    mixBlendMode: 'screen',
                  }}
                >
                  {props.hookLineBottom}
                </div>
              )}

              {/* Crisp foreground text */}
              <div
                style={{
                  position: 'relative',
                  fontFamily: FONT_SANS,
                  fontSize: 168,
                  fontWeight: 800,
                  letterSpacing: '-0.04em',
                  lineHeight: 0.96,
                  background: `linear-gradient(180deg, #FFFFFF 18%, #FFD6A0 65%, ${props.primaryColor} 100%)`,
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  textShadow: `0 18px 64px ${props.primaryColor}38`,
                }}
              >
                {props.hookLineBottom}
              </div>
            </div>
          </AbsoluteFill>
        )}

        {/* Phase B: Glowing 3D-Tilted Mornix Logo Reveal */}
        {frame >= 112 && (
          <AbsoluteFill
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              perspective: 1400,
            }}
          >
            {/* Expanding sunrise ring */}
            <div
              style={{
                position: 'absolute',
                width: 310,
                height: 310,
                borderRadius: '50%',
                border: `2px solid ${props.accentColor}`,
                transform: `scale(${ringScale})`,
                opacity: ringOpacity,
                pointerEvents: 'none',
              }}
            />

            {/* Back glow behind logo */}
            <div
              style={{
                position: 'absolute',
                width: 440,
                height: 440,
                borderRadius: '50%',
                background: `radial-gradient(circle, ${props.primaryColor}55 0%, ${props.accentColor}20 42%, transparent 72%)`,
                filter: 'blur(68px)',
                opacity: logoSpring * logoBreath,
                pointerEvents: 'none',
              }}
            />

            {/* 3D-tilted squircle icon card with staticFile("mornix-logo.png") */}
            <div
              style={{
                position: 'relative',
                width: 248,
                height: 248,
                borderRadius: 62,
                overflow: 'hidden',
                opacity: logoSpring,
                transform: `scale(${interpolate(logoSpring, [0, 1], [0.58, 1])}) rotateY(${tiltY}deg) rotateX(${tiltX}deg)`,
                transformStyle: 'preserve-3d',
                border: `1.5px solid rgba(255, 196, 110, 0.42)`,
                boxShadow: `
                  0 38px 90px rgba(0, 0, 0, 0.72),
                  0 0 85px ${props.primaryColor}48,
                  inset 0 1px 1px rgba(255, 255, 255, 0.35)
                `,
                backgroundColor: '#06070D',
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

              {/* Diagonal light sweep */}
              <div
                style={{
                  position: 'absolute',
                  top: -40,
                  bottom: -40,
                  left: `${sweepX}%`,
                  width: 90,
                  transform: 'skewX(-24deg)',
                  background:
                    'linear-gradient(90deg, transparent, rgba(255,255,255,0.34), transparent)',
                  pointerEvents: 'none',
                }}
              />
            </div>

            {/* Minimal Brand Lockup */}
            <div
              style={{
                marginTop: 38,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 14,
                opacity: wordmarkSpring,
                transform: `translateY(${interpolate(wordmarkSpring, [0, 1], [28, 0])}px)`,
              }}
            >
              <div
                style={{
                  fontFamily: FONT_SANS,
                  fontSize: 96,
                  fontWeight: 800,
                  letterSpacing: '-0.045em',
                  color: COLORS.textPrimary,
                  lineHeight: 1.0,
                }}
              >
                {props.brandName}
              </div>

              <div
                style={{
                  padding: '6px 18px',
                  borderRadius: 999,
                  background: 'rgba(255, 107, 0, 0.14)',
                  border: `1px solid ${props.accentColor}55`,
                  fontFamily: FONT_MONO,
                  fontSize: 16,
                  fontWeight: 600,
                  letterSpacing: '0.12em',
                  color: props.accentColor,
                }}
              >
                {props.versionLabel}
              </div>
            </div>
          </AbsoluteFill>
        )}
      </SceneTransition>
    </AbsoluteFill>
  );
};
