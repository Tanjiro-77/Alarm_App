import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient as SvgLinearGradient, Stop } from 'react-native-svg';

const TICK_COUNT = 60;

/**
 * Calm high-precision SVG chronograph ring with subtle matte glow,
 * 60 bezel ticks, dual-stop gradient arc, and refined tip indicator.
 */
function PrecisionRingBase({
  size = 224,
  strokeWidth = 8.5,
  progress = 0,
  color = '#7DA4E8',
  secondaryColor,
  trackColor = 'rgba(214,224,245,0.08)',
  tickColor = 'rgba(214,224,245,0.20)',
  majorTickColor = 'rgba(214,224,245,0.40)',
  tipCenterColor = '#E4E8F0',
  showTicks = true,
  active = false,
  gradientId = 'precisionRingGrad',
  children,
}) {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));
  const cx = size / 2;
  const cy = size / 2;
  const tickOuterR = size / 2 - 3;
  const tickGap = size < 205 ? 14 : 16;
  const radius = Math.max(20, tickOuterR - (showTicks ? tickGap : 7) - strokeWidth / 2);
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - clamped);
  const endColor = secondaryColor || color;

  const ticks = useMemo(() => {
    if (!showTicks) return [];
    const majorLen = size < 205 ? 7.5 : 9;
    const minorLen = size < 205 ? 4 : 4.5;
    return Array.from({ length: TICK_COUNT }, (_, i) => {
      const isMajor = i % 5 === 0;
      const angle = (i * 6 - 90) * (Math.PI / 180);
      const innerR = tickOuterR - (isMajor ? majorLen : minorLen);
      const outerR = tickOuterR - 1.5;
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
  }, [cx, cy, showTicks, size, tickOuterR]);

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

        {/* Subtle outer bezel circle */}
        <Circle
          cx={cx}
          cy={cy}
          r={tickOuterR}
          stroke={active ? `${color}2C` : trackColor}
          strokeWidth={1}
          fill="none"
        />

        {/* 60 radial precision bezel ticks */}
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
              strokeOpacity={lit ? (t.isMajor ? 0.85 : 0.5) : t.isMajor ? 0.45 : 0.22}
              strokeWidth={t.isMajor ? 1.5 : 0.9}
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

        {/* Very gentle ambient halo */}
        {clamped > 0 && (
          <Circle
            cx={cx}
            cy={cy}
            r={radius}
            stroke={color}
            strokeOpacity={active ? 0.16 : 0.09}
            strokeWidth={strokeWidth + 6}
            fill="none"
            strokeDasharray={`${circumference} ${circumference}`}
            strokeDashoffset={dashOffset}
            strokeLinecap="round"
            transform={`rotate(-90 ${cx} ${cy})`}
          />
        )}

        {/* Primary soft gradient progress arc */}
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

        {/* Refined tip indicator dot */}
        {clamped > 0 && (
          <>
            <Circle
              cx={tipX}
              cy={tipY}
              r={strokeWidth * 0.88}
              fill={endColor}
              fillOpacity={active ? 0.28 : 0.16}
            />
            <Circle
              cx={tipX}
              cy={tipY}
              r={strokeWidth * 0.42}
              fill={tipCenterColor}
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
