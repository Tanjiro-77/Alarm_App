import React, { useId, useMemo } from 'react';
import { View } from 'react-native';
import Svg, {
  Circle,
  ClipPath,
  Defs,
  Ellipse,
  G,
  Line,
  LinearGradient,
  RadialGradient,
  Stop,
} from 'react-native-svg';
import { isLightSurface } from './LiquidGlass';

const DEFAULT_THEME = {
  card: '#141A29',
  cardElevated: '#1B2336',
  cardBorder: 'rgba(156,186,248,0.16)',
  text: '#F5F8FF',
  textMuted: '#6D7F9E',
  accent: '#6394FF',
  accentGradEnd: '#9A82FF',
};

export default function AnalogDial({ date, size = 112, theme, showSeconds = true }) {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const gradientId = `dialGlow_${uid}`;
  const bezelId = `dialBezel_${uid}`;
  const innerRimId = `dialInnerRim_${uid}`;
  const glossId = `dialGloss_${uid}`;
  const bounceId = `dialBounce_${uid}`;
  const clipId = `dialClip_${uid}`;

  const t = { ...DEFAULT_THEME, ...(theme || {}) };
  const isLight =
    typeof t.isDark === 'boolean' ? !t.isDark : isLightSurface(t.card);

  const safeDate = date instanceof Date ? date : new Date();
  const hours = safeDate.getHours() % 12;
  const minutes = safeDate.getMinutes();
  const seconds = safeDate.getSeconds();

  const scale = size / 112;
  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2 - Math.max(4, 6 * scale);
  const outerHaloR = r + Math.max(1.5, 2.5 * scale);
  const innerBevelR = Math.max(4, r - Math.max(1.4, 2 * scale));

  const secondAngle = seconds * 6;
  const minuteAngle = minutes * 6 + seconds * 0.1;
  const hourAngle = hours * 30 + minutes * 0.5;

  const ticks = useMemo(() => {
    const majorLen = 8.5 * scale;
    const minorLen = 4.5 * scale;
    const outer = r - 3.2 * scale;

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

  const shadowColor = isLight ? 'rgba(15,23,42,0.16)' : 'rgba(0,0,0,0.48)';
  const tickRefractColor = isLight ? '#FFFFFF' : '#DDEAFF';

  return (
    <View
      style={{ width: size, height: size }}
      accessibilityRole="image"
      accessibilityLabel={`Analog clock showing ${timeLabel}`}
    >
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <Defs>
          <RadialGradient id={gradientId} cx="46%" cy="38%" r="58%">
            <Stop
              offset="0%"
              stopColor={t.accent}
              stopOpacity={isLight ? '0.14' : '0.24'}
            />
            <Stop
              offset="68%"
              stopColor={t.cardElevated || t.card}
              stopOpacity={isLight ? '0.72' : '0.52'}
            />
            <Stop
              offset="100%"
              stopColor={t.card}
              stopOpacity={isLight ? '0.94' : '0.96'}
            />
          </RadialGradient>

          <LinearGradient id={bezelId} x1="8%" y1="0%" x2="92%" y2="100%">
            <Stop
              offset="0%"
              stopColor="#FFFFFF"
              stopOpacity={isLight ? '0.98' : '0.52'}
            />
            <Stop
              offset="38%"
              stopColor={t.accent}
              stopOpacity={isLight ? '0.22' : '0.28'}
            />
            <Stop
              offset="74%"
              stopColor={t.cardBorder || '#94A3B8'}
              stopOpacity={isLight ? '0.45' : '0.35'}
            />
            <Stop
              offset="100%"
              stopColor="#FFFFFF"
              stopOpacity={isLight ? '0.72' : '0.26'}
            />
          </LinearGradient>

          <LinearGradient id={innerRimId} x1="15%" y1="0%" x2="85%" y2="100%">
            <Stop
              offset="0%"
              stopColor="#FFFFFF"
              stopOpacity={isLight ? '0.85' : '0.24'}
            />
            <Stop offset="50%" stopColor="#FFFFFF" stopOpacity="0" />
            <Stop
              offset="100%"
              stopColor={t.accentGradEnd || t.accent}
              stopOpacity={isLight ? '0.18' : '0.2'}
            />
          </LinearGradient>

          <LinearGradient id={glossId} x1="35%" y1="0%" x2="55%" y2="100%">
            <Stop
              offset="0%"
              stopColor="#FFFFFF"
              stopOpacity={isLight ? '0.62' : '0.26'}
            />
            <Stop
              offset="52%"
              stopColor="#FFFFFF"
              stopOpacity={isLight ? '0.2' : '0.07'}
            />
            <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </LinearGradient>

          <RadialGradient id={bounceId} cx="55%" cy="88%" r="55%">
            <Stop
              offset="0%"
              stopColor={t.accent}
              stopOpacity={isLight ? '0.14' : '0.22'}
            />
            <Stop offset="100%" stopColor={t.accent} stopOpacity="0" />
          </RadialGradient>

          <ClipPath id={clipId}>
            <Circle cx={cx} cy={cy} r={Math.max(1, r - 0.6 * scale)} />
          </ClipPath>
        </Defs>

        {/* Subtle frosted outer bezel halo */}
        <Circle
          cx={cx}
          cy={cy}
          r={outerHaloR}
          fill={isLight ? 'rgba(255,255,255,0.42)' : 'rgba(218,232,255,0.05)'}
          stroke={isLight ? 'rgba(15,23,42,0.08)' : 'rgba(218,232,255,0.14)'}
          strokeWidth={Math.max(0.75, 0.9 * scale)}
        />

        {/* Primary frosted dial face & specular bezel */}
        <Circle
          cx={cx}
          cy={cy}
          r={r}
          fill={`url(#${gradientId})`}
          stroke={`url(#${bezelId})`}
          strokeWidth={Math.max(1.1, 1.5 * scale)}
        />

        {/* Inner optical bevel ring */}
        <Circle
          cx={cx}
          cy={cy}
          r={innerBevelR}
          fill="none"
          stroke={`url(#${innerRimId})`}
          strokeWidth={Math.max(0.75, 1 * scale)}
        />

        {/* Crisp Hour Ticks with delicate glass refraction */}
        {ticks.map((tick) => (
          <G key={tick.deg}>
            {/* Ambient refraction aura under tick */}
            <Line
              x1={tick.x1}
              y1={tick.y1}
              x2={tick.x2}
              y2={tick.y2}
              stroke={tick.isMajor ? t.accent : tickRefractColor}
              strokeOpacity={
                tick.isMajor
                  ? isLight
                    ? 0.22
                    : 0.34
                  : isLight
                    ? 0.35
                    : 0.14
              }
              strokeWidth={Math.max(2, (tick.isMajor ? 4.2 : 2.6) * scale)}
              strokeLinecap="round"
            />
            {/* Crisp etched specular edge highlight */}
            <Line
              x1={tick.x1 + 0.35 * scale}
              y1={tick.y1 + 0.45 * scale}
              x2={tick.x2 + 0.35 * scale}
              y2={tick.y2 + 0.45 * scale}
              stroke={tickRefractColor}
              strokeOpacity={
                tick.isMajor
                  ? isLight
                    ? 0.72
                    : 0.28
                  : isLight
                    ? 0.48
                    : 0.16
              }
              strokeWidth={Math.max(0.9, (tick.isMajor ? 1.8 : 1.05) * scale)}
              strokeLinecap="round"
            />
            {/* Primary foreground tick */}
            <Line
              x1={tick.x1}
              y1={tick.y1}
              x2={tick.x2}
              y2={tick.y2}
              stroke={tick.isMajor ? t.text : t.textMuted}
              strokeOpacity={tick.isMajor ? 0.94 : 0.62}
              strokeWidth={Math.max(1, (tick.isMajor ? 2 : 1.1) * scale)}
              strokeLinecap="round"
            />
          </G>
        ))}

        {/* Hour Hand (subtle depth shadow + crisp blade) */}
        <G transform={`rotate(${hourAngle} ${cx} ${cy})`}>
          <Line
            x1={cx}
            y1={cy + 4 * scale + 0.8 * scale}
            x2={cx}
            y2={cy - r * 0.48 + 0.8 * scale}
            stroke={shadowColor}
            strokeWidth={Math.max(2.6, 3.8 * scale)}
            strokeLinecap="round"
          />
          <Line
            x1={cx}
            y1={cy + 4 * scale}
            x2={cx}
            y2={cy - r * 0.48}
            stroke={t.text}
            strokeWidth={Math.max(2, 3 * scale)}
            strokeLinecap="round"
          />
        </G>

        {/* Minute Hand (subtle depth shadow + crisp blade) */}
        <G transform={`rotate(${minuteAngle} ${cx} ${cy})`}>
          <Line
            x1={cx}
            y1={cy + 5 * scale + 0.9 * scale}
            x2={cx}
            y2={cy - r * 0.72 + 0.9 * scale}
            stroke={shadowColor}
            strokeWidth={Math.max(2.1, 2.9 * scale)}
            strokeLinecap="round"
          />
          <Line
            x1={cx}
            y1={cy + 5 * scale}
            x2={cx}
            y2={cy - r * 0.72}
            stroke={t.text}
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
              stroke={t.accent}
              strokeOpacity={0.28}
              strokeWidth={Math.max(2.2, 3.1 * scale)}
              strokeLinecap="round"
            />
            <Line
              x1={cx}
              y1={cy + 8 * scale}
              x2={cx}
              y2={cy - r * 0.82}
              stroke={t.accent}
              strokeWidth={Math.max(1, 1.3 * scale)}
              strokeLinecap="round"
            />
            <Circle
              cx={cx}
              cy={cy + 8.5 * scale}
              r={Math.max(1.1, 1.7 * scale)}
              fill={t.accent}
            />
          </G>
        )}

        {/* Layered Optical Center Jewel Cap */}
        <Circle
          cx={cx}
          cy={cy}
          r={Math.max(3.6, 5.2 * scale)}
          fill={t.accent}
          fillOpacity={0.22}
        />
        <Circle
          cx={cx}
          cy={cy}
          r={Math.max(2.5, 3.6 * scale)}
          fill={t.accent}
          stroke="#FFFFFF"
          strokeOpacity={0.48}
          strokeWidth={Math.max(0.6, 0.8 * scale)}
        />
        <Circle
          cx={cx}
          cy={cy}
          r={Math.max(1, 1.35 * scale)}
          fill="#FFFFFF"
          fillOpacity={0.92}
        />

        {/* Smooth specular crystal glass gloss overlay */}
        <G clipPath={`url(#${clipId})`}>
          <Circle cx={cx} cy={cy} r={r} fill={`url(#${bounceId})`} />
          <Ellipse
            cx={cx - r * 0.06}
            cy={cy - r * 0.42}
            rx={r * 0.94}
            ry={r * 0.62}
            fill={`url(#${glossId})`}
          />
          <Ellipse
            cx={cx - r * 0.24}
            cy={cy - r * 0.56}
            rx={r * 0.42}
            ry={r * 0.16}
            fill="#FFFFFF"
            fillOpacity={isLight ? 0.34 : 0.14}
            transform={`rotate(-22 ${cx - r * 0.24} ${cy - r * 0.56})`}
          />
        </G>
      </Svg>
    </View>
  );
}
