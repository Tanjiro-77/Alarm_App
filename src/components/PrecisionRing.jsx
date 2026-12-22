import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient as SvgLinearGradient, Stop } from 'react-native-svg';

const TICK_COUNT = 60;

/**
 * High-craft SVG chronograph progress ring with:
 * - Subtle ambient glow halo
 * - 60 precision radial bezel ticks (major every 5th)
 * - Dual-stop gradient progress arc
 * - Luminous dual-layer tip indicator dot
 */
export default function PrecisionRing({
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
        {showTicks &&
          Array.from({ length: TICK_COUNT }).map((_, i) => {
            const isMajor = i % 5 === 0;
            const angle = (i * 6 - 90) * (Math.PI / 180);
            const innerR = tickOuterR - (isMajor ? 10 : 5);
            const outerR = tickOuterR - 2;
            const x1 = cx + innerR * Math.cos(angle);
            const y1 = cy + innerR * Math.sin(angle);
            const x2 = cx + outerR * Math.cos(angle);
            const y2 = cy + outerR * Math.sin(angle);
            const lit = clamped > 0 && i / TICK_COUNT <= clamped;

            return (
              <Line
                key={i}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={lit ? color : isMajor ? majorTickColor : tickColor}
                strokeOpacity={lit ? (isMajor ? 0.95 : 0.65) : isMajor ? 0.55 : 0.28}
                strokeWidth={isMajor ? 1.8 : 1}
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
