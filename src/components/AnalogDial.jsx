import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, G, Line, Defs, RadialGradient, Stop } from 'react-native-svg';

export default function AnalogDial({ date, size = 112, theme }) {
  const hours = date.getHours() % 12;
  const minutes = date.getMinutes();
  const seconds = date.getSeconds();

  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2 - 6;

  const secondAngle = seconds * 6;
  const minuteAngle = minutes * 6 + seconds * 0.1;
  const hourAngle = hours * 30 + minutes * 0.5;

  const ticks = Array.from({ length: 12 }, (_, i) => i * 30);

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <Defs>
          <RadialGradient id="dialGlow" cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor={theme.accent} stopOpacity="0.22" />
            <Stop offset="75%" stopColor={theme.cardElevated} stopOpacity="0.4" />
            <Stop offset="100%" stopColor={theme.card} stopOpacity="0.95" />
          </RadialGradient>
        </Defs>

        <Circle
          cx={cx}
          cy={cy}
          r={r}
          fill="url(#dialGlow)"
          stroke={theme.cardBorder}
          strokeWidth={1.5}
        />

        {ticks.map((deg) => {
          const isMajor = deg % 90 === 0;
          const rad = ((deg - 90) * Math.PI) / 180;
          const inner = r - (isMajor ? 9 : 5);
          const outer = r - 2;
          return (
            <Line
              key={deg}
              x1={cx + Math.cos(rad) * inner}
              y1={cy + Math.sin(rad) * inner}
              x2={cx + Math.cos(rad) * outer}
              y2={cy + Math.sin(rad) * outer}
              stroke={isMajor ? theme.text : theme.textMuted}
              strokeWidth={isMajor ? 2 : 1}
              strokeLinecap="round"
            />
          );
        })}

        {/* Hour Hand */}
        <G transform={`rotate(${hourAngle} ${cx} ${cy})`}>
          <Line
            x1={cx}
            y1={cy + 4}
            x2={cx}
            y2={cy - r * 0.48}
            stroke={theme.text}
            strokeWidth={3.2}
            strokeLinecap="round"
          />
        </G>

        {/* Minute Hand */}
        <G transform={`rotate(${minuteAngle} ${cx} ${cy})`}>
          <Line
            x1={cx}
            y1={cy + 5}
            x2={cx}
            y2={cy - r * 0.72}
            stroke={theme.text}
            strokeWidth={2.2}
            strokeLinecap="round"
          />
        </G>

        {/* Second Hand */}
        <G transform={`rotate(${secondAngle} ${cx} ${cy})`}>
          <Line
            x1={cx}
            y1={cy + 8}
            x2={cx}
            y2={cy - r * 0.82}
            stroke={theme.accent}
            strokeWidth={1.4}
            strokeLinecap="round"
          />
        </G>

        <Circle cx={cx} cy={cy} r={3.5} fill={theme.accent} />
      </Svg>
    </View>
  );
}
