import React from 'react';
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { GlassCard } from '../components/GlassCard';
import {
  BoltNapIcon,
  MoonStandIcon,
  PuzzleChallengeIcon,
  ShieldAlarmIcon,
} from '../components/Icons';
import { ObsidianBackdrop } from '../components/ObsidianBackdrop';
import { PhoneMockup } from '../components/PhoneMockup';
import { SceneTransition } from '../components/SceneTransition';
import { COLORS, MornixLaunchProps, SPRINGS } from '../constants';
import { FONT_MONO, FONT_SANS } from '../fonts';

interface SmartAlarmsProps {
  props: MornixLaunchProps;
  durationInFrames: number;
}

const renderBadgeIcon = (
  icon: 'challenge' | 'safety' | 'nap' | 'nightstand',
  color: string,
) => {
  switch (icon) {
    case 'challenge':
      return <PuzzleChallengeIcon size={26} color={color} />;
    case 'safety':
      return <ShieldAlarmIcon size={26} color={color} />;
    case 'nap':
      return <BoltNapIcon size={26} color={color} />;
    case 'nightstand':
      return <MoonStandIcon size={26} color={color} />;
  }
};

/**
 * Scene 2: Smart Alarms Showcase (5s – 14s | Frames 300–840 @ 60 fps)
 * 2.5D tilted dark-mode smartphone mockup flanked by 4 sequential glassmorphic feature badges.
 */
