import React, { useId, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  G,
  Line,
  LinearGradient,
  Polygon,
  Stop,
} from 'react-native-svg';
import { isLightSurface } from './LiquidGlass';

const DEFAULT_THEME = {
  isDark: true,
  bgSecondary: '#141416',
  surfaceSunken: '#0C0C0E',
  card: '#1C1C1E',
  cardElevated: '#2C2C2E',
  cardBorder: 'rgba(255,255,255,0.095)',
  rim: 'rgba(255,255,255,0.16)',
  text: '#FAFAF9',
  textSecondary: '#B4B4BF',
  textMuted: '#72727F',
  accent: '#0A84FF',
  accentGradEnd: '#64D2FF',
};

function pad2(n) {
  return String(Math.floor(Math.abs(n))).padStart(2, '0');
}

/**
 * MORNIX v2 — Braun / Swiss Railway Chronograph Analog Dial.
 * Matte instrument dial plate with razor hairline outer bezel, stepped
 * chapter ring, 60-tick baton indices, bold architectural hands, signal
 * accent second hand with railway disc & counterweight tail, machined
 * center jewel cap, and crisp digital sub-readout aperture.
 */
export default function AnalogDial({ date, size = 112, theme, showSeconds = true }) {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const bezelGradId = `swBezel_${uid}`;
  const plateGradId = `swPlate_${uid}`;
  const crystalGradId = `swCrystal_${uid}`;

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

  const outerBezelR = size / 2 - Math.max(1.5, 2 * scale);
  const chapterOuterR = outerBezelR - Math.max(2.2, 3.2 * scale);
  const plateR = chapterOuterR - Math.max(1.1, 1.5 * scale);
  const calRingR = plateR * 0.56;

  const secondAngle = seconds * 6;
  const minuteAngle = minutes * 6 + seconds * 0.1;
  const hourAngle = hours * 30 + minutes * 0.5;

  const ticks = useMemo(() => {
    const outer = plateR - 1.8 * scale;
    const quarterLen = 9.4 * scale;
    const hourLen = 6.8 * scale;
    const minLen = 3.2 * scale;
    const includeMinor = size >= 58;

    const list = [];
    for (let i = 0; i < 60; i += 1) {
      const isQuarter = i % 15 === 0;
      const isHour = i % 5 === 0;
      if (!isHour && !includeMinor) continue;

      const deg = i * 6;
      const rad = ((deg - 90) * Math.PI) / 180;
      const len = isQuarter ? quarterLen : isHour ? hourLen : minLen;
      const inner = outer - len;

      list.push({
        i,
        isQuarter,
        isHour,
        isTwelve: i === 0,
        x1: cx + Math.cos(rad) * inner,
        y1: cy + Math.sin(rad) * inner,
        x2: cx + Math.cos(rad) * outer,
        y2: cy + Math.sin(rad) * outer,
      });
    }
    return list;
  }, [cx, cy, plateR, scale, size]);

  // Precompute architectural hand blade polygons (pointing 12 o'clock before rotation)
  const handGeometry = useMemo(() => {
    const hourTail = 7.5 * scale;
    const hourTip = plateR * 0.50;
    const hourBaseW = 2.4 * scale;
    const hourTipW = 1.65 * scale;
    const hourPoints = [
      `${cx - hourBaseW},${cy + hourTail}`,
      `${cx + hourBaseW},${cy + hourTail}`,
      `${cx + hourTipW},${cy - hourTip}`,
      `${cx - hourTipW},${cy - hourTip}`,
    ].join(' ');

    const minTail = 9.2 * scale;
    const minTip = plateR * 0.77;
    const minBaseW = 1.85 * scale;
    const minTipW = 1.15 * scale;
    const minPoints = [
      `${cx - minBaseW},${cy + minTail}`,
      `${cx + minBaseW},${cy + minTail}`,
      `${cx + minTipW},${cy - minTip}`,
      `${cx - minTipW},${cy - minTip}`,
    ].join(' ');

    // Subtle 12 o'clock Swiss datum triangle at top inner chapter edge
    const pipTopY = cy - plateR + 0.6 * scale;
    const pipH = 3.2 * scale;
    const pipHalfW = 2.4 * scale;
    const twelvePip = [
      `${cx - pipHalfW},${pipTopY}`,
      `${cx + pipHalfW},${pipTopY}`,
      `${cx},${pipTopY + pipH}`,
    ].join(' ');

    return {
      hourPoints,
      hourTip,
      minPoints,
      minTip,
      twelvePip,
    };
  }, [cx, cy, plateR, scale]);

  const timeLabel = safeDate.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
  const digitalReadout = `${pad2(safeDate.getHours())}:${pad2(minutes)}`;
  const showDigitalAperture = size >= 92;

  const bezelStroke = isLight ? 'rgba(60, 60, 67, 0.16)' : (t.rim || 'rgba(255,255,255,0.16)');
  const chapterStroke = isLight ? 'rgba(60, 60, 67, 0.08)' : 'rgba(255,255,255,0.07)';
  const plateTop = isLight ? '#FFFFFF' : (t.surfaceSunken || t.bgSecondary || '#0E0E13');
  const plateBottom = isLight ? '#F6F3ED' : (t.card || '#1C1C1E');
  const bezelTop = isLight ? '#FAF8F4' : (t.cardElevated || '#2C2C2E');
  const bezelBottom = isLight ? '#E6E0D6' : (t.surfaceSunken || '#0C0C0E');
  const shadowColor = isLight ? 'rgba(60, 60, 67, 0.20)' : 'rgba(0,0,0,0.62)';
  const handSlotColor = isLight ? '#FFFFFF' : (t.bgSecondary || '#0C0C0E');
  const collarFill = isLight ? '#1C1C22' : '#0B0B0E';
  const apertureBg = isLight ? 'rgba(118,118,128,0.12)' : 'rgba(0,0,0,0.34)';
  const apertureBorder = isLight ? 'rgba(60, 60, 67, 0.14)' : 'rgba(255,255,255,0.12)';
  const accentColor = t.accent || '#0A84FF';

  return (
    <View
      style={[styles.container, { width: size, height: size }]}
      accessibilityRole="image"
      accessibilityLabel={`Analog clock showing ${timeLabel}`}
    >
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <Defs>
          <LinearGradient id={bezelGradId} x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor={bezelTop} />
            <Stop offset="100%" stopColor={bezelBottom} />
          </LinearGradient>

          <LinearGradient id={plateGradId} x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor={plateTop} />
            <Stop offset="100%" stopColor={plateBottom} />
          </LinearGradient>

          <LinearGradient id={crystalGradId} x1="18%" y1="0%" x2="82%" y2="100%">
            <Stop
              offset="0%"
              stopColor="#FFFFFF"
              stopOpacity={isLight ? 0.22 : 0.045}
            />
            <Stop offset="42%" stopColor="#FFFFFF" stopOpacity={0} />
            <Stop offset="100%" stopColor="#000000" stopOpacity={isLight ? 0.02 : 0.08} />
          </LinearGradient>
        </Defs>

        {/* Machined outer bezel ring */}
        <Circle
          cx={cx}
          cy={cy}
          r={outerBezelR}
          fill={`url(#${bezelGradId})`}
          stroke={bezelStroke}
          strokeWidth={Math.max(0.9, 1.1 * scale)}
        />

        {/* Stepped inner chapter bezel hairline */}
        <Circle
          cx={cx}
          cy={cy}
          r={chapterOuterR}
          fill={isLight ? '#EFEAE1' : (t.bg || '#000000')}
          stroke={chapterStroke}
          strokeWidth={Math.max(0.6, 0.75 * scale)}
        />

        {/* Matte chronograph dial plate */}
        <Circle
          cx={cx}
          cy={cy}
          r={plateR}
          fill={`url(#${plateGradId})`}
          stroke={isLight ? 'rgba(60, 60, 67, 0.09)' : 'rgba(255,255,255,0.06)'}
          strokeWidth={Math.max(0.6, 0.7 * scale)}
        />

        {/* Subtle inner calibration hairline ring */}
        <Circle
          cx={cx}
          cy={cy}
          r={calRingR}
          fill="none"
          stroke={isLight ? 'rgba(60, 60, 67, 0.08)' : 'rgba(255,255,255,0.06)'}
          strokeWidth={Math.max(0.55, 0.65 * scale)}
        />

        {/* Crosshair registration ticks at cardinal inner ring */}
        {size >= 84 &&
          [0, 90, 180, 270].map((deg) => {
            const rad = ((deg - 90) * Math.PI) / 180;
            const r1 = calRingR - 2.2 * scale;
            const r2 = calRingR + 2.2 * scale;
            return (
              <Line
                key={deg}
                x1={cx + Math.cos(rad) * r1}
                y1={cy + Math.sin(rad) * r1}
                x2={cx + Math.cos(rad) * r2}
                y2={cy + Math.sin(rad) * r2}
                stroke={isLight ? 'rgba(60, 60, 67, 0.14)' : 'rgba(255,255,255,0.11)'}
                strokeWidth={Math.max(0.6, 0.75 * scale)}
              />
            );
          })}

        {/* 60-tick Swiss railway indices & bold baton hour markers */}
        {ticks.map((tick) => (
          <Line
            key={tick.i}
            x1={tick.x1}
            y1={tick.y1}
            x2={tick.x2}
            y2={tick.y2}
            stroke={
              tick.isQuarter || tick.isHour
                ? tick.isTwelve
                  ? accentColor
                  : t.text
                : t.textMuted
            }
            strokeOpacity={
              tick.isQuarter ? 0.96 : tick.isHour ? 0.88 : isLight ? 0.42 : 0.46
            }
            strokeWidth={
              tick.isQuarter
                ? Math.max(1.75, 2.55 * scale)
                : tick.isHour
                  ? Math.max(1.25, 1.75 * scale)
                  : Math.max(0.6, 0.85 * scale)
            }
            strokeLinecap="butt"
          />
        ))}

        {/* Crisp 12 o'clock Swiss datum accent marker */}
        <Polygon points={handGeometry.twelvePip} fill={accentColor} />

        {/* Architectural Hour Hand */}
        <G transform={`rotate(${hourAngle} ${cx} ${cy})`}>
          <Polygon
            points={handGeometry.hourPoints}
            fill={shadowColor}
            transform={`translate(${0.65 * scale} ${0.95 * scale})`}
          />
          <Polygon points={handGeometry.hourPoints} fill={t.text} />
          <Line
            x1={cx}
            y1={cy - handGeometry.hourTip * 0.42}
            x2={cx}
            y2={cy - handGeometry.hourTip * 0.84}
            stroke={handSlotColor}
            strokeOpacity={isLight ? 0.78 : 0.72}
            strokeWidth={Math.max(0.7, 0.95 * scale)}
          />
        </G>

        {/* Architectural Minute Hand */}
        <G transform={`rotate(${minuteAngle} ${cx} ${cy})`}>
          <Polygon
            points={handGeometry.minPoints}
            fill={shadowColor}
            transform={`translate(${0.85 * scale} ${1.15 * scale})`}
          />
          <Polygon points={handGeometry.minPoints} fill={t.text} />
          <Line
            x1={cx}
            y1={cy - handGeometry.minTip * 0.48}
            x2={cx}
            y2={cy - handGeometry.minTip * 0.88}
            stroke={handSlotColor}
            strokeOpacity={isLight ? 0.78 : 0.68}
            strokeWidth={Math.max(0.55, 0.75 * scale)}
          />
        </G>

        {/* Swiss Railway Signal Accent Second Hand with tail & railway disc */}
        {showSeconds && (
          <G transform={`rotate(${secondAngle} ${cx} ${cy})`}>
            {/* Subtle ground shadow */}
            <Line
              x1={cx + 0.55 * scale}
              y1={cy + plateR * 0.25 + 0.75 * scale}
              x2={cx + 0.55 * scale}
              y2={cy - plateR * 0.82 + 0.75 * scale}
              stroke={shadowColor}
              strokeOpacity={0.45}
              strokeWidth={Math.max(1.0, 1.3 * scale)}
              strokeLinecap="butt"
            />
            {/* Counterweight tail bar */}
            <Line
              x1={cx}
              y1={cy + plateR * 0.25}
              x2={cx}
              y2={cy + plateR * 0.14}
              stroke={accentColor}
              strokeWidth={Math.max(1.8, 2.5 * scale)}
              strokeLinecap="butt"
            />
            {/* Main slim signal shaft */}
            <Line
              x1={cx}
              y1={cy + plateR * 0.16}
              x2={cx}
              y2={cy - plateR * 0.83}
              stroke={accentColor}
              strokeWidth={Math.max(0.95, 1.25 * scale)}
              strokeLinecap="butt"
            />
            {/* Iconic Swiss Railway lollipop disc */}
            <Circle
              cx={cx}
              cy={cy - plateR * 0.64}
              r={Math.max(2.0, 2.85 * scale)}
              fill={accentColor}
              stroke={isLight ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.22)'}
              strokeWidth={Math.max(0.45, 0.55 * scale)}
            />
          </G>
        )}

        {/* Machined Center Jewel Cap */}
        <Circle
          cx={cx}
          cy={cy}
          r={Math.max(3.6, 5.0 * scale)}
          fill={collarFill}
          stroke={isLight ? 'rgba(60, 60, 67, 0.28)' : 'rgba(255,255,255,0.18)'}
          strokeWidth={Math.max(0.6, 0.75 * scale)}
        />
        <Circle
          cx={cx}
          cy={cy}
          r={Math.max(2.2, 3.1 * scale)}
          fill={accentColor}
        />
        <Circle
          cx={cx}
          cy={cy}
          r={Math.max(0.85, 1.15 * scale)}
          fill="#FFFFFF"
          fillOpacity={0.92}
        />

        {/* Flat AR-coated sapphire subtle surface tint */}
        <Circle cx={cx} cy={cy} r={plateR} fill={`url(#${crystalGradId})`} />
      </Svg>

      {/* Recessed digital sub-readout aperture (rendered with bundled Ubuntu font) */}
      {showDigitalAperture && (
        <View
          pointerEvents="none"
          style={[
            styles.aperture,
            {
              top: cy + plateR * 0.28,
              minWidth: Math.max(38, 42 * scale),
              height: Math.max(15, 16 * scale),
              borderRadius: Math.max(3, 4 * scale),
              paddingHorizontal: Math.max(4, 5 * scale),
              backgroundColor: apertureBg,
              borderColor: apertureBorder,
            },
          ]}
        >
          <Text
            style={[
              styles.apertureText,
              {
                color: t.text,
                fontSize: Math.max(8, 9.2 * scale),
              },
            ]}
          >
            {digitalReadout}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  aperture: {
    position: 'absolute',
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  apertureText: {
    fontFamily: 'Ubuntu_700Bold',
    letterSpacing: 0.6,
    fontVariant: ['tabular-nums'],
  },
});
