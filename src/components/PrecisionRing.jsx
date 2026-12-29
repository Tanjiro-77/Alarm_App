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

/**
 * High-craft SVG chronograph progress ring (memoized + precomputed ticks) with:
 * - Soft recessed Liquid Glass radial dial aura & subtle crystal dome gloss
 * - Specular dual-bezel hairlines (inner & outer)
 * - 60 precision radial chronograph ticks (major every 5th)
 * - Delicate glass track sheen & recessed groove bevel
 * - Dual-stop luminous gradient progress arc with wide ambient glow halo & specular filament
 * - Crisp glowing jewel arc cap with radial optical halo
 */
function PrecisionRingBase({
  size = 248,
  strokeWidth = 10,
  progress = 0,
  color = '#5B8DEF',
  secondaryColor = '#8B7EF8',
  trackColor = 'rgba(255,255,255,0.08)',
  tickColor = 'rgba(255,255,255,0.22)',
  majorTickColor = 'rgba(255,255,255,0.48)',
  showTicks = true,
  active = false,
  gradientId = 'precisionRingGrad',
  children,
}) {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));
  const cx = size / 2;
  const cy = size / 2;
  const tickOuterR = size / 2 - 4;
  const radius = tickOuterR - (showTicks ? 18 : 8) - strokeWidth / 2;
  const innerFaceR = Math.max(10, radius - strokeWidth * 1.15);
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - clamped);
  const endColor = secondaryColor || color;

  const ticks = useMemo(() => {
    if (!showTicks) return [];
    return Array.from({ length: TICK_COUNT }, (_, i) => {
      const isMajor = i % 5 === 0;
      const angle = (i * 6 - 90) * (Math.PI / 180);
      const innerR = tickOuterR - (isMajor ? 10 : 5);
      const outerR = tickOuterR - 2;
      return {
        i,
        ratio: i / TICK_COUNT,
        isMajor,
        x1: cx + innerR * Math.cos(angle),
        y1: cy + innerR * Math.sin(angle),
        x2: cx + outerR * Math.cos(angle),
        y2: cy + outerR * Math.sin(angle),
      };
    });
  }, [cx, cy, showTicks, tickOuterR]);

  const tipAngle = (clamped * 360 - 90) * (Math.PI / 180);
  const tipX = cx + radius * Math.cos(tipAngle);
  const tipY = cy + radius * Math.sin(tipAngle);
  const radialId = `${gradientId}-radial`;
  const bezelId = `${gradientId}-bezel`;
  const trackSheenId = `${gradientId}-trackSheen`;
  const tipHaloId = `${gradientId}-tipHalo`;
  const faceSheenId = `${gradientId}-faceSheen`;

  return (
    <View style={[styles.wrap, { width: size, height: size }]}>
      <Svg width={size} height={size}>
        <Defs>
          <SvgLinearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor={color} />
            <Stop offset="100%" stopColor={endColor} />
          </SvgLinearGradient>

          <SvgRadialGradient id={radialId} cx="50%" cy="44%" r="56%">
            <Stop offset="0%" stopColor={color} stopOpacity={active ? 0.18 : 0.09} />
            <Stop offset="62%" stopColor={endColor} stopOpacity={active ? 0.07 : 0.025} />
            <Stop offset="100%" stopColor={color} stopOpacity={0} />
          </SvgRadialGradient>

          <SvgLinearGradient id={faceSheenId} x1="15%" y1="0%" x2="72%" y2="78%">
            <Stop offset="0%" stopColor="#FFFFFF" stopOpacity={active ? 0.08 : 0.055} />
            <Stop offset="48%" stopColor="#FFFFFF" stopOpacity={0.015} />
            <Stop offset="100%" stopColor="#FFFFFF" stopOpacity={0} />
          </SvgLinearGradient>

          <SvgLinearGradient id={bezelId} x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor="#FFFFFF" stopOpacity={active ? 0.42 : 0.28} />
            <Stop offset="45%" stopColor={color} stopOpacity={active ? 0.24 : 0.1} />
            <Stop offset="100%" stopColor="#FFFFFF" stopOpacity={active ? 0.2 : 0.12} />
          </SvgLinearGradient>

          <SvgLinearGradient id={trackSheenId} x1="8%" y1="0%" x2="92%" y2="100%">
            <Stop offset="0%" stopColor="#FFFFFF" stopOpacity={0.28} />
            <Stop offset="34%" stopColor="#FFFFFF" stopOpacity={0.05} />
            <Stop offset="68%" stopColor="#FFFFFF" stopOpacity={0.02} />
            <Stop offset="100%" stopColor="#FFFFFF" stopOpacity={0.18} />
          </SvgLinearGradient>

          <SvgRadialGradient id={tipHaloId} cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor="#FFFFFF" stopOpacity={0.95} />
            <Stop offset="28%" stopColor={endColor} stopOpacity={active ? 0.85 : 0.65} />
            <Stop offset="62%" stopColor={color} stopOpacity={active ? 0.36 : 0.22} />
            <Stop offset="100%" stopColor={endColor} stopOpacity={0} />
          </SvgRadialGradient>
        </Defs>

        {/* Soft recessed inner glow face */}
        <Circle cx={cx} cy={cy} r={innerFaceR} fill={`url(#${radialId})`} />

        {/* Subtle crystal dome gloss inside inner face */}
        <Circle cx={cx} cy={cy} r={innerFaceR} fill={`url(#${faceSheenId})`} />

        {/* Subtle inner glass bezel ring */}
        <Circle
          cx={cx}
          cy={cy}
          r={innerFaceR}
          stroke={active ? `${color}28` : trackColor}
          strokeOpacity={active ? 0.8 : 0.55}
          strokeWidth={1}
          fill="none"
        />
        <Circle
          cx={cx}
          cy={cy}
          r={innerFaceR}
          stroke={`url(#${bezelId})`}
          strokeWidth={0.8}
          fill="none"
        />

        {/* Subtle outer glass bezel ring */}
        <Circle
          cx={cx}
          cy={cy}
          r={tickOuterR}
          stroke={active ? `${color}3D` : trackColor}
          strokeWidth={1}
          fill="none"
        />
        <Circle
          cx={cx}
          cy={cy}
          r={tickOuterR}
          stroke={`url(#${bezelId})`}
          strokeWidth={0.8}
          fill="none"
        />

        {/* 60 radial precision chronograph ticks */}
        {ticks.map((t) => {
          const lit = clamped > 0 && t.ratio <= clamped;
          return (
            <Line
              key={t.i}
              x1={t.x1}
              y1={t.y1}
              x2={t.x2}
              y2={t.y2}
              stroke={lit ? color : t.isMajor ? majorTickColor : tickColor}
              strokeOpacity={lit ? (t.isMajor ? 1 : 0.78) : t.isMajor ? 0.62 : 0.3}
              strokeWidth={t.isMajor ? 2 : 1}
              strokeLinecap="round"
            />
          );
        })}

        {/* Recessed glass track outer bevel hairline */}
        <Circle
          cx={cx}
          cy={cy}
          r={radius + strokeWidth / 2}
          stroke={`url(#${trackSheenId})`}
          strokeWidth={0.9}
          fill="none"
        />

        {/* Recessed track ring */}
        <Circle
          cx={cx}
          cy={cy}
          r={radius}
          stroke={trackColor}
          strokeWidth={strokeWidth}
          fill="none"
        />

        {/* Delicate glass sheen hugging the track */}
        <Circle
          cx={cx}
          cy={cy}
          r={radius}
          stroke={`url(#${trackSheenId})`}
          strokeWidth={Math.max(1.2, strokeWidth * 0.28)}
          fill="none"
        />

        {/* Recessed glass track inner bevel hairline */}
        <Circle
          cx={cx}
          cy={cy}
          r={Math.max(1, radius - strokeWidth / 2)}
          stroke="#FFFFFF"
          strokeOpacity={0.08}
          strokeWidth={0.75}
          fill="none"
        />

        {/* Wide outer ambient glow under progress arc */}
        {clamped > 0 && (
          <Circle
            cx={cx}
            cy={cy}
            r={radius}
            stroke={`url(#${gradientId})`}
            strokeOpacity={active ? 0.28 : 0.14}
            strokeWidth={strokeWidth + 14}
            fill="none"
            strokeDasharray={`${circumference} ${circumference}`}
            strokeDashoffset={dashOffset}
            strokeLinecap="round"
            transform={`rotate(-90 ${cx} ${cy})`}
          />
        )}

        {/* Tighter luminous core halo */}
        {clamped > 0 && (
          <Circle
            cx={cx}
            cy={cy}
            r={radius}
            stroke={`url(#${gradientId})`}
            strokeOpacity={active ? 0.32 : 0.18}
            strokeWidth={strokeWidth + 5}
            fill="none"
            strokeDasharray={`${circumference} ${circumference}`}
            strokeDashoffset={dashOffset}
            strokeLinecap="round"
            transform={`rotate(-90 ${cx} ${cy})`}
          />
        )}

        {/* Primary gradient progress arc */}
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

        {/* Specular liquid glass filament along arc spine */}
        {clamped > 0 && (
          <Circle
            cx={cx}
            cy={cy}
            r={radius}
            stroke="#FFFFFF"
            strokeOpacity={active ? 0.36 : 0.26}
            strokeWidth={Math.max(1.2, strokeWidth * 0.22)}
            fill="none"
            strokeDasharray={`${circumference} ${circumference}`}
            strokeDashoffset={dashOffset}
            strokeLinecap="round"
            transform={`rotate(-90 ${cx} ${cy})`}
          />
        )}

        {/* Crisp glowing jewel arc cap */}
        {clamped > 0 && (
          <>
            <Circle
              cx={tipX}
              cy={tipY}
              r={strokeWidth * 1.48}
              fill={`url(#${tipHaloId})`}
            />
            <Circle
              cx={tipX}
              cy={tipY}
              r={strokeWidth * 0.62}
              fill={endColor}
              fillOpacity={0.78}
              stroke="#FFFFFF"
              strokeOpacity={0.62}
              strokeWidth={Math.max(0.75, strokeWidth * 0.09)}
            />
            <Circle
              cx={tipX}
              cy={tipY}
              r={strokeWidth * 0.36}
              fill="#FFFFFF"
            />
          </>
        )}
      </Svg>

      <View style={styles.center}>{children}</View>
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
