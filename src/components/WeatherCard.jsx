import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Circle, Defs, LinearGradient as SvgLinearGradient, Path, Stop } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Location from 'expo-location';
import { saveWidgetWeatherCache, syncWidgetsLive } from '../services/widgetSync';
import {
  getAqiInfo,
  getClothingAdvice,
  getEuropeanAqiInfo,
  getGoldenHour,
  getHumidityHint,
  getLiveWeatherByCity,
  getLiveWeatherByCoords,
  getMoonPhase,
  getNextRainLabel,
  getPressureHint,
  getUvInfo,
  getWeatherConditionInfo,
} from '../services/weather';
import {
  GlassButton,
  GlassIconButton,
  GlassScreenEnter,
  GlassSegmentedControl,
  GlassSeparator,
  LiquidGlass,
  withAlpha,
} from './LiquidGlass';
import { useTranslation } from '../hooks/useTranslation';

const WEEKDAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const formatClockTime = (value) => {
  if (!value) return '--:--';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '--:--';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

const formatDaylight = (seconds) => {
  if (!seconds || seconds <= 0) return null;
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.round((seconds % 3600) / 60);
  return `${hrs}h ${mins}m daylight`;
};

function getForecastIconName(icon) {
  const map = {
    sunny: 'sunny',
    moon: 'moon',
    'partly-cloudy': 'partly-sunny',
    'partly-cloudy-night': 'cloudy-night',
    cloud: 'cloud',
    rainy: 'rainy',
    thunderstorm: 'thunderstorm',
    snow: 'snow',
  };
  return map[icon] || 'partly-sunny';
}

function getSkyGradient(condition, isDay, isDark) {
  if (!isDark) {
    if (condition === 'Rain' || condition === 'Drizzle') return ['rgba(56,189,248,0.18)', 'rgba(14,165,233,0.06)', 'transparent'];
    if (condition === 'Thunderstorm') return ['rgba(99,102,241,0.18)', 'rgba(139,92,246,0.06)', 'transparent'];
    if (condition === 'Clear') return isDay ? ['rgba(251,191,36,0.20)', 'rgba(56,189,248,0.08)', 'transparent'] : ['rgba(99,102,241,0.14)', 'rgba(59,130,246,0.04)', 'transparent'];
    return ['rgba(148,163,184,0.18)', 'rgba(203,213,225,0.04)', 'transparent'];
  }
  if (condition === 'Rain' || condition === 'Drizzle') return ['rgba(14,165,233,0.28)', 'rgba(30,58,138,0.14)', 'transparent'];
  if (condition === 'Thunderstorm') return ['rgba(139,92,246,0.28)', 'rgba(49,46,129,0.16)', 'transparent'];
  if (condition === 'Snow') return ['rgba(125,211,252,0.26)', 'rgba(59,130,246,0.10)', 'transparent'];
  if (condition === 'Clear') return isDay ? ['rgba(245,158,11,0.26)', 'rgba(14,165,233,0.12)', 'transparent'] : ['rgba(99,102,241,0.24)', 'rgba(30,27,75,0.14)', 'transparent'];
  return ['rgba(100,116,139,0.24)', 'rgba(30,41,59,0.10)', 'transparent'];
}

function getAqiProgressPct(aqi) {
  if (aqi == null || Number.isNaN(Number(aqi))) return null;
  const v = Math.max(0, Number(aqi));
  return Math.min(100, (v / 300) * 100);
}

function buildMorningTip(weather, aqiInfo, nextRainText) {
  if (!weather) return null;
  if (weather.rainChance != null && weather.rainChance >= 55) {
    return {
      icon: 'umbrella',
      color: '#32ADE6',
      text: `${nextRainText && nextRainText !== 'No rain data' ? nextRainText : `Rain chance ${weather.rainChance}%`} — bring an umbrella.`,
    };
  }
  if (weather.aqi != null && weather.aqi > 150) {
    return {
      icon: 'shield-checkmark',
      color: aqiInfo.color,
      text: `AQI ${weather.aqi} (${aqiInfo.label}) — ${aqiInfo.advice}.`,
    };
  }
  if (weather.uvIndex != null && weather.uvIndex >= 6) {
    return {
      icon: 'sunny',
      color: '#FF9F0A',
      text: `High UV (${weather.uvIndex}) — sunglasses & sunscreen advised.`,
    };
  }
  if (weather.temperature <= 10) {
    return {
      icon: 'snow',
      color: '#64D2FF',
      text: `Chilly ${weather.temperature}°C outside — dress in warm layers.`,
    };
  }
  if (weather.feelsLike >= 34) {
    return {
      icon: 'flame',
      color: '#FF9F0A',
      text: `Feels like ${weather.feelsLike}°C — stay hydrated today.`,
    };
  }
  if (aqiInfo?.advice) {
    return { icon: 'sparkles', color: '#30D158', text: aqiInfo.advice };
  }
  return null;
}

function HourlySparkline({ items, color, endColor, width = 260, height = 46 }) {
  const pts = items.slice(0, 12);
  if (pts.length < 2) return null;
  const temps = pts.map((h) => Number(h.temp) || 0);
  const min = Math.min(...temps);
  const max = Math.max(...temps);
  const span = Math.max(1, max - min);
  const padX = 10;
  const padY = 10;
  const stepX = (width - padX * 2) / (pts.length - 1);

  const coords = pts.map((h, i) => ({
    x: padX + i * stepX,
    y: padY + (1 - ((Number(h.temp) || 0) - min) / span) * (height - padY * 2),
  }));

  const lineD = coords.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const areaD = `${lineD} L ${coords[coords.length - 1].x.toFixed(1)} ${height} L ${coords[0].x.toFixed(1)} ${height} Z`;

  return (
    <Svg width={width} height={height}>
      <Defs>
        <SvgLinearGradient id="hourlyAreaGrad" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor={color} stopOpacity="0.34" />
          <Stop offset="100%" stopColor={color} stopOpacity="0.02" />
        </SvgLinearGradient>
        <SvgLinearGradient id="hourlyLineGrad" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0%" stopColor={color} stopOpacity="1" />
          <Stop offset="100%" stopColor={endColor} stopOpacity="1" />
        </SvgLinearGradient>
      </Defs>
      <Path d={areaD} fill="url(#hourlyAreaGrad)" />
      <Path d={lineD} stroke="url(#hourlyLineGrad)" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Circle cx={coords[0].x} cy={coords[0].y} r="4" fill="#FFFFFF" stroke={color} strokeWidth="2" />
    </Svg>
  );
}

export default function WeatherCard({
  location,
  theme,
  onPress,
  showDetails = true,
  compact = false,
}) {
  const { t } = useTranslation();
  const lat = location?.lat;
  const lon = location?.lon;
  const city = location?.city;
  const autoLocation = Boolean(location?.autoLocation);
  const hasCoords = typeof lat === 'number' && typeof lon === 'number';
  const hasLocation = hasCoords || Boolean(city) || autoLocation;

  const [weather, setWeather] = useState(null);
  const [forecast, setForecast] = useState([]);
  const [hourly, setHourly] = useState([]);
  const [loading, setLoading] = useState(hasLocation);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [sparkWidth, setSparkWidth] = useState(260);
  const requestIdRef = useRef(0);

  const isDark = theme?.isDark !== false;
  const accent = theme?.accent || '#0A84FF';
  const accentEnd = theme?.accentGradEnd || '#64D2FF';
  const textColor = theme?.text || (isDark ? '#FFFFFF' : '#000000');
  const textSecondary = theme?.textSecondary || (isDark ? 'rgba(235,235,245,0.82)' : '#2C2C30');
  const textMuted = theme?.textMuted || (isDark ? 'rgba(235,235,245,0.56)' : '#63636A');
  const pillSurface = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(118,118,128,0.10)';

  const fetchWeather = useCallback(async () => {
    if (!hasLocation) {
      setWeather(null);
      setLoading(false);
      setError('Invalid location');
      return;
    }

    const reqId = ++requestIdRef.current;
    setLoading(true);
    setError(null);

    try {
      let bundle;
      if (hasCoords) {
        bundle = await getLiveWeatherByCoords(lat, lon);
      } else if (autoLocation) {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          throw new Error('Location permission is needed for local weather.');
        }
        let position = null;
        try {
          position = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          });
        } catch {
          position = (await Location.getLastKnownPositionAsync?.()) || null;
        }
        if (!position?.coords) {
          throw new Error('Could not determine location. Check GPS and retry.');
        }
        let cityLabel = '';
        let countryLabel = '';
        try {
          const [place] = await Location.reverseGeocodeAsync({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });
          if (place) {
            cityLabel = place.city || place.subregion || place.region || '';
            countryLabel = place.isoCountryCode || '';
          }
        } catch {
          // Optional reverse geocode
        }
        bundle = await getLiveWeatherByCoords(
          position.coords.latitude,
          position.coords.longitude,
          cityLabel,
          countryLabel
        );
      } else {
        bundle = await getLiveWeatherByCity(city);
      }

      if (reqId !== requestIdRef.current) return;
      setWeather(bundle.weather);
      setForecast(Array.isArray(bundle.forecast) ? bundle.forecast : []);
      setHourly(Array.isArray(bundle.hourly) ? bundle.hourly : []);
      if (location?.autoLocation && bundle?.weather) {
        saveWidgetWeatherCache(bundle.weather)
          .then(() =>
            syncWidgetsLive({
              weatherOverride: {
                temp: `${Math.round(bundle.weather.temperature)}°`,
                condition: String(bundle.weather.description || '').trim(),
                city: String(bundle.weather.city || '').trim(),
              },
            })
          )
          .catch(() => {});
      }
    } catch (e) {
      if (reqId === requestIdRef.current) {
        setError(e?.message || 'Weather unavailable');
        setForecast([]);
        setHourly([]);
      }
    } finally {
      if (reqId === requestIdRef.current) setLoading(false);
    }
  }, [hasLocation, hasCoords, lat, lon, city, autoLocation]);

  useEffect(() => {
    fetchWeather();
    return () => {
      requestIdRef.current += 1;
    };
  }, [fetchWeather]);

  const conditionInfo = weather ? getWeatherConditionInfo(weather.condition) : null;
  const aqiInfo = useMemo(() => getAqiInfo(weather?.aqi), [weather?.aqi]);
  const euAqiInfo = useMemo(() => getEuropeanAqiInfo(weather?.europeanAqi), [weather?.europeanAqi]);
  const uvInfo = useMemo(() => getUvInfo(weather?.uvIndex), [weather?.uvIndex]);
  const pressureHint = useMemo(() => getPressureHint(weather?.pressure), [weather?.pressure]);
  const humidityHint = useMemo(() => getHumidityHint(weather?.humidity), [weather?.humidity]);
  const clothingAdvice = useMemo(
    () => (weather ? getClothingAdvice(weather.temperature, weather.rainChance, weather.windSpeed) : ''),
    [weather]
  );
  const goldenHour = useMemo(
    () => getGoldenHour(weather?.sunrise, weather?.sunset),
    [weather?.sunrise, weather?.sunset]
  );
  const moonPhase = useMemo(
    () => getMoonPhase(weather?.timestamp ? new Date(weather.timestamp) : new Date()),
    [weather?.timestamp]
  );
  const nextRainLabel = useMemo(() => getNextRainLabel(hourly), [hourly]);
  const morningTip = useMemo(
    () => buildMorningTip(weather, aqiInfo, nextRainLabel),
    [weather, aqiInfo, nextRainLabel]
  );

  const forecastBounds = useMemo(() => {
    if (!forecast.length) return { min: 0, max: 1 };
    const min = Math.min(...forecast.map((d) => d.minTemp));
    const max = Math.max(...forecast.map((d) => d.maxTemp));
    return { min, max: Math.max(max, min + 1) };
  }, [forecast]);

  const hourlySummary = useMemo(() => {
    if (!hourly.length) return null;
    let peakTemp = hourly[0];
    let peakRain = hourly[0];
    let maxWind = null;
    for (const h of hourly) {
      if (h.temp > peakTemp.temp) peakTemp = h;
      if ((h.rainChance || 0) > (peakRain.rainChance || 0)) peakRain = h;
      if (h.windSpeed != null && (maxWind == null || h.windSpeed > maxWind)) maxWind = h.windSpeed;
    }
    return { peakTemp, peakRain, maxWind };
  }, [hourly]);

  // Compact Pill Mode (used inside World Clock city cards)
  if (compact) {
    if (loading) {
      return (
        <View style={[styles.compactPill, { backgroundColor: pillSurface }]}>
          <ActivityIndicator size="small" color={textMuted} />
        </View>
      );
    }
    if (error || !weather) {
      return (
        <Pressable
          onPress={fetchWeather}
          style={[styles.compactPill, { backgroundColor: pillSurface }]}
          accessibilityRole="button"
          accessibilityLabel="Retry weather"
        >
          <Ionicons name="cloud-offline-outline" size={13} color={textMuted} />
          <Text style={[styles.compactTemp, { color: textMuted }]}>--°</Text>
        </Pressable>
      );
    }
    const iconColor = conditionInfo?.color || accent;
    const desc = weather.description
      ? weather.description.charAt(0).toUpperCase() + weather.description.slice(1)
      : '';
    const inner = (
      <View style={styles.compactRow}>
        <View style={[styles.compactPill, { backgroundColor: pillSurface }]}>
          <Ionicons name={getForecastIconName(weather.icon)} size={14} color={iconColor} />
          <Text style={[styles.compactTemp, { color: textColor }]}>
            {Math.round(weather.temperature)}°
          </Text>
          {desc ? (
            <Text style={[styles.compactDesc, { color: textMuted }]} numberOfLines={1}>
              {desc}
            </Text>
          ) : null}
        </View>
        {weather.rainChance != null && weather.rainChance >= 20 && (
          <View style={[styles.compactRainPill, { backgroundColor: withAlpha('#32ADE6', 0.16) }]}>
            <Ionicons name="water" size={11} color="#32ADE6" />
            <Text style={styles.compactRainText}>{weather.rainChance}%</Text>
          </View>
        )}
      </View>
    );
    return onPress ? (
      <Pressable onPress={onPress}>{inner}</Pressable>
    ) : inner;
  }

  // Full Card: Loading
  if (loading) {
    return (
      <LiquidGlass tint={isDark ? theme?.card || '#1C1C1E' : '#FFFFFF'} intensity="regular" radius={28}>
        <View style={styles.stateInner}>
          <ActivityIndicator size="small" color={accent} />
          <Text style={[styles.stateText, { color: textMuted }]}>
            {t('weather.loading', 'Loading live weather...')}
          </Text>
        </View>
      </LiquidGlass>
    );
  }

  // Full Card: Error
  if (error || !weather) {
    return (
      <LiquidGlass tint={isDark ? theme?.card || '#1C1C1E' : '#FFFFFF'} intensity="regular" radius={28}>
        <View style={styles.stateInner}>
          <View style={[styles.stateIconCircle, { backgroundColor: pillSurface }]}>
            <Ionicons name="cloud-offline-outline" size={24} color={textMuted} />
          </View>
          <Text style={[styles.stateTitle, { color: textColor }]}>Weather unavailable</Text>
          <Text style={[styles.stateText, { color: textMuted }]}>
            {error || 'Tap below to refresh'}
          </Text>
          <GlassButton
            label={t('weather.tapRetry', 'Retry')}
            icon="refresh"
            size="sm"
            variant="secondary"
            theme={theme}
            onPress={fetchWeather}
            style={{ marginTop: 10 }}
          />
        </View>
      </LiquidGlass>
    );
  }

  const auraColor = conditionInfo?.color || accent;
  const skyGrad = getSkyGradient(weather.condition, weather.isDay, isDark);
  const locationTitle = [weather.city, weather.country].filter(Boolean).join(', ');
  const description = weather.description
    ? weather.description.charAt(0).toUpperCase() + weather.description.slice(1)
    : 'Clear';
  const daylightLabel = formatDaylight(weather.daylightSeconds);
  const sunProgress =
    weather.sunrise && weather.sunset && weather.sunset > weather.sunrise
      ? Math.max(0, Math.min(1, (Date.now() - weather.sunrise) / (weather.sunset - weather.sunrise)))
      : null;
  const aqiPct = getAqiProgressPct(weather.aqi);
  const uvVal = weather.uvIndex != null && !Number.isNaN(Number(weather.uvIndex)) ? Number(weather.uvIndex) : null;
  const uvPct = uvVal != null ? Math.max(0, Math.min(100, (uvVal / 11) * 100)) : null;

  const tabOptions = [
    { key: 'overview', label: t('weather.overview', 'Overview') },
    ...(hourly.length > 0 ? [{ key: 'hourly', label: t('weather.hourly', 'Hourly') }] : []),
    { key: 'air', label: t('weather.airAndSun', 'Air & Sun') },
    ...(forecast.length > 0 ? [{ key: 'daily', label: t('weather.week', '7-Day') }] : []),
  ];
  const currentTab = tabOptions.some((o) => o.key === activeTab) ? activeTab : 'overview';

  const updatedLabel = weather.timestamp ? formatClockTime(weather.timestamp) : '';
  const umbrellaText = (weather.rainChance ?? 0) >= 40 ? 'Bring Umbrella' : (weather.rainChance ?? 0) >= 25 ? 'Light Rain Risk' : 'No Umbrella Needed';
  const umbrellaColor = (weather.rainChance ?? 0) >= 40 ? '#32ADE6' : (weather.rainChance ?? 0) >= 25 ? '#FF9F0A' : '#30D158';

  const metricsGrid = [
    {
      icon: 'water-outline',
      label: 'Humidity',
      value: `${weather.humidity}%`,
      sub: `${humidityHint.label}${weather.dewPoint != null ? ` · Dew ${weather.dewPoint}°` : ''}`,
      color: '#32ADE6',
    },
    {
      icon: 'leaf-outline',
      label: 'Wind',
      value: `${weather.windSpeed} m/s`,
      sub: `${weather.windDirection || 'Calm'}${weather.windGusts ? ` · Gust ${weather.windGusts}` : ''}`,
      color: '#64D2FF',
    },
    {
      icon: 'sunny-outline',
      label: 'UV Index',
      value: weather.uvIndex != null ? String(weather.uvIndex) : '--',
      sub: uvInfo.label,
      color: uvInfo.color,
    },
    {
      icon: 'rainy-outline',
      label: 'Rain',
      value: weather.rainChance != null ? `${weather.rainChance}%` : '--',
      sub: weather.rainTotal > 0 ? `${weather.rainTotal} mm today` : nextRainLabel,
      color: '#0A84FF',
    },
    {
      icon: 'speedometer-outline',
      label: 'Pressure',
      value: weather.pressure != null ? `${weather.pressure}` : '--',
      sub: `${pressureHint.label} · hPa`,
      color: pressureHint.color,
    },
    {
      icon: 'eye-outline',
      label: 'Visibility',
      value: weather.visibility != null ? `${weather.visibility} km` : '--',
      sub: weather.cloudCover != null ? `${weather.cloudCover}% clouds` : 'Clear air',
      color: '#BF5AF2',
    },
  ];

  const pollutants = [
    { label: 'PM2.5', sub: 'Fine particles', value: weather.pm25, max: 150, color: '#30D158' },
    { label: 'PM10', sub: 'Coarse dust', value: weather.pm10, max: 250, color: '#FF9F0A' },
    { label: 'Ozone (O₃)', sub: 'Ground level', value: weather.ozone, max: 180, color: '#64D2FF' },
    { label: 'NO₂', sub: 'Traffic gas', value: weather.no2, max: 200, color: '#BF5AF2' },
    { label: 'CO', sub: 'Carbon monoxide', value: weather.co, max: 2000, color: '#FF453A' },
  ].filter((p) => p.value != null);

  return (
    <LiquidGlass
      tint={isDark ? theme?.card || '#1C1C1E' : '#FFFFFF'}
      intensity="elevated"
      radius={30}
      accentColor={auraColor}
      useBlur
    >
      <LinearGradient
        pointerEvents="none"
        colors={skyGrad}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0.9 }}
        style={StyleSheet.absoluteFill}
      />

      <View style={styles.container}>
        {/* Header: Location + Refresh */}
        <View style={styles.headerRow}>
          <View style={styles.locWrap}>
            <Ionicons name="location" size={14} color={auraColor} />
            <Text style={[styles.locTitle, { color: textColor }]} numberOfLines={1}>
              {locationTitle || 'Local Weather'}
            </Text>
          </View>
          <View style={styles.headerRight}>
            {updatedLabel ? (
              <Text style={[styles.updatedText, { color: textMuted }]}>{updatedLabel}</Text>
            ) : null}
            <GlassIconButton
              icon="refresh"
              size={15}
              diameter={32}
              theme={theme}
              color={textSecondary}
              onPress={fetchWeather}
              accessibilityLabel="Refresh weather"
            />
          </View>
        </View>

        {/* Hero Temp & Condition */}
        <View style={styles.heroRow}>
          <View style={styles.heroLeft}>
            <Text style={[styles.heroTemp, { color: textColor }]}>
              {Math.round(weather.temperature)}°
            </Text>
            <View style={{ gap: 2 }}>
              <Text style={[styles.heroCondition, { color: textColor }]} numberOfLines={1}>
                {description}
              </Text>
              <Text style={[styles.heroFeels, { color: textMuted }]}>
                Feels like {Math.round(weather.feelsLike)}°
                {weather.highTemp != null && weather.lowTemp != null
                  ? `  ·  H:${weather.highTemp}°  L:${weather.lowTemp}°`
                  : ''}
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.heroIconWrap,
              { backgroundColor: withAlpha(auraColor, isDark ? 0.22 : 0.14) },
            ]}
          >
            <Ionicons name={getForecastIconName(weather.icon)} size={32} color={auraColor} />
          </View>
        </View>

        {/* Actionable Morning Tip Banner */}
        {morningTip && (
          <View
            style={[
              styles.tipBanner,
              { backgroundColor: withAlpha(morningTip.color, isDark ? 0.16 : 0.11) },
            ]}
          >
            <Ionicons name={morningTip.icon} size={15} color={morningTip.color} />
            <Text style={[styles.tipText, { color: textSecondary }]} numberOfLines={2}>
              {morningTip.text}
            </Text>
          </View>
        )}

        {/* Quick Outfit & Umbrella Pills */}
        {showDetails && (
          <View style={styles.quickPillRow}>
            <View style={[styles.infoChip, { backgroundColor: pillSurface }]}>
              <Ionicons name="shirt-outline" size={13} color={accent} />
              <Text style={[styles.infoChipText, { color: textColor }]} numberOfLines={1}>
                {clothingAdvice}
              </Text>
            </View>
            <View style={[styles.infoChip, { backgroundColor: withAlpha(umbrellaColor, isDark ? 0.18 : 0.12) }]}>
              <Ionicons name="umbrella-outline" size={13} color={umbrellaColor} />
              <Text style={[styles.infoChipText, { color: umbrellaColor }]} numberOfLines={1}>
                {umbrellaText}
              </Text>
            </View>
          </View>
        )}

        {/* Segmented Tabs */}
        {showDetails && (
          <GlassSegmentedControl
            options={tabOptions}
            value={currentTab}
            onChange={setActiveTab}
            theme={theme}
            height={38}
          />
        )}

        {/* TAB: OVERVIEW */}
        {showDetails && (
          <GlassScreenEnter triggerKey={currentTab}>
          {currentTab === 'overview' && (
          <View style={styles.tabBody}>
            <View style={styles.metricsGrid}>
              {[0, 2, 4].map((start) => (
                <View key={start} style={styles.metricRow}>
                  {metricsGrid.slice(start, start + 2).map((m) => (
                    <View
                      key={m.label}
                      style={[styles.metricTile, { backgroundColor: pillSurface }]}
                    >
                      <View style={styles.metricHead}>
                        <Ionicons name={m.icon} size={13} color={m.color} />
                        <Text style={[styles.metricLabel, { color: textMuted }]}>{m.label}</Text>
                      </View>
                      <Text style={[styles.metricVal, { color: textColor }]}>{m.value}</Text>
                      <Text style={[styles.metricSub, { color: textMuted }]} numberOfLines={1}>
                        {m.sub}
                      </Text>
                    </View>
                  ))}
                </View>
              ))}
            </View>

            {/* Sun Progress + Moon Phase */}
            {(weather.sunrise || weather.sunset) && (
              <View style={[styles.sunCard, { backgroundColor: pillSurface }]}>
                <View style={styles.sunTop}>
                  <View style={styles.sunTimeBlock}>
                    <Ionicons name="sunny-outline" size={14} color="#FF9F0A" />
                    <Text style={[styles.sunTimeVal, { color: textColor }]}>
                      {formatClockTime(weather.sunrise)}
                    </Text>
                  </View>
                  <Text style={[styles.daylightText, { color: textMuted }]}>
                    {daylightLabel || 'Sun path'}
                  </Text>
                  <View style={styles.sunTimeBlock}>
                    <Ionicons name="moon-outline" size={14} color="#BF5AF2" />
                    <Text style={[styles.sunTimeVal, { color: textColor }]}>
                      {formatClockTime(weather.sunset)}
                    </Text>
                  </View>
                </View>

                <View style={[styles.sunTrack, { backgroundColor: isDark ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.08)' }]}>
                  {sunProgress != null && (
                    <LinearGradient
                      colors={['#FF9F0A', '#FFD60A']}
                      start={{ x: 0, y: 0.5 }}
                      end={{ x: 1, y: 0.5 }}
                      style={[styles.sunFill, { width: `${Math.round(sunProgress * 100)}%` }]}
                    />
                  )}
                  {sunProgress != null && (
                    <View
                      style={[
                        styles.sunDot,
                        { left: `${Math.round(sunProgress * 100)}%` },
                      ]}
                    />
                  )}
                </View>

                {moonPhase && (
                  <View style={styles.moonRow}>
                    <Ionicons name={moonPhase.icon || 'moon'} size={13} color={textSecondary} />
                    <Text style={[styles.moonText, { color: textMuted }]}>
                      {moonPhase.name} · {moonPhase.illumination}% lit
                    </Text>
                    {goldenHour && (
                      <Text style={[styles.moonText, { color: '#FF9F0A' }]}>
                        Golden {formatClockTime(goldenHour.eveningStart)}
                      </Text>
                    )}
                  </View>
                )}
              </View>
            )}
          </View>
        )}

        {/* TAB: HOURLY */}
        {currentTab === 'hourly' && hourly.length > 0 && (
          <View style={styles.tabBody}>
            {hourlySummary && (
              <View style={styles.summaryStrip}>
                <View style={[styles.sumChip, { backgroundColor: pillSurface }]}>
                  <Text style={[styles.sumLabel, { color: textMuted }]}>Peak</Text>
                  <Text style={[styles.sumVal, { color: textColor }]}>
                    {hourlySummary.peakTemp.temp}° · {hourlySummary.peakTemp.label}
                  </Text>
                </View>
                <View style={[styles.sumChip, { backgroundColor: pillSurface }]}>
                  <Text style={[styles.sumLabel, { color: textMuted }]}>Rain Peak</Text>
                  <Text style={[styles.sumVal, { color: '#32ADE6' }]}>
                    {hourlySummary.peakRain.rainChance || 0}%
                  </Text>
                </View>
                {hourlySummary.maxWind != null && (
                  <View style={[styles.sumChip, { backgroundColor: pillSurface }]}>
                    <Text style={[styles.sumLabel, { color: textMuted }]}>Max Wind</Text>
                    <Text style={[styles.sumVal, { color: textColor }]}>
                      {hourlySummary.maxWind} m/s
                    </Text>
                  </View>
                )}
              </View>
            )}

            <View
              onLayout={(e) => {
                const w = e.nativeEvent.layout.width;
                if (w > 40) setSparkWidth(w - 8);
              }}
              style={[styles.sparkWrap, { backgroundColor: pillSurface }]}
            >
              <HourlySparkline items={hourly} color={auraColor} endColor={accentEnd} width={sparkWidth} />
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hourlyScroll}>
              {hourly.slice(0, 16).map((h, idx) => (
                <View
                  key={`${h.time}-${idx}`}
                  style={[
                    styles.hourCard,
                    {
                      backgroundColor: idx === 0 ? withAlpha(accent, isDark ? 0.24 : 0.14) : pillSurface,
                    },
                  ]}
                >
                  <Text style={[styles.hourLabel, { color: idx === 0 ? accent : textMuted }]}>
                    {h.label}
                  </Text>
                  <Ionicons
                    name={getForecastIconName(h.icon)}
                    size={19}
                    color={getWeatherConditionInfo(h.condition).color}
                  />
                  <Text style={[styles.hourTemp, { color: textColor }]}>{h.temp}°</Text>
                  <Text style={[styles.hourRain, { color: h.rainChance > 0 ? '#32ADE6' : textMuted }]}>
                    {h.rainChance > 0 ? `${h.rainChance}%` : '–'}
                  </Text>
                </View>
              ))}
            </ScrollView>
          </View>
        )}

        {/* TAB: AIR & SUN */}
        {currentTab === 'air' && (
          <View style={styles.tabBody}>
            <View style={[styles.aqiCard, { backgroundColor: pillSurface }]}>
              <View style={styles.aqiTop}>
                <View>
                  <Text style={[styles.aqiLabel, { color: textMuted }]}>US Air Quality (AQI)</Text>
                  <View style={styles.aqiValRow}>
                    <Text style={[styles.aqiNum, { color: textColor }]}>
                      {weather.aqi != null ? weather.aqi : '--'}
                    </Text>
                    <View style={[styles.aqiBadge, { backgroundColor: withAlpha(aqiInfo.color, 0.2) }]}>
                      <Text style={[styles.aqiBadgeText, { color: aqiInfo.color }]}>{aqiInfo.label}</Text>
                    </View>
                  </View>
                </View>
                {weather.europeanAqi != null && (
                  <View style={styles.euAqiBox}>
                    <Text style={[styles.aqiLabel, { color: textMuted }]}>EU AQI</Text>
                    <Text style={[styles.euAqiVal, { color: euAqiInfo.color }]}>
                      {weather.europeanAqi} · {euAqiInfo.label}
                    </Text>
                  </View>
                )}
              </View>

              <View style={styles.spectrumWrap}>
                <LinearGradient
                  colors={['#30D158', '#FFD60A', '#FF9F0A', '#FF453A', '#BF5AF2']}
                  start={{ x: 0, y: 0.5 }}
                  end={{ x: 1, y: 0.5 }}
                  style={styles.spectrumBar}
                />
                {aqiPct != null && (
                  <View style={[styles.spectrumPin, { left: `${Math.max(2, Math.min(98, aqiPct))}%` }]} />
                )}
              </View>
              {aqiInfo.advice ? (
                <Text style={[styles.aqiAdvice, { color: textMuted }]}>{aqiInfo.advice}</Text>
              ) : null}
            </View>

            {pollutants.length > 0 && (
              <View style={[styles.pollutantCard, { backgroundColor: pillSurface }]}>
                {pollutants.map((p, idx) => {
                  const pct = Math.max(4, Math.min(100, (Number(p.value) / p.max) * 100));
                  return (
                    <View key={p.label}>
                      <View style={styles.polRow}>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.polName, { color: textColor }]}>{p.label}</Text>
                          <Text style={[styles.polSub, { color: textMuted }]}>{p.sub}</Text>
                        </View>
                        <Text style={[styles.polVal, { color: textColor }]}>{p.value} µg/m³</Text>
                      </View>
                      <View style={[styles.polTrack, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.07)' }]}>
                        <View style={[styles.polFill, { width: `${pct}%`, backgroundColor: p.color }]} />
                      </View>
                      {idx < pollutants.length - 1 && <View style={{ height: 10 }} />}
                    </View>
                  );
                })}
              </View>
            )}

            <View style={[styles.aqiCard, { backgroundColor: pillSurface }]}>
              <View style={styles.aqiTop}>
                <View>
                  <Text style={[styles.aqiLabel, { color: textMuted }]}>UV Index</Text>
                  <Text style={[styles.aqiNum, { color: textColor }]}>
                    {uvVal != null ? uvVal : '--'}
                  </Text>
                </View>
                <View style={[styles.aqiBadge, { backgroundColor: withAlpha(uvInfo.color, 0.2) }]}>
                  <Text style={[styles.aqiBadgeText, { color: uvInfo.color }]}>{uvInfo.label}</Text>
                </View>
              </View>
              <View style={styles.spectrumWrap}>
                <LinearGradient
                  colors={['#30D158', '#FFD60A', '#FF9F0A', '#FF453A', '#BF5AF2']}
                  start={{ x: 0, y: 0.5 }}
                  end={{ x: 1, y: 0.5 }}
                  style={styles.spectrumBar}
                />
                {uvPct != null && (
                  <View style={[styles.spectrumPin, { left: `${Math.max(2, Math.min(98, uvPct))}%` }]} />
                )}
              </View>
              {uvInfo.advice ? (
                <Text style={[styles.aqiAdvice, { color: textMuted }]}>{uvInfo.advice}</Text>
              ) : null}
            </View>
          </View>
        )}

        {/* TAB: 7-DAY FORECAST */}
        {currentTab === 'daily' && forecast.length > 0 && (
          <View style={[styles.dailyCard, { backgroundColor: pillSurface }]}>
            {forecast.map((day, idx) => {
              const dObj = new Date(day.date);
              const dayName = idx === 0 ? 'Today' : WEEKDAY[dObj.getDay()] || '';
              const span = Math.max(1, forecastBounds.max - forecastBounds.min);
              const leftPct = ((day.minTemp - forecastBounds.min) / span) * 100;
              const widthPct = Math.max(10, ((day.maxTemp - day.minTemp) / span) * 100);
              return (
                <View key={`${day.date}-${idx}`}>
                  <View style={styles.dailyRow}>
                    <Text style={[styles.dayName, { color: textColor }]}>{dayName}</Text>
                    <View style={styles.dayIconCol}>
                      <Ionicons
                        name={getForecastIconName(day.icon)}
                        size={18}
                        color={getWeatherConditionInfo(day.condition).color}
                      />
                      {day.rainChance > 0 && (
                        <Text style={styles.dayRainPct}>{day.rainChance}%</Text>
                      )}
                    </View>
                    <Text style={[styles.dayMin, { color: textMuted }]}>{day.minTemp}°</Text>
                    <View style={[styles.tempRangeTrack, { backgroundColor: isDark ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.08)' }]}>
                      <LinearGradient
                        colors={['#64D2FF', '#FFD60A', '#FF9F0A']}
                        start={{ x: 0, y: 0.5 }}
                        end={{ x: 1, y: 0.5 }}
                        style={[
                          styles.tempRangeFill,
                          { left: `${leftPct}%`, width: `${Math.min(100 - leftPct, widthPct)}%` },
                        ]}
                      />
                    </View>
                    <Text style={[styles.dayMax, { color: textColor }]}>{day.maxTemp}°</Text>
                  </View>
                  {idx < forecast.length - 1 && <GlassSeparator insetLeft={14} theme={theme} />}
                </View>
              );
            })}
          </View>
        )}
          </GlassScreenEnter>
        )}
      </View>
    </LiquidGlass>
  );
}

