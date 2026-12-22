import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient as SvgLinearGradient, Stop } from 'react-native-svg';

const TICK_COUNT = 60;

/**
 * High-craft SVG chronograph progress ring (memoized + precomputed ticks) with:
 * - Subtle ambient glow halo
 * - 60 precision radial bezel ticks (major every 5th)
 * - Dual-stop gradient progress arc
 * - Luminous dual-layer tip indicator dot
 */
function PrecisionRingBase({
  size = 256,
  strokeWidth = 10,
  progress = 0,
  color = '#FF3B5C',
  secondaryColor,
  trackColor = 'rgba(255,255,255,0.08)',
  tickColor = 'rgba(255,255,255,0.22)',
  majorTickColor = 'rgba(255,255,255,0.45)',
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
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - clamped);
  const endColor = secondaryColor || color;

  // Precompute 60 radial tick endpoints once per geometry change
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

  // Endpoint dot coordinates (0 progress = 12 o'clock / -90 deg)
  const tipAngle = (clamped * 360 - 90) * (Math.PI / 180);
  const tipX = cx + radius * Math.cos(tipAngle);
  const tipY = cy + radius * Math.sin(tipAngle);

  return (
    <View style={[styles.wrap, { width: size, height: size }]}>
      <Svg width={size} height={size}>
        <Defs>
          <SvgLinearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor={color} />
            <Stop offset="100%" stopColor={endColor} />
          </SvgLinearGradient>
        </Defs>

        {/* Subtle outer bezel ring */}
        <Circle
          cx={cx}
          cy={cy}
          r={tickOuterR}
          stroke={active ? `${color}30` : trackColor}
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
              strokeOpacity={lit ? (t.isMajor ? 0.95 : 0.65) : t.isMajor ? 0.55 : 0.28}
              strokeWidth={t.isMajor ? 1.8 : 1}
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

        {/* Soft ambient halo under progress arc */}
        {clamped > 0 && (
          <Circle
            cx={cx}
            cy={cy}
            r={radius}
            stroke={color}
            strokeOpacity={active ? 0.26 : 0.14}
            strokeWidth={strokeWidth + 8}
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

        {/* Luminous tip indicator bead */}
        {clamped > 0 && (
          <>
            <Circle
              cx={tipX}
              cy={tipY}
              r={strokeWidth * 0.95}
              fill={endColor}
              fillOpacity={active ? 0.35 : 0.2}
            />
            <Circle
              cx={tipX}
              cy={tipY}
              r={strokeWidth * 0.48}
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
