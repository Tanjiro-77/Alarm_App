import React from 'react';
import {
  AbsoluteFill,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { GlassCard } from '../components/GlassCard';
import { ObsidianBackdrop } from '../components/ObsidianBackdrop';
import { SceneTransition } from '../components/SceneTransition';
import { COLORS, MornixLaunchProps, SPRINGS } from '../constants';
import { FONT_MONO, FONT_SANS } from '../fonts';

interface AboutDeveloperProps {
  props: MornixLaunchProps;
  durationInFrames: number;
}

/**
 * Scene 4: Meet the Developer (23s – 33s | Frames 1380–1980 @ 60 fps)
 * Dramatic lighting shift with glowing "BUILT BY" pill and hero split-card spotlight
 * showcasing Arnav Khari's portrait via staticFile("developer-photo.png").
 */
export const AboutDeveloper: React.FC<AboutDeveloperProps> = ({
  props,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const pillSpring = spring({
    frame: frame - 10,
    fps,
    config: SPRINGS.snappy,
  });

  const cardSpring = spring({
    frame: frame - 24,
    fps,
    config: SPRINGS.dramatic,
  });

  const textSpring = spring({
    frame: frame - 52,
    fps,
    config: SPRINGS.smooth,
  });

  // Animated rotating sunrise-amber ring around the portrait
  const ringAngle = frame * 0.9;
  const portraitFloat = Math.sin(frame * 0.025) * 7;
  const ringPulse = 0.8 + Math.sin(frame * 0.04) * 0.2;

  return (
    <AbsoluteFill>
      <ObsidianBackdrop
        backgroundColor={props.backgroundColor}
        primaryColor={props.primaryColor}
        accentColor={props.accentColor}
        mood="spotlight"
      />

      <SceneTransition
        durationInFrames={durationInFrames}
        fadeInFrames={28}
        fadeOutFrames={28}
        enterScale={0.95}
        exitScale={1.04}
        enterY={28}
        exitY={-16}
      >
        <AbsoluteFill
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '0 120px',
          }}
        >
          {/* Glowing "BUILT BY" Pill Header */}
          <div
            style={{
              opacity: pillSpring,
              transform: `translateY(${interpolate(pillSpring, [0, 1], [-22, 0])}px) scale(${interpolate(pillSpring, [0, 1], [0.85, 1])})`,
              marginBottom: 42,
              padding: '10px 28px',
              borderRadius: 999,
              background: 'rgba(255, 107, 0, 0.14)',
              border: `1.5px solid ${props.accentColor}66`,
              boxShadow: `0 0 38px ${props.primaryColor}40`,
              display: 'flex',
              alignItems: 'center',
              gap: 12,
            }}
          >
            <div
              style={{
                width: 9,
                height: 9,
                borderRadius: '50%',
                background: `linear-gradient(135deg, ${props.primaryColor}, ${COLORS.sunriseGold})`,
                boxShadow: `0 0 14px ${props.accentColor}`,
              }}
            />
            <span
              style={{
                fontFamily: FONT_MONO,
                fontSize: 17,
                fontWeight: 700,
                letterSpacing: '0.24em',
                color: props.accentColor,
              }}
            >
              {props.devEyebrow}
            </span>
          </div>

          {/* Hero Split-Card Spotlight */}
          <div
            style={{
              width: '100%',
              maxWidth: 1380,
              opacity: cardSpring,
              transform: `translateY(${interpolate(cardSpring, [0, 1], [54, 0])}px) scale(${interpolate(cardSpring, [0, 1], [0.94, 1])})`,
            }}
          >
            <GlassCard
              accentColor={props.accentColor}
              glow={0.52}
              borderRadius={40}
              style={{
                padding: '62px 72px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 74,
                }}
              >
                {/* LEFT: 1:1 Rounded Portrait with Animated Sunrise-Amber Ring Glow */}
                <div
                  style={{
                    position: 'relative',
                    width: 392,
                    height: 392,
                    flexShrink: 0,
                    transform: `translateY(${portraitFloat}px)`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {/* Soft ambient bloom behind portrait */}
                  <div
                    style={{
                      position: 'absolute',
                      inset: -18,
                      borderRadius: 68,
                      background: `radial-gradient(circle, ${props.primaryColor}58 0%, ${props.accentColor}22 50%, transparent 75%)`,
                      filter: 'blur(36px)',
                      opacity: ringPulse,
                      pointerEvents: 'none',
                    }}
                  />

                  {/* Rotating conic sunrise-amber gradient border */}
                  <div
                    style={{
                      position: 'relative',
                      width: 376,
                      height: 376,
                      borderRadius: 56,
                      padding: 6,
                      background: `conic-gradient(from ${ringAngle}deg, ${props.primaryColor}, ${props.accentColor}, ${COLORS.sunriseGold}, rgba(255,255,255,0.12), ${props.primaryColor})`,
                      boxShadow: `0 26px 64px rgba(0,0,0,0.68)`,
                    }}
                  >
                    <div
                      style={{
                        width: '100%',
                        height: '100%',
                        borderRadius: 50,
                        overflow: 'hidden',
                        backgroundColor: '#0C0C12',
                      }}
                    >
                      <Img
                        src={staticFile('developer-photo.png')}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* RIGHT: Name, Title, Tagline & Staggered Tech Pills */}
                <div
                  style={{
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                  }}
                >
                  <div
                    style={{
                      opacity: textSpring,
                      transform: `translateX(${interpolate(textSpring, [0, 1], [32, 0])}px)`,
                    }}
                  >
                    <h2
                      style={{
                        margin: 0,
                        fontFamily: FONT_SANS,
                        fontSize: 82,
                        fontWeight: 800,
                        letterSpacing: '-0.04em',
                        lineHeight: 1.02,
                        color: COLORS.textPrimary,
                      }}
                    >
                      {props.devName}
                    </h2>

                    <div
                      style={{
                        marginTop: 14,
                        fontFamily: FONT_SANS,
                        fontSize: 31,
                        fontWeight: 700,
                        letterSpacing: '-0.015em',
                        background: `linear-gradient(95deg, ${props.primaryColor}, ${props.accentColor}, ${COLORS.sunriseGold})`,
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                      }}
                    >
                      {props.devSubtitle}
                    </div>

                    <div
                      style={{
                        marginTop: 28,
                        width: 112,
                        height: 3,
                        borderRadius: 99,
                        background: `linear-gradient(90deg, ${props.primaryColor}, transparent)`,
                      }}
                    />

                    <p
                      style={{
                        margin: '26px 0 0',
                        fontFamily: FONT_SANS,
                        fontSize: 27,
                        fontWeight: 500,
                        lineHeight: 1.4,
                        color: COLORS.textSecondary,
                      }}
                    >
                      {props.devTagline}
                    </p>
                  </div>

                  {/* Staggered Animated Tech Stack Pills */}
                  <div
                    style={{
                      marginTop: 42,
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: 16,
                    }}
                  >
                    {props.techStack.map((tech, idx) => {
                      const techSpring = spring({
                        frame: frame - (92 + idx * 14),
                        fps,
                        config: SPRINGS.bouncy,
                      });
                      const subtleFloat = Math.sin(frame * 0.03 + idx * 1.3) * 3;
                      return (
                        <div
                          key={tech}
                          style={{
                            opacity: techSpring,
                            transform: `translateY(${interpolate(techSpring, [0, 1], [24, 0]) + subtleFloat}px) scale(${interpolate(techSpring, [0, 1], [0.85, 1])})`,
                            padding: '13px 26px',
                            borderRadius: 999,
                            background: 'rgba(255,255,255,0.06)',
                            border: `1px solid rgba(255, 179, 71, 0.34)`,
                            boxShadow: `0 10px 26px rgba(0,0,0,0.42)`,
                            fontFamily: FONT_MONO,
                            fontSize: 18,
                            fontWeight: 600,
                            color: COLORS.textPrimary,
                          }}
                        >
                          {tech}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </GlassCard>
          </div>
        </AbsoluteFill>
      </SceneTransition>
    </AbsoluteFill>
  );
};