const styles = StyleSheet.create({
  container: { padding: 18, gap: 14 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  locWrap: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6, minWidth: 0 },
  locTitle: { fontFamily: 'Ubuntu_700Bold', fontSize: 15, flexShrink: 1 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  updatedText: { fontFamily: 'Ubuntu_500Medium', fontSize: 11.5, fontVariant: ['tabular-nums'] },
  heroRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  heroLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14, minWidth: 0 },
  heroTemp: { fontFamily: 'Ubuntu_700Bold', fontSize: 54, lineHeight: 58, letterSpacing: -2.4, fontVariant: ['tabular-nums'] },
  heroCondition: { fontFamily: 'Ubuntu_700Bold', fontSize: 16.5 },
  heroFeels: { fontFamily: 'Ubuntu_400Regular', fontSize: 12.5, fontVariant: ['tabular-nums'] },
  heroIconWrap: { width: 58, height: 58, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  tipBanner: { flexDirection: 'row', alignItems: 'center', gap: 9, borderRadius: 16, paddingHorizontal: 13, paddingVertical: 10 },
  tipText: { flex: 1, fontFamily: 'Ubuntu_500Medium', fontSize: 12.5, lineHeight: 17 },
  quickPillRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  infoChip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 999, paddingHorizontal: 11, paddingVertical: 6 },
  infoChipText: { fontFamily: 'Ubuntu_500Medium', fontSize: 12 },
  tabBody: { gap: 12 },
  metricsGrid: { gap: 10 },
  metricRow: { flexDirection: 'row', gap: 10 },
  metricTile: { flex: 1, borderRadius: 18, padding: 13, gap: 3, minWidth: 0 },
  metricHead: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  metricLabel: { fontFamily: 'Ubuntu_500Medium', fontSize: 12 },
  metricVal: { fontFamily: 'Ubuntu_700Bold', fontSize: 22, letterSpacing: -0.6, fontVariant: ['tabular-nums'] },
  metricSub: { fontFamily: 'Ubuntu_400Regular', fontSize: 11.5 },
  sunCard: { borderRadius: 20, padding: 14, gap: 10 },
  sunTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sunTimeBlock: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  sunTimeVal: { fontFamily: 'Ubuntu_700Bold', fontSize: 13.5, fontVariant: ['tabular-nums'] },
  daylightText: { fontFamily: 'Ubuntu_500Medium', fontSize: 12 },
  sunTrack: { height: 6, borderRadius: 999, justifyContent: 'center', position: 'relative' },
  sunFill: { height: '100%', borderRadius: 999 },
  sunDot: { position: 'absolute', width: 12, height: 12, borderRadius: 6, backgroundColor: '#FFD60A', marginLeft: -6, borderWidth: 2, borderColor: '#FFFFFF' },
  moonRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  moonText: { fontFamily: 'Ubuntu_500Medium', fontSize: 11.5 },
  summaryStrip: { flexDirection: 'row', gap: 8 },
  sumChip: { flex: 1, borderRadius: 16, paddingVertical: 10, paddingHorizontal: 10, alignItems: 'center', gap: 2 },
  sumLabel: { fontFamily: 'Ubuntu_500Medium', fontSize: 11 },
  sumVal: { fontFamily: 'Ubuntu_700Bold', fontSize: 13, fontVariant: ['tabular-nums'] },
  sparkWrap: { borderRadius: 18, paddingVertical: 6, paddingHorizontal: 4, alignItems: 'center' },
  hourlyScroll: { gap: 8, paddingRight: 6 },
  hourCard: { width: 64, borderRadius: 20, paddingVertical: 12, alignItems: 'center', gap: 6 },
  hourLabel: { fontFamily: 'Ubuntu_700Bold', fontSize: 12 },
  hourTemp: { fontFamily: 'Ubuntu_700Bold', fontSize: 16, fontVariant: ['tabular-nums'] },
  hourRain: { fontFamily: 'Ubuntu_500Medium', fontSize: 11, fontVariant: ['tabular-nums'] },
  aqiCard: { borderRadius: 20, padding: 14, gap: 10 },
  aqiTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  aqiLabel: { fontFamily: 'Ubuntu_500Medium', fontSize: 12 },
  aqiValRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2 },
  aqiNum: { fontFamily: 'Ubuntu_700Bold', fontSize: 28, fontVariant: ['tabular-nums'] },
  aqiBadge: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  aqiBadgeText: { fontFamily: 'Ubuntu_700Bold', fontSize: 11.5 },
  euAqiBox: { alignItems: 'flex-end' },
  euAqiVal: { fontFamily: 'Ubuntu_700Bold', fontSize: 13.5, marginTop: 2 },
  spectrumWrap: { position: 'relative', justifyContent: 'center', height: 14 },
  spectrumBar: { height: 7, borderRadius: 999 },
  spectrumPin: { position: 'absolute', width: 14, height: 14, borderRadius: 7, backgroundColor: '#FFFFFF', marginLeft: -7, borderWidth: 2, borderColor: 'rgba(0,0,0,0.35)' },
  aqiAdvice: { fontFamily: 'Ubuntu_400Regular', fontSize: 12.5 },
  pollutantCard: { borderRadius: 20, padding: 14 },
  polRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  polName: { fontFamily: 'Ubuntu_700Bold', fontSize: 13 },
  polSub: { fontFamily: 'Ubuntu_400Regular', fontSize: 11 },
  polVal: { fontFamily: 'Ubuntu_700Bold', fontSize: 12.5, fontVariant: ['tabular-nums'] },
  polTrack: { height: 6, borderRadius: 999, overflow: 'hidden' },
  polFill: { height: '100%', borderRadius: 999 },
  dailyCard: { borderRadius: 20, overflow: 'hidden' },
  dailyRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 12, gap: 10 },
  dayName: { width: 52, fontFamily: 'Ubuntu_700Bold', fontSize: 14 },
  dayIconCol: { width: 42, alignItems: 'center', gap: 1 },
  dayRainPct: { fontFamily: 'Ubuntu_700Bold', fontSize: 10, color: '#32ADE6', fontVariant: ['tabular-nums'] },
  dayMin: { width: 32, textAlign: 'right', fontFamily: 'Ubuntu_500Medium', fontSize: 13.5, fontVariant: ['tabular-nums'] },
  tempRangeTrack: { flex: 1, height: 6, borderRadius: 999, position: 'relative', overflow: 'hidden' },
  tempRangeFill: { position: 'absolute', top: 0, bottom: 0, borderRadius: 999 },
  dayMax: { width: 32, fontFamily: 'Ubuntu_700Bold', fontSize: 13.5, fontVariant: ['tabular-nums'] },
  compactRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  compactPill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 11, paddingVertical: 6, borderRadius: 999, flexShrink: 1 },
  compactTemp: { fontFamily: 'Ubuntu_700Bold', fontSize: 13.5, fontVariant: ['tabular-nums'] },
  compactDesc: { fontFamily: 'Ubuntu_400Regular', fontSize: 12, flexShrink: 1 },
  compactRainPill: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 8, paddingVertical: 5, borderRadius: 999 },
  compactRainText: { fontFamily: 'Ubuntu_700Bold', fontSize: 11, color: '#32ADE6', fontVariant: ['tabular-nums'] },
  stateInner: { alignItems: 'center', paddingVertical: 28, paddingHorizontal: 20, gap: 6 },
  stateIconCircle: { width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  stateTitle: { fontFamily: 'Ubuntu_700Bold', fontSize: 16 },
  stateText: { fontFamily: 'Ubuntu_400Regular', fontSize: 13, textAlign: 'center' },
});