export const SmartAlarms: React.FC<SmartAlarmsProps> = ({
  props,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const headerSpring = spring({
    frame: frame - 8,
    fps,
    config: SPRINGS.smooth,
  });

  const phoneSpring = spring({
    frame: frame - 18,
    fps,
    config: SPRINGS.dramatic,
  });

  // Gentle organic breathing 2.5D tilt throughout the showcase
  const rotateY =
    interpolate(phoneSpring, [0, 1], [-28, -9]) + Math.sin(frame * 0.016) * 4.5;
  const rotateX =
    interpolate(phoneSpring, [0, 1], [14, 4]) + Math.cos(frame * 0.013) * 2;
  const floatY = Math.sin(frame * 0.024) * 8;

  // 4 floating badges popping in sequentially with tuned spring timing
  const badgeStartFrames = [76, 152, 228, 304];
  const badgePositions: React.CSSProperties[] = [
    { left: 108, top: 344 }, // Top-left
    { left: 108, top: 616 }, // Bottom-left
    { right: 108, top: 344 }, // Top-right
    { right: 108, top: 616 }, // Bottom-right
  ];

  // Subtle focus sweep highlighting badges in turn
  const activeBadgeIndex = Math.floor(
    interpolate(frame, [76, 460], [0, 3.99], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }),
  );

  return (
    <AbsoluteFill>
      <ObsidianBackdrop
        backgroundColor={props.backgroundColor}
        primaryColor={props.primaryColor}
        accentColor={props.accentColor}
        mood="default"
      />

      <SceneTransition
        durationInFrames={durationInFrames}
        fadeInFrames={26}
        fadeOutFrames={28}
        enterScale={0.96}
        exitScale={1.04}
        enterY={28}
        exitY={-16}
      >
        <AbsoluteFill
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            paddingTop: 58,
          }}
        >
          {/* Minimal Section Header */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 14,
              opacity: headerSpring,
              transform: `translateY(${interpolate(headerSpring, [0, 1], [24, 0])}px)`,
              zIndex: 6,
            }}
          >
            <div
              style={{
                padding: '7px 20px',
                borderRadius: 999,
                background: 'rgba(255,107,0,0.12)',
                border: `1px solid ${props.accentColor}44`,
                fontFamily: FONT_MONO,
                fontSize: 14,
                fontWeight: 700,
                letterSpacing: '0.18em',
                color: props.accentColor,
              }}
            >
              {props.alarmsEyebrow}
            </div>
            <h2
              style={{
                margin: 0,
                fontFamily: FONT_SANS,
                fontSize: 66,
                fontWeight: 800,
                letterSpacing: '-0.035em',
                color: COLORS.textPrimary,
                lineHeight: 1.05,
              }}
            >
              {props.alarmsHeading}
            </h2>
          </div>

          {/* Center 2.5D Tilted Phone Mockup */}
          <div
            style={{
              position: 'absolute',
              top: 238,
              left: '50%',
              transform: `translateX(-50%) translateY(${interpolate(phoneSpring, [0, 1], [110, 0]) + floatY}px)`,
              opacity: phoneSpring,
              zIndex: 3,
            }}
          >
            {/* Soft sunrise halo pool directly behind phone */}
            <div
              style={{
                position: 'absolute',
                left: '50%',
                top: '50%',
                transform: 'translate(-50%, -50%)',
                width: 480,
                height: 680,
                borderRadius: '50%',
                background: `radial-gradient(circle, ${props.primaryColor}34 0%, ${props.accentColor}12 45%, transparent 72%)`,
                filter: 'blur(75px)',
                pointerEvents: 'none',
              }}
            />

            <PhoneMockup
              useScreenImage={props.useScreenImage}
              rotateY={rotateY}
              rotateX={rotateX}
              rotateZ={-1}
              scale={0.94}
              primaryColor={props.primaryColor}
              accentColor={props.accentColor}
            />
          </div>

          {/* 4 Sequential Floating Glassmorphic Feature Badges */}
          {props.alarmBadges.slice(0, 4).map((badge, idx) => {
            const bSpring = spring({
              frame: frame - badgeStartFrames[idx],
              fps,
              config: SPRINGS.bouncy,
            });
            const isLeft = idx < 2;
            const isActive = frame >= badgeStartFrames[idx] && activeBadgeIndex === idx;
            const driftY = Math.sin(frame * 0.025 + idx * 1.55) * 6;
            const slideFrom = isLeft ? -48 : 48;

            return (
              <div
                key={badge.title}
                style={{
                  position: 'absolute',
                  ...badgePositions[idx],
                  width: 416,
                  opacity: bSpring,
                  transform: `translate3d(${interpolate(bSpring, [0, 1], [slideFrom, 0])}px, ${driftY}px, 0) scale(${interpolate(bSpring, [0, 1], [0.84, 1]) * (isActive ? 1.03 : 1)})`,
                  zIndex: 5,
                }}
              >
                <GlassCard
                  accentColor={badge.accent}
                  glow={isActive ? 0.8 : 0.25}
                  borderRadius={26}
                  style={{ padding: '26px 28px' }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 20,
                    }}
                  >
                    <div
                      style={{
                        width: 60,
                        height: 60,
                        borderRadius: 18,
                        flexShrink: 0,
                        background: `linear-gradient(145deg, ${badge.accent}2C, ${badge.accent}10)`,
                        border: `1px solid ${badge.accent}66`,
                        boxShadow: isActive ? `0 0 26px ${badge.accent}55` : undefined,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {renderBadgeIcon(badge.icon, badge.accent)}
                    </div>
                    <div>
                      <div
                        style={{
                          fontFamily: FONT_SANS,
                          fontSize: 27,
                          fontWeight: 700,
                          letterSpacing: '-0.02em',
                          color: COLORS.textPrimary,
                          lineHeight: 1.15,
                        }}
                      >
                        {badge.title}
                      </div>
                      <div
                        style={{
                          marginTop: 6,
                          fontFamily: FONT_MONO,
                          fontSize: 15,
                          fontWeight: 500,
                          color: isActive ? badge.accent : COLORS.textSecondary,
                        }}
                      >
                        {badge.meta}
                      </div>
                    </div>
                  </div>
                </GlassCard>
              </div>
            );
          })}
        </AbsoluteFill>
      </SceneTransition>
    </AbsoluteFill>
  );
};
