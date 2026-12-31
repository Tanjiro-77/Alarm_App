import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  LinearGradient as SvgLinearGradient,
  RadialGradient as SvgRadialGradient,
  Stop,
  Line,
} from 'react-native-svg';

const TICK_COUNT = 60;
const CARDINAL_ANGLES = [0, 90, 180, 270];

/**
 * Swiss Chronograph Precision Ring (MORNIX v2 "Nocturne Instrument").
 * Lightweight SVG dial (memoized + precomputed geometry) featuring:
 * - Concentric machined hairline bezels (outer, chapter ring, inner dial face)
 * - 60 precision radial chronograph ticks with bold cardinal indices
 * - 4 subtle inner reticle crosshair notches at 12 / 3 / 6 / 9 o'clock
 * - Crisp gradient progress arc with restrained halo & glowing head dot indicator
 * - Adaptive contrast for both dark instrument themes and Swiss Paper daylight
 */
function PrecisionRingBase({
  size = 248,
  strokeWidth = 10,
  progress = 0,
  color = '#0A84FF',
  secondaryColor = '#64D2FF',
  trackColor = 'rgba(255,255,255,0.09)',
  tickColor = 'rgba(255,255,255,0.18)',
  majorTickColor = 'rgba(255,255,255,0.44)',
  showTicks = true,
  active = false,
  isDark = true,
  gradientId = 'precisionRingGrad',
  children,
}) {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));
  const cx = size / 2;
  const cy = size / 2;
  const outerBezelR = Math.max(18, size / 2 - 2);
  const tickOuterR = Math.max(16, outerBezelR - 4);
  const radius = Math.max(14, tickOuterR - (showTicks ? 17 : 8) - strokeWidth / 2);
  const chapterR = radius + strokeWidth / 2 + 5;
  const innerFaceR = Math.max(12, radius - strokeWidth / 2 - 8);
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - clamped);
  const endColor = secondaryColor || color;

  const ticks = useMemo(() => {
    if (!showTicks) return [];
    return Array.from({ length: TICK_COUNT }, (_, i) => {
      const isCardinal = i % 15 === 0;
      const isMajor = i % 5 === 0;
      const angle = (i * 6 - 90) * (Math.PI / 180);
      const tickLen = isCardinal ? 10 : isMajor ? 7.5 : 4;
      const innerR = Math.max(4, tickOuterR - tickLen);
      return {
        i,
        ratio: i / TICK_COUNT,
        isCardinal,
        isMajor,
        x1: cx + innerR * Math.cos(angle),
        y1: cy + innerR * Math.sin(angle),
        x2: cx + tickOuterR * Math.cos(angle),
        y2: cy + tickOuterR * Math.sin(angle),
      };
    });
  }, [cx, cy, showTicks, tickOuterR]);

  const reticles = useMemo(() => {
    if (innerFaceR < 24) return [];
    return CARDINAL_ANGLES.map((deg) => {
      const angle = (deg - 90) * (Math.PI / 180);
      const r1 = innerFaceR - 5;
      const r2 = innerFaceR - 1;
      return {
        deg,
        x1: cx + r1 * Math.cos(angle),
        y1: cy + r1 * Math.sin(angle),
        x2: cx + r2 * Math.cos(angle),
        y2: cy + r2 * Math.sin(angle),
      };
    });
  }, [cx, cy, innerFaceR]);

  const tipAngle = (clamped * 360 - 90) * (Math.PI / 180);
  const tipX = cx + radius * Math.cos(tipAngle);
  const tipY = cy + radius * Math.sin(tipAngle);

  const dialGlowId = `${gradientId}-dialGlow`;
  const bezelGradId = `${gradientId}-bezelGrad`;
  const tipHaloId = `${gradientId}-tipHalo`;

  const bezelNeutral = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(60, 60, 67, 0.11)';
  const bezelStrong = isDark ? 'rgba(255,255,255,0.22)' : 'rgba(60, 60, 67, 0.18)';
  const centerSlotWidth = Math.max(48, innerFaceR * 1.9);

  return (
    <View style={[styles.wrap, { width: size, height: size }]}>
      <Svg width={size} height={size}>
        <Defs>
          <SvgLinearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor={color} />
            <Stop offset="100%" stopColor={endColor} />
          </SvgLinearGradient>

          <SvgRadialGradient id={dialGlowId} cx="50%" cy="50%" r="52%">
            <Stop
              offset="0%"
              stopColor={color}
              stopOpacity={active ? (isDark ? 0.14 : 0.08) : isDark ? 0.05 : 0.03}
            />
            <Stop
              offset="68%"
              stopColor={endColor}
              stopOpacity={active ? (isDark ? 0.05 : 0.03) : 0}
            />
            <Stop offset="100%" stopColor={color} stopOpacity={0} />
          </SvgRadialGradient>

          <SvgLinearGradient id={bezelGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop
              offset="0%"
              stopColor={isDark ? '#FFFFFF' : '#000000'}
              stopOpacity={active ? 0.24 : 0.16}
            />
            <Stop offset="50%" stopColor={color} stopOpacity={active ? 0.34 : 0.12} />
            <Stop
              offset="100%"
              stopColor={isDark ? '#FFFFFF' : '#000000'}
              stopOpacity={active ? 0.14 : 0.08}
            />
          </SvgLinearGradient>

          <SvgRadialGradient id={tipHaloId} cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor="#FFFFFF" stopOpacity={isDark ? 0.95 : 0.85} />
            <Stop offset="34%" stopColor={endColor} stopOpacity={active ? 0.78 : 0.56} />
            <Stop offset="68%" stopColor={color} stopOpacity={active ? 0.28 : 0.16} />
            <Stop offset="100%" stopColor={endColor} stopOpacity={0} />
          </SvgRadialGradient>
        </Defs>

        {/* Subtle matte dial recess tint */}
        <Circle cx={cx} cy={cy} r={innerFaceR} fill={`url(#${dialGlowId})`} />

        {/* Outer machined concentric hairline bezel */}
        <Circle
          cx={cx}
          cy={cy}
          r={outerBezelR}
          stroke={bezelNeutral}
          strokeWidth={1}
          fill="none"
        />
        <Circle
          cx={cx}
          cy={cy}
          r={outerBezelR}
          stroke={`url(#${bezelGradId})`}
          strokeWidth={0.9}
          fill="none"
        />

        {/* Chapter divider hairline ring (separates ticks & arc track) */}
        {showTicks && (
          <Circle
            cx={cx}
            cy={cy}
            r={chapterR}
            stroke={bezelNeutral}
            strokeWidth={0.75}
            fill="none"
          />
        )}

        {/* Inner dial face hairline bezel */}
        <Circle
          cx={cx}
          cy={cy}
          r={innerFaceR}
          stroke={active ? color : bezelStrong}
          strokeOpacity={active ? 0.38 : 0.75}
          strokeWidth={0.85}
          fill="none"
        />

        {/* 4 Swiss reticle crosshair notches at 12 / 3 / 6 / 9 */}
        {reticles.map((r) => (
          <Line
            key={r.deg}
            x1={r.x1}
            y1={r.y1}
            x2={r.x2}
            y2={r.y2}
            stroke={active ? color : majorTickColor}
            strokeOpacity={active ? 0.72 : 0.55}
            strokeWidth={r.deg === 0 ? 1.8 : 1.1}
            strokeLinecap="butt"
          />
        ))}

        {/* 60 radial precision chronograph ticks */}
        {ticks.map((t) => {
          const lit = clamped > 0 && t.ratio <= clamped;
          const litColor = t.ratio > 0.65 ? endColor : color;
          return (
            <Line
              key={t.i}
              x1={t.x1}
              y1={t.y1}
              x2={t.x2}
              y2={t.y2}
              stroke={lit ? litColor : t.isMajor ? majorTickColor : tickColor}
              strokeOpacity={
                lit
                  ? t.isCardinal
                    ? 1
                    : t.isMajor
                    ? 0.92
                    : 0.72
                  : t.isCardinal
                  ? 0.82
                  : t.isMajor
                  ? 0.58
                  : 0.32
              }
              strokeWidth={t.isCardinal ? 2.1 : t.isMajor ? 1.45 : 0.9}
              strokeLinecap="butt"
            />
          );
        })}

        {/* Recessed track channel */}
        <Circle
          cx={cx}
          cy={cy}
          r={radius}
          stroke={trackColor}
          strokeWidth={strokeWidth}
          fill="none"
        />

        {/* Track outer edge hairline */}
        <Circle
          cx={cx}
          cy={cy}
          r={radius + strokeWidth / 2}
          stroke={bezelNeutral}
          strokeWidth={0.65}
          fill="none"
        />

        {/* Restrained luminous halo beneath active arc */}
        {clamped > 0 && (
          <Circle
            cx={cx}
            cy={cy}
            r={radius}
            stroke={`url(#${gradientId})`}
            strokeOpacity={active ? (isDark ? 0.24 : 0.16) : isDark ? 0.12 : 0.08}
            strokeWidth={strokeWidth + 6}
            fill="none"
            strokeDasharray={`${circumference} ${circumference}`}
            strokeDashoffset={dashOffset}
            strokeLinecap="round"
            transform={`rotate(-90 ${cx} ${cy})`}
          />
        )}

        {/* Sharp primary gradient progress arc */}
        {clamped > 0 && (
          <Circle
            cx={cx}
            cy={cy}
            r={radius}
            stroke={`url(#${gradientId})`}
            strokeWidth={strokeWidth}
            fill="none"
            strokeDasharray={`${circumference} ${circumference}`}
            strokeDashoffset={dashOffset}
            strokeLinecap="round"
            transform={`rotate(-90 ${cx} ${cy})`}
          />
        )}

        {/* Precision center spine hairline along arc */}
        {clamped > 0 && (
          <Circle
            cx={cx}
            cy={cy}
            r={radius}
            stroke="#FFFFFF"
            strokeOpacity={active ? (isDark ? 0.28 : 0.34) : 0.18}
            strokeWidth={Math.max(1, strokeWidth * 0.15)}
            fill="none"
            strokeDasharray={`${circumference} ${circumference}`}
            strokeDashoffset={dashOffset}
            strokeLinecap="round"
            transform={`rotate(-90 ${cx} ${cy})`}
          />
        )}

        {/* Glowing instrument head dot indicator */}
        {clamped > 0 && (
          <>
            <Circle
              cx={tipX}
              cy={tipY}
              r={strokeWidth * 1.45}
              fill={`url(#${tipHaloId})`}
            />
            <Circle
              cx={tipX}
              cy={tipY}
              r={strokeWidth * 0.56}
              fill={endColor}
              stroke={isDark ? '#FFFFFF' : '#000000'}
              strokeOpacity={isDark ? 0.72 : 0.18}
              strokeWidth={Math.max(0.85, strokeWidth * 0.1)}
            />
            <Circle
              cx={tipX}
              cy={tipY}
              r={strokeWidth * 0.28}
              fill="#FFFFFF"
            />
          </>
        )}
      </Svg>

      <View style={[styles.center, { width: centerSlotWidth }]}>{children}</View>
    </View>
  );
}

const PrecisionRing = React.memo(PrecisionRingBase);
export default PrecisionRing;

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  center: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
