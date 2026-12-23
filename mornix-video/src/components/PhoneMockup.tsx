import React, { useState } from 'react';
import { Img, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { COLORS, MOCKUP_ALARMS } from '../constants';
import { FONT_MONO, FONT_SANS } from '../fonts';
import { AlarmBellIcon, MoonStandIcon, TimerIcon } from './Icons';

interface PhoneMockupProps {
  useScreenImage?: boolean;
  rotateY?: number;
  rotateX?: number;
  rotateZ?: number;
  scale?: number;
  primaryColor?: string;
  accentColor?: string;
}

/**
 * Sleek dark-mode titanium smartphone mockup with 2.5D perspective tilt,
 * specular glass sheen sweep, optional `screen-alarm.png` screenshot,
 * and a coded dark-mode Mornix Alarms UI fallback.
 */
export const PhoneMockup: React.FC<PhoneMockupProps> = ({
  useScreenImage = false,
  rotateY = -14,
  rotateX = 5,
  rotateZ = -1.5,
  scale = 1,
  primaryColor = COLORS.sunriseOrange,
  accentColor = COLORS.sunriseAmber,
}) => {
  const frame = useCurrentFrame();
  const [imgFailed, setImgFailed] = useState(false);

  // Subtle traveling glass reflection sheen across screen
  const sheenX = interpolate(frame % 260, [0, 140], [-110, 210], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Animate toggle glow & pulse inside coded UI
  const ringPulse = 0.72 + Math.sin(frame * 0.06) * 0.28;

  const showImage = useScreenImage && !imgFailed;

  return (
    <div
      style={{
        perspective: 1600,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <div
        style={{
          position: 'relative',
          width: 392,
          height: 800,
          borderRadius: 58,
          padding: 12,
          transform: `scale(${scale}) rotateY(${rotateY}deg) rotateX(${rotateX}deg) rotateZ(${rotateZ}deg)`,
          transformStyle: 'preserve-3d',
          background:
            'linear-gradient(145deg, #3A3D4A 0%, #16171E 30%, #0B0B10 70%, #2F251E 100%)',
          boxShadow: `
            -28px 46px 96px rgba(0,0,0,0.78),
            0 0 80px ${primaryColor}24,
            inset 0 1px 2px rgba(255,255,255,0.28),
            inset 0 -2px 4px rgba(0,0,0,0.65)
          `,
        }}
      >
        {/* Subtle side hardware buttons */}
        <div
          style={{
            position: 'absolute',
            left: -3,
            top: 158,
            width: 3,
            height: 44,
            borderRadius: '3px 0 0 3px',
            background: '#2C2E38',
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: -3,
            top: 222,
            width: 3,
            height: 62,
            borderRadius: '3px 0 0 3px',
            background: '#2C2E38',
          }}
        />
        <div
          style={{
            position: 'absolute',
            right: -3,
            top: 204,
            width: 3,
            height: 82,
            borderRadius: '0 3px 3px 0',
            background: '#2C2E38',
          }}
        />

        {/* Inner OLED Screen */}
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: '100%',
            borderRadius: 46,
            background: '#090A10',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {showImage ? (
            <Img
              src={staticFile('screen-alarm.png')}
              onError={() => setImgFailed(true)}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
              }}
            />
          ) : (
            <CodedAlarmUI
              frame={frame}
              primaryColor={primaryColor}
              accentColor={accentColor}
              ringPulse={ringPulse}
            />
          )}

          {/* Dynamic Island */}
          <div
            style={{
              position: 'absolute',
              top: 14,
              left: '50%',
              transform: 'translateX(-50%)',
              width: 112,
              height: 30,
              borderRadius: 99,
              backgroundColor: '#000',
              boxShadow: '0 0 0 1px rgba(255,255,255,0.06)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
              paddingRight: 10,
              zIndex: 4,
            }}
          >
            <div
              style={{
                width: 9,
                height: 9,
                borderRadius: '50%',
                background: 'radial-gradient(circle, #1E293B 25%, #020617 75%)',
                boxShadow: 'inset 0 0 2px #38BDF8',
              }}
            />
          </div>

          {/* Diagonal glass sheen sweep */}
          <div
            style={{
              position: 'absolute',
              top: -100,
              bottom: -100,
              left: `${sheenX}%`,
              width: 120,
              transform: 'skewX(-22deg)',
              background:
                'linear-gradient(90deg, transparent, rgba(255,255,255,0.065), transparent)',
              pointerEvents: 'none',
              zIndex: 5,
            }}
          />

          {/* Home indicator */}
          <div
            style={{
              position: 'absolute',
              bottom: 10,
              left: '50%',
              transform: 'translateX(-50%)',
              width: 126,
              height: 5,
              borderRadius: 99,
              background: 'rgba(255,255,255,0.34)',
              zIndex: 4,
            }}
          />
        </div>
      </div>
    </div>
  );
};

/**
 * Sleek coded dark-mode Mornix Alarms screen (Obsidian Sunrise UI)
 */
const CodedAlarmUI: React.FC<{
  frame: number;
  primaryColor: string;
  accentColor: string;
  ringPulse: number;
}> = ({ frame, primaryColor, accentColor, ringPulse }) => {
  return (
    <div
      style={{
        position: 'relative',
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        padding: '22px 20px 30px',
        background: `radial-gradient(circle at 50% 0%, ${primaryColor}24 0%, #090A10 48%)`,
        fontFamily: FONT_SANS,
      }}
    >
      {/* Status Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 8px',
          marginBottom: 26,
          fontSize: 13,
          fontWeight: 700,
          color: COLORS.textPrimary,
        }}
      >
        <span>6:29</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <div
            style={{
              width: 18,
              height: 10,
              borderRadius: 3,
              border: '1.5px solid rgba(255,255,255,0.6)',
              padding: 1.5,
            }}
          >
            <div
              style={{
                width: '82%',
                height: '100%',
                borderRadius: 1,
                backgroundColor: COLORS.emerald,
              }}
            />
          </div>
        </div>
      </div>

      {/* App Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 20,
        }}
      >
        <div>
          <div
            style={{
              fontFamily: FONT_MONO,
              fontSize: 11,
              fontWeight: 600,
              letterSpacing: '0.14em',
              color: accentColor,
            }}
          >
            MORNIX
          </div>
          <div
            style={{
              fontSize: 28,
              fontWeight: 800,
              letterSpacing: '-0.03em',
              color: COLORS.textPrimary,
              lineHeight: 1.1,
            }}
          >
            Alarms
          </div>
        </div>
        <div
          style={{
            width: 38,
            height: 38,
            borderRadius: 13,
            background: `linear-gradient(135deg, ${primaryColor}, ${accentColor})`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 24,
            fontWeight: 700,
            color: '#07070A',
            boxShadow: `0 6px 18px ${primaryColor}55`,
          }}
        >
          +
        </div>
      </div>

      {/* Next Alarm Hero Countdown Card */}
      <div
        style={{
          padding: '16px 18px',
          borderRadius: 22,
          marginBottom: 18,
          background: `linear-gradient(135deg, ${primaryColor}26 0%, rgba(255,179,71,0.08) 100%)`,
          border: `1px solid ${accentColor}44`,
          boxShadow: `0 12px 28px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.16)`,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 8,
          }}
        >
          <span
            style={{
              fontFamily: FONT_MONO,
              fontSize: 11,
              fontWeight: 600,
              letterSpacing: '0.1em',
              color: accentColor,
            }}
          >
            NEXT ALARM
          </span>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              padding: '3px 9px',
              borderRadius: 99,
              background: 'rgba(16,185,129,0.18)',
              fontSize: 10,
              fontWeight: 700,
              color: '#6EE7B7',
              fontFamily: FONT_MONO,
            }}
          >
            <span
              style={{
                width: 5,
                height: 5,
                borderRadius: '50%',
                background: COLORS.emerald,
                opacity: ringPulse,
              }}
            />
            SMART WAKE
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
          <span
            style={{
              fontFamily: FONT_MONO,
              fontSize: 42,
              fontWeight: 700,
              letterSpacing: '-0.04em',
              color: COLORS.textPrimary,
              lineHeight: 1.0,
            }}
          >
            06:30
          </span>
          <span
            style={{
              fontFamily: FONT_MONO,
              fontSize: 16,
              fontWeight: 600,
              color: accentColor,
            }}
          >
            AM
          </span>
        </div>
        <div
          style={{
            marginTop: 6,
            fontSize: 12,
            color: COLORS.textSecondary,
          }}
        >
          Rings in 7h 14m · Math Challenge
        </div>
      </div>

      {/* Alarm List Cards */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 11, flex: 1 }}>
        {MOCKUP_ALARMS.map((alarm, idx) => {
          const cardAppear = interpolate(
            frame,
            [24 + idx * 14, 52 + idx * 14],
            [0.35, 1],
            { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
          );
          const isSecond = idx === 1;
          const isOn = isSecond ? frame > 130 || alarm.active : alarm.active;
          return (
            <div
              key={alarm.time}
              style={{
                opacity: cardAppear,
                padding: '13px 15px',
                borderRadius: 18,
                background: isOn
                  ? 'rgba(255,255,255,0.055)'
                  : 'rgba(255,255,255,0.025)',
                border: `1px solid ${
                  isOn ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.05)'
                }`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 5 }}>
                  <span
                    style={{
                      fontFamily: FONT_MONO,
                      fontSize: 24,
                      fontWeight: 700,
                      color: isOn ? COLORS.textPrimary : COLORS.textMuted,
                      letterSpacing: '-0.02em',
                    }}
                  >
                    {alarm.time}
                  </span>
                  <span
                    style={{
                      fontFamily: FONT_MONO,
                      fontSize: 11,
                      fontWeight: 600,
                      color: isOn ? accentColor : COLORS.textMuted,
                    }}
                  >
                    {alarm.period}
                  </span>
                </div>
                <div
                  style={{
                    marginTop: 2,
                    fontSize: 12,
                    color: isOn ? COLORS.textSecondary : COLORS.textMuted,
                  }}
                >
                  {alarm.label} · {alarm.tag}
                </div>
              </div>

              {/* Sleek Pill Toggle */}
              <div
                style={{
                  width: 44,
                  height: 25,
                  borderRadius: 99,
                  padding: 3,
                  background: isOn
                    ? `linear-gradient(90deg, ${primaryColor}, ${accentColor})`
                    : 'rgba(255,255,255,0.12)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: isOn ? 'flex-end' : 'flex-start',
                  boxShadow: isOn ? `0 0 12px ${primaryColor}55` : undefined,
                }}
              >
                <div
                  style={{
                    width: 19,
                    height: 19,
                    borderRadius: '50%',
                    backgroundColor: '#FFFFFF',
                    boxShadow: '0 2px 6px rgba(0,0,0,0.35)',
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom Tab Bar */}
      <div
        style={{
          marginTop: 14,
          padding: '10px 18px',
          borderRadius: 22,
          background: 'rgba(255,255,255,0.045)',
          border: '1px solid rgba(255,255,255,0.08)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-around',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 3,
            color: accentColor,
            fontSize: 10,
            fontWeight: 700,
          }}
        >
          <AlarmBellIcon size={18} color={accentColor} />
          <span>Alarms</span>
        </div>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 3,
            color: COLORS.textMuted,
            fontSize: 10,
            fontWeight: 600,
          }}
        >
          <TimerIcon size={18} color={COLORS.textMuted} />
          <span>Focus</span>
        </div>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 3,
            color: COLORS.textMuted,
            fontSize: 10,
            fontWeight: 600,
          }}
        >
          <MoonStandIcon size={18} color={COLORS.textMuted} />
          <span>Sleep</span>
        </div>
      </div>
    </div>
  );
};
