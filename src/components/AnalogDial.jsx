import React, { useId, useMemo } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, G, Line, RadialGradient, Stop } from 'react-native-svg';

export default function AnalogDial({ date, size = 112, theme, showSeconds = true }) {
  const rawId = useId();
  const gradientId = `dialGlow_${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  const safeDate = date instanceof Date ? date : new Date();
  const hours = safeDate.getHours() % 12;
  const minutes = safeDate.getMinutes();
  const seconds = safeDate.getSeconds();

  const scale = size / 112;
  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2 - Math.max(4, 6 * scale);

  const secondAngle = seconds * 6;
  const minuteAngle = minutes * 6 + seconds * 0.1;
  const hourAngle = hours * 30 + minutes * 0.5;

  const ticks = useMemo(() => {
    const majorLen = 8.5 * scale;
    const minorLen = 4.5 * scale;
    const outer = r - 2.5 * scale;

    return Array.from({ length: 12 }, (_, i) => {
      const deg = i * 30;
      const isMajor = deg % 90 === 0;
      const rad = ((deg - 90) * Math.PI) / 180;
      const inner = outer - (isMajor ? majorLen : minorLen);

      return {
        deg,
        isMajor,
        x1: cx + Math.cos(rad) * inner,
        y1: cy + Math.sin(rad) * inner,
        x2: cx + Math.cos(rad) * outer,
        y2: cy + Math.sin(rad) * outer,
      };
    });
  }, [cx, cy, r, scale]);

  const timeLabel = safeDate.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <View
      style={{ width: size, height: size }}
      accessibilityRole="image"
      accessibilityLabel={`Analog clock showing ${timeLabel}`}
    >
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <Defs>
          <RadialGradient id={gradientId} cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor={theme.accent} stopOpacity="0.2" />
            <Stop
              offset="72%"
              stopColor={theme.cardElevated || theme.card}
              stopOpacity="0.45"
            />
            <Stop offset="100%" stopColor={theme.card} stopOpacity="0.96" />
          </RadialGradient>
        </Defs>

        {/* Outer Bezel */}
        <Circle
          cx={cx}
          cy={cy}
          r={r}
          fill={`url(#${gradientId})`}
          stroke={theme.cardBorder}
          strokeWidth={Math.max(1, 1.4 * scale)}
        />

        {/* Hour Ticks */}
        {ticks.map((t) => (
          <Line
            key={t.deg}
            x1={t.x1}
            y1={t.y1}
            x2={t.x2}
            y2={t.y2}
            stroke={t.isMajor ? theme.text : theme.textMuted}
            strokeOpacity={t.isMajor ? 0.9 : 0.55}
            strokeWidth={Math.max(1, (t.isMajor ? 2 : 1.1) * scale)}
            strokeLinecap="round"
          />
        ))}

        {/* Hour Hand */}
        <G transform={`rotate(${hourAngle} ${cx} ${cy})`}>
          <Line
            x1={cx}
            y1={cy + 4 * scale}
            x2={cx}
            y2={cy - r * 0.48}
            stroke={theme.text}
            strokeWidth={Math.max(2, 3 * scale)}
            strokeLinecap="round"
          />
        </G>

        {/* Minute Hand */}
        <G transform={`rotate(${minuteAngle} ${cx} ${cy})`}>
          <Line
            x1={cx}
            y1={cy + 5 * scale}
            x2={cx}
            y2={cy - r * 0.72}
            stroke={theme.text}
            strokeWidth={Math.max(1.5, 2.1 * scale)}
            strokeLinecap="round"
          />
        </G>

        {/* Second Hand */}
        {showSeconds && (
          <G transform={`rotate(${secondAngle} ${cx} ${cy})`}>
            <Line
              x1={cx}
              y1={cy + 8 * scale}
              x2={cx}
              y2={cy - r * 0.82}
              stroke={theme.accent}
              strokeWidth={Math.max(1, 1.3 * scale)}
              strokeLinecap="round"
            />
          </G>
        )}

        {/* Layered Center Cap */}
        <Circle cx={cx} cy={cy} r={Math.max(2.5, 3.6 * scale)} fill={theme.accent} />
        <Circle cx={cx} cy={cy} r={Math.max(1, 1.3 * scale)} fill={theme.card} />
      </Svg>
    </View>
  );
}