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
 * - Soft recessed radial dial aura inside the ring
 * - Subtle outer bezel hairline
 * - 60 precision radial chronograph ticks (major every 5th)
 * - Dual-stop luminous gradient progress arc with wide outer glow halo
 * - Double-layer jewel tip bead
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

  return (
    <View style={[styles.wrap, { width: size, height: size }]}>
      <Svg width={size} height={size}>
        <Defs>
          <SvgLinearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor={color} />
            <Stop offset="100%" stopColor={endColor} />
          </SvgLinearGradient>
          <SvgRadialGradient id={radialId} cx="50%" cy="46%" r="54%">
            <Stop offset="0%" stopColor={color} stopOpacity={active ? 0.16 : 0.08} />
            <Stop offset="65%" stopColor={endColor} stopOpacity={active ? 0.06 : 0.02} />
            <Stop offset="100%" stopColor={color} stopOpacity={0} />
          </SvgRadialGradient>
        </Defs>

        {/* Soft recessed inner glow face */}
        <Circle cx={cx} cy={cy} r={innerFaceR} fill={`url(#${radialId})`} />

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

        {/* Subtle outer bezel ring */}
        <Circle
          cx={cx}
          cy={cy}
          r={tickOuterR}
          stroke={active ? `${color}3D` : trackColor}
          strokeWidth={1}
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
              strokeOpacity={lit ? (t.isMajor ? 1 : 0.72) : t.isMajor ? 0.58 : 0.28}
              strokeWidth={t.isMajor ? 2 : 1}
              strokeLinecap="round"
            />
          );
        })}

        {/* Recessed track ring */}
        <Circle
          cx={cx}
          cy={cy}
          r={radius}
          stroke={trackColor}
          strokeWidth={strokeWidth}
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
            strokeWidth={strokeWidth + 12}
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

        {/* Luminous double-layer tip jewel bead */}
        {clamped > 0 && (
          <>
            <Circle
              cx={tipX}
              cy={tipY}
              r={strokeWidth * 1.15}
              fill={endColor}
              fillOpacity={active ? 0.34 : 0.2}
            />
            <Circle
              cx={tipX}
              cy={tipY}
              r={strokeWidth * 0.65}
              fill={color}
              fillOpacity={0.6}
            />
            <Circle
              cx={tipX}
              cy={tipY}
              r={strokeWidth * 0.42}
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
