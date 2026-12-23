import React from 'react';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { GlassCard } from '../components/GlassCard';
import {
  BarChartIcon,
  OfflineWifiOffIcon,
  TimerIcon,
  WavesIcon,
} from '../components/Icons';
import { ObsidianBackdrop } from '../components/ObsidianBackdrop';
import { SceneTransition } from '../components/SceneTransition';
import {
  COLORS,
  MornixLaunchProps,
  SLEEP_STATS_DATA,
  SPRINGS,
} from '../constants';
import { FONT_MONO, FONT_SANS } from '../fonts';

interface FocusSleepProps {
  props: MornixLaunchProps;
  durationInFrames: number;
}

/**
 * Scene 3: Deep Focus & Sleep (14s – 23s | Frames 840–1380 @ 60 fps)
 * Left: Animated 25/5 Focus Timer ring counting smoothly + custom presets.
 * Right: Offline Ambient Sounds waveform bars + Sleep Statistics bar chart.
 */
export const FocusSleep: React.FC<FocusSleepProps> = ({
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
  const leftSpring = spring({
    frame: frame - 22,
    fps,
    config: SPRINGS.dramatic,
  });
  const topRightSpring = spring({
    frame: frame - 36,
    fps,
    config: SPRINGS.dramatic,
  });
  const bottomRightSpring = spring({
    frame: frame - 52,
    fps,
    config: SPRINGS.dramatic,
  });

  // Smooth countdown inside the 25/5 Focus Timer (starts at 25:00, counts cleanly)
  const elapsedSeconds = Math.floor(
    interpolate(frame, [45, 510], [0, 26], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }),
  );
  const totalSecondsRemaining = 25 * 60 - elapsedSeconds;
  const mins = Math.floor(totalSecondsRemaining / 60);
  const secs = totalSecondsRemaining % 60;
  const timeDisplay = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  // Ring sweep animation (fills dynamically to 68% and smoothly tracks seconds)
  const ringSweep = interpolate(frame, [26, 480], [0.22, 0.78], {
    easing: Easing.out(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const ringRadius = 158;
  const circumference = 2 * Math.PI * ringRadius;
  const dashOffset = circumference * (1 - ringSweep);
  const orbAngle = ringSweep * Math.PI * 2 - Math.PI / 2;
  const orbX = 200 + ringRadius * Math.cos(orbAngle);
  const orbY = 200 + ringRadius * Math.sin(orbAngle);

  // Subtle ambient waveform bar count
  const waveBars = 24;

  // Max sleep bar height for normalization
  const maxHours = 9.2;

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
        enterScale={1.08}
        exitScale={0.96}
        enterY={0}
        exitY={-16}
      >
        <AbsoluteFill
          style={{
            padding: '58px 112px 68px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          {/* Header */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 14,
              opacity: headerSpring,
              transform: `translateY(${interpolate(headerSpring, [0, 1], [22, 0])}px)`,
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
              {props.focusEyebrow}
            </div>
            <h2
              style={{
                margin: 0,
                fontFamily: FONT_SANS,
                fontSize: 64,
                fontWeight: 800,
                letterSpacing: '-0.035em',
                color: COLORS.textPrimary,
                lineHeight: 1.05,
              }}
            >
              {props.focusHeading}
            </h2>
          </div>

          {/* Split Showcase Layout */}
          <div
            style={{
              display: 'flex',
              gap: 34,
              height: 708,
              width: '100%',
            }}
          >
            {/* LEFT: 25/5 Focus Timer Ring + Custom Presets */}
            <div
              style={{
                flex: 0.94,
                opacity: leftSpring,
                transform: `translateX(${interpolate(leftSpring, [0, 1], [-58, 0])}px) scale(${interpolate(leftSpring, [0, 1], [0.94, 1])})`,
              }}
            >
              <GlassCard
                accentColor={props.primaryColor}
                glow={0.48}
                borderRadius={34}
                style={{
                  height: '100%',
                  padding: '40px 44px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                {/* Card Header */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    <div
                      style={{
                        width: 48,
                        height: 48,
                        borderRadius: 15,
                        background: `${props.primaryColor}24`,
                        border: `1px solid ${props.accentColor}55`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <TimerIcon size={24} color={props.accentColor} />
                    </div>
                    <div>
                      <div
                        style={{
                          fontFamily: FONT_SANS,
                          fontSize: 28,
                          fontWeight: 700,
                          color: COLORS.textPrimary,
                          letterSpacing: '-0.02em',
                        }}
                      >
                        Focus Timer
                      </div>
                      <div
                        style={{
                          fontFamily: FONT_MONO,
                          fontSize: 13,
                          color: COLORS.textMuted,
                          letterSpacing: '0.08em',
                        }}
                      >
                        POMODORO SESSION
                      </div>
                    </div>
                  </div>
                  <div
                    style={{
                      padding: '6px 14px',
                      borderRadius: 99,
                      background: 'rgba(255,107,0,0.16)',
                      border: `1px solid ${props.accentColor}44`,
                      fontFamily: FONT_MONO,
                      fontSize: 13,
                      fontWeight: 700,
                      color: props.accentColor,
                    }}
                  >
                    25 / 5
                  </div>
                </div>

                {/* Animated Circular Progress Ring */}
                <div
                  style={{
                    position: 'relative',
                    width: 400,
                    height: 400,
                    margin: '0 auto',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <svg width="400" height="400" viewBox="0 0 400 400">
                    <defs>
                      <linearGradient
                        id="focus-ring-grad"
                        x1="0%"
                        y1="0%"
                        x2="100%"
                        y2="100%"
                      >
                        <stop offset="0%" stopColor={props.primaryColor} />
                        <stop offset="55%" stopColor={props.accentColor} />
                        <stop offset="100%" stopColor={COLORS.sunriseGold} />
                      </linearGradient>
                    </defs>

                    {/* Track circle */}
                    <circle
                      cx="200"
                      cy="200"
                      r={ringRadius}
                      fill="none"
                      stroke="rgba(255,255,255,0.08)"
                      strokeWidth="18"
                    />

                    {/* Subtle inner tick ring */}
                    <circle
                      cx="200"
                      cy="200"
                      r={ringRadius - 28}
                      fill="none"
                      stroke="rgba(255,255,255,0.08)"
                      strokeWidth="2"
                      strokeDasharray="3 14"
                    />

                    {/* Active sunrise arc */}
                    <circle
                      cx="200"
                      cy="200"
                      r={ringRadius}
                      fill="none"
                      stroke="url(#focus-ring-grad)"
                      strokeWidth="18"
                      strokeLinecap="round"
                      strokeDasharray={circumference}
                      strokeDashoffset={dashOffset}
                      transform="rotate(-90 200 200)"
                      style={{
                        filter: `drop-shadow(0 0 14px ${props.primaryColor}88)`,
                      }}
                    />

                    {/* Glowing leading tip dot */}
                    <circle
                      cx={orbX}
                      cy={orbY}
                      r="11"
                      fill="#FFFFFF"
                      style={{
                        filter: `drop-shadow(0 0 12px ${props.accentColor})`,
                      }}
                    />
                  </svg>

                  {/* Digital Countdown Center */}
                  <div
                    style={{
                      position: 'absolute',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 10,
                    }}
                  >
                    <span
                      style={{
                        fontFamily: FONT_MONO,
                        fontSize: 78,
                        fontWeight: 700,
                        letterSpacing: '-0.04em',
                        color: COLORS.textPrimary,
                        lineHeight: 1.0,
                      }}
                    >
                      {timeDisplay}
                    </span>
                    <span
                      style={{
                        fontFamily: FONT_MONO,
                        fontSize: 15,
                        fontWeight: 600,
                        letterSpacing: '0.18em',
                        color: props.accentColor,
                      }}
                    >
                      DEEP WORK
                    </span>
                  </div>
                </div>

                {/* Custom Presets Row */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 14,
                  }}
                >
                  {props.focusPresets.map((preset, idx) => {
                    const active = idx === 1;
                    return (
                      <div
                        key={preset}
                        style={{
                          padding: '12px 24px',
                          borderRadius: 999,
                          fontFamily: FONT_MONO,
                          fontSize: 16,
                          fontWeight: active ? 700 : 500,
                          color: active ? '#07070A' : COLORS.textSecondary,
                          background: active
                            ? `linear-gradient(95deg, ${props.primaryColor}, ${props.accentColor})`
                            : 'rgba(255,255,255,0.045)',
                          border: active
                            ? 'none'
                            : '1px solid rgba(255,255,255,0.1)',
                          boxShadow: active
                            ? `0 10px 28px ${props.primaryColor}48`
                            : undefined,
                        }}
                      >
                        {preset}
                      </div>
                    );
                  })}
                </div>
              </GlassCard>
            </div>

            {/* RIGHT COLUMN: Offline Ambient Sounds + Sleep Statistics */}
            <div
              style={{
                flex: 1.06,
                display: 'flex',
                flexDirection: 'column',
                gap: 30,
              }}
            >
              {/* TOP RIGHT: Offline Ambient Sounds Waveform */}
              <div
                style={{
                  flex: 0.94,
                  opacity: topRightSpring,
                  transform: `translateX(${interpolate(topRightSpring, [0, 1], [58, 0])}px)`,
                }}
              >
                <GlassCard
                  accentColor={props.accentColor}
                  glow={0.34}
                  borderRadius={32}
                  style={{
                    height: '100%',
                    padding: '34px 38px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                      <div
                        style={{
                          width: 46,
                          height: 46,
                          borderRadius: 14,
                          background: `${COLORS.coolCyan}20`,
                          border: `1px solid ${COLORS.coolCyan}55`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <WavesIcon size={24} color={COLORS.coolCyan} />
                      </div>
                      <div>
                        <div
                          style={{
                            fontFamily: FONT_SANS,
                            fontSize: 27,
                            fontWeight: 700,
                            color: COLORS.textPrimary,
                            letterSpacing: '-0.02em',
                          }}
                        >
                          Ambient Sounds
                        </div>
                        <div
                          style={{
                            fontFamily: FONT_MONO,
                            fontSize: 13,
                            color: COLORS.textMuted,
                            letterSpacing: '0.08em',
                          }}
                        >
                          BUILT-IN AUDIO LIBRARY
                        </div>
                      </div>
                    </div>

                    <div
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '6px 14px',
                        borderRadius: 99,
                        background: 'rgba(16,185,129,0.14)',
                        border: '1px solid rgba(16,185,129,0.42)',
                        fontFamily: FONT_MONO,
                        fontSize: 13,
                        fontWeight: 700,
                        color: '#6EE7B7',
                      }}
                    >
                      <OfflineWifiOffIcon size={14} color="#6EE7B7" />
                      <span>100% OFFLINE</span>
                    </div>
                  </div>

                  {/* Animated Symmetric Waveform Bars */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 9,
                      height: 118,
                      padding: '0 8px',
                    }}
                  >
                    {Array.from({ length: waveBars }, (_, i) => {
                      const centerDist = Math.abs(i - (waveBars - 1) / 2);
                      const envelope = Math.max(0.28, 1 - centerDist / 13);
                      const wave =
                        0.5 +
                        0.5 * Math.sin(frame * 0.085 + i * 0.55) * 0.72 +
                        0.28 * Math.cos(frame * 0.048 - i * 0.38);
                      const heightPx = Math.max(
                        18,
                        Math.min(112, Math.round(wave * envelope * 108)),
                      );
                      const isPeak = centerDist < 5.5;
                      return (
                        <div
                          key={i}
                          style={{
                            flex: 1,
                            height: heightPx,
                            borderRadius: 99,
                            background: isPeak
                              ? `linear-gradient(180deg, ${COLORS.sunriseGold}, ${props.primaryColor})`
                              : `linear-gradient(180deg, ${COLORS.coolCyan}CC, ${COLORS.coolSlate}AA)`,
                            boxShadow: isPeak
                              ? `0 0 14px ${props.primaryColor}66`
                              : undefined,
                          }}
                        />
                      );
                    })}
                  </div>

                  {/* Track Pills */}
                  <div style={{ display: 'flex', gap: 12 }}>
                    {props.ambientTracks.map((track, idx) => {
                      const active = idx === 0;
                      return (
                        <div
                          key={track}
                          style={{
                            padding: '9px 18px',
                            borderRadius: 99,
                            fontFamily: FONT_SANS,
                            fontSize: 16,
                            fontWeight: active ? 700 : 500,
                            color: active
                              ? COLORS.textPrimary
                              : COLORS.textSecondary,
                            background: active
                              ? 'rgba(255,107,0,0.22)'
                              : 'rgba(255,255,255,0.04)',
                            border: `1px solid ${
                              active
                                ? `${props.accentColor}77`
                                : 'rgba(255,255,255,0.08)'
                            }`,
                          }}
                        >
                          {track}
                        </div>
                      );
                    })}
                  </div>
                </GlassCard>
              </div>

              {/* BOTTOM RIGHT: Sleep Statistics Bar Chart */}
              <div
                style={{
                  flex: 1.06,
                  opacity: bottomRightSpring,
                  transform: `translateX(${interpolate(bottomRightSpring, [0, 1], [58, 0])}px)`,
                }}
              >
                <GlassCard
                  accentColor={COLORS.sunriseGold}
                  glow={0.38}
                  borderRadius={32}
                  style={{
                    height: '100%',
                    padding: '34px 38px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                      <div
                        style={{
                          width: 46,
                          height: 46,
                          borderRadius: 14,
                          background: `${props.accentColor}22`,
                          border: `1px solid ${props.accentColor}55`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <BarChartIcon size={24} color={props.accentColor} />
                      </div>
                      <div>
                        <div
                          style={{
                            fontFamily: FONT_SANS,
                            fontSize: 27,
                            fontWeight: 700,
                            color: COLORS.textPrimary,
                            letterSpacing: '-0.02em',
                          }}
                        >
                          Sleep Statistics
                        </div>
                        <div
                          style={{
                            fontFamily: FONT_MONO,
                            fontSize: 13,
                            color: COLORS.textMuted,
                            letterSpacing: '0.08em',
                          }}
                        >
                          WEEKLY CONSISTENCY
                        </div>
                      </div>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <div
                        style={{
                          fontFamily: FONT_MONO,
                          fontSize: 32,
                          fontWeight: 700,
                          color: props.accentColor,
                          lineHeight: 1.0,
                        }}
                      >
                        8h 12m
                      </div>
                      <div
                        style={{
                          marginTop: 4,
                          fontFamily: FONT_MONO,
                          fontSize: 12,
                          color: COLORS.emerald,
                          fontWeight: 600,
                          letterSpacing: '0.06em',
                        }}
                      >
                        94% ON-TIME
                      </div>
                    </div>
                  </div>

                  {/* Animated 7-day Sleep Bar Chart */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'flex-end',
                      justifyContent: 'space-between',
                      gap: 18,
                      height: 186,
                      paddingTop: 18,
                    }}
                  >
                    {SLEEP_STATS_DATA.map((entry, idx) => {
                      const barSpring = spring({
                        frame: frame - (74 + idx * 14),
                        fps,
                        config: SPRINGS.snappy,
                      });
                      const heightPct = (entry.hours / maxHours) * 100 * barSpring;
                      const isPeak = idx === 5;
                      return (
                        <div
                          key={`${entry.day}-${idx}`}
                          style={{
                            flex: 1,
                            height: '100%',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'flex-end',
                            gap: 10,
                          }}
                        >
                          <span
                            style={{
                              fontFamily: FONT_MONO,
                              fontSize: 13,
                              fontWeight: 600,
                              color: isPeak
                                ? props.accentColor
                                : COLORS.textSecondary,
                              opacity: barSpring,
                            }}
                          >
                            {entry.hours.toFixed(1)}h
                          </span>

                          <div
                            style={{
                              width: '100%',
                              height: `${Math.max(4, heightPct * 0.78)}%`,
                              borderRadius: '12px 12px 6px 6px',
                              background: isPeak
                                ? `linear-gradient(180deg, ${COLORS.sunriseGold} 0%, ${props.primaryColor} 100%)`
                                : `linear-gradient(180deg, ${props.accentColor}99 0%, ${props.primaryColor}40 100%)`,
                              boxShadow: isPeak
                                ? `0 0 24px ${props.primaryColor}66`
                                : undefined,
                            }}
                          />

                          <span
                            style={{
                              fontFamily: FONT_MONO,
                              fontSize: 14,
                              fontWeight: 700,
                              color: isPeak
                                ? COLORS.textPrimary
                                : COLORS.textMuted,
                            }}
                          >
                            {entry.day}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </GlassCard>
              </div>
            </div>
          </div>
        </AbsoluteFill>
      </SceneTransition>
    </AbsoluteFill>
  );
};
