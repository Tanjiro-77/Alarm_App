import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, {
  Circle,
  Defs,
  LinearGradient as SvgLinearGradient,
  Path,
  Stop,
} from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Location from 'expo-location';
import { saveWidgetWeatherCache, syncWidgetsLive } from '../services/widgetSync';
import { getItem, setItem } from '../services/storage';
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
  GlassPress,
  GlassScreenEnter,
  GlassSegmentedControl,
  GlassSeparator,
  LiquidGlass,
  withAlpha,
} from './LiquidGlass';
import { useTranslation } from '../hooks/useTranslation';

const WEEKDAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const UNIT_KEY = '@mornix_weather_unit_v1';
const USE_NATIVE_DRIVER = Platform.OS !== 'web';

const convertTemp = (celsius, unit) => {
  if (celsius == null || Number.isNaN(Number(celsius))) return null;
  const c = Number(celsius);
  return unit === 'F' ? Math.round((c * 9) / 5 + 32) : Math.round(c);
};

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

const formatSunCountdown = (sunrise, sunset) => {
  const now = Date.now();
  if (sunrise && now < sunrise) {
    const mins = Math.max(1, Math.round((sunrise - now) / 60000));
    return `Sunrise in ${Math.floor(mins / 60)}h ${mins % 60}m`;
  }
  if (sunset && now < sunset) {
    const mins = Math.max(1, Math.round((sunset - now) / 60000));
    return `Sunset in ${Math.floor(mins / 60)}h ${mins % 60}m`;
  }
  return null;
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
    if (condition === 'Rain' || condition === 'Drizzle') {
      return ['rgba(56,189,248,0.22)', 'rgba(14,165,233,0.08)', 'transparent'];
    }
    if (condition === 'Thunderstorm') {
      return ['rgba(99,102,241,0.22)', 'rgba(139,92,246,0.07)', 'transparent'];
    }
    if (condition === 'Clear') {
      return isDay
        ? ['rgba(251,191,36,0.24)', 'rgba(56,189,248,0.10)', 'transparent']
        : ['rgba(99,102,241,0.18)', 'rgba(59,130,246,0.06)', 'transparent'];
    }
    return ['rgba(148,163,184,0.20)', 'rgba(203,213,225,0.05)', 'transparent'];
  }
  if (condition === 'Rain' || condition === 'Drizzle') {
    return ['rgba(14,165,233,0.34)', 'rgba(30,58,138,0.16)', 'transparent'];
  }
  if (condition === 'Thunderstorm') {
    return ['rgba(139,92,246,0.34)', 'rgba(49,46,129,0.18)', 'transparent'];
  }
  if (condition === 'Snow') {
    return ['rgba(125,211,252,0.30)', 'rgba(59,130,246,0.12)', 'transparent'];
  }
  if (condition === 'Clear') {
    return isDay
      ? ['rgba(245,158,11,0.32)', 'rgba(14,165,233,0.14)', 'transparent']
      : ['rgba(99,102,241,0.30)', 'rgba(30,27,75,0.16)', 'transparent'];
  }
  return ['rgba(100,116,139,0.28)', 'rgba(30,41,59,0.12)', 'transparent'];
}

function getAqiProgressPct(aqi) {
  if (aqi == null || Number.isNaN(Number(aqi))) return null;
  return Math.min(100, (Math.max(0, Number(aqi)) / 300) * 100);
}

function buildMorningTip(weather, aqiInfo, nextRainText, unit) {
  if (!weather) return null;
  if (weather.rainChance != null && weather.rainChance >= 55) {
    return {
      icon: 'umbrella',
      color: '#32ADE6',
      text: `${nextRainText && nextRainText !== 'No rain data' ? nextRainText : `Rain chance ${weather.rainChance}%`} — pack an umbrella.`,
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
      text: `Chilly ${convertTemp(weather.temperature, unit)}°${unit} outside — wear warm layers.`,
    };
  }
  if (weather.feelsLike >= 34) {
    return {
      icon: 'flame',
      color: '#FF9F0A',
      text: `Feels like ${convertTemp(weather.feelsLike, unit)}°${unit} — stay hydrated today.`,
    };
  }
  if (aqiInfo?.advice) {
    return { icon: 'sparkles', color: '#30D158', text: aqiInfo.advice };
  }
  return null;
}

/**
 * Interactive SVG Hourly Temperature Sparkline with highlighted selected hour dot.
 */
function HourlySparkline({ items, color, endColor, selectedIdx = 0, unit = 'C', width = 260, height = 56 }) {
  const pts = items.slice(0, 16);
  if (pts.length < 2) return null;
  const temps = pts.map((h) => convertTemp(h.temp, unit) ?? 0);
  const min = Math.min(...temps);
  const max = Math.max(...temps);
  const span = Math.max(1, max - min);
  const padX = 12;
  const padY = 12;
  const stepX = (width - padX * 2) / (pts.length - 1);

  const coords = temps.map((val, i) => ({
    x: padX + i * stepX,
    y: padY + (1 - (val - min) / span) * (height - padY * 2),
  }));

  const lineD = coords.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const areaD = `${lineD} L ${coords[coords.length - 1].x.toFixed(1)} ${height} L ${coords[0].x.toFixed(1)} ${height} Z`;
  const active = coords[Math.min(Math.max(0, selectedIdx), coords.length - 1)];

  return (
    <Svg width={width} height={height}>
      <Defs>
        <SvgLinearGradient id="hourlyAreaGrad" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor={color} stopOpacity="0.38" />
          <Stop offset="100%" stopColor={color} stopOpacity="0.02" />
        </SvgLinearGradient>
        <SvgLinearGradient id="hourlyLineGrad" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0%" stopColor={color} stopOpacity="1" />
          <Stop offset="100%" stopColor={endColor} stopOpacity="1" />
        </SvgLinearGradient>
      </Defs>
      <Path d={areaD} fill="url(#hourlyAreaGrad)" />
      <Path
        d={lineD}
        stroke="url(#hourlyLineGrad)"
        strokeWidth="2.6"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx={active.x} cy={active.y} r="7.5" fill={color} opacity="0.28" />
      <Circle cx={active.x} cy={active.y} r="4.5" fill="#FFFFFF" stroke={color} strokeWidth="2.2" />
    </Svg>
  );
}

/**
 * Curved Apple Weather Sunrise/Sunset Arc Gauge.
 */
function SunArcGauge({ progress, isDark, width = 260 }) {
  const safeW = Math.max(180, width);
  const h = 68;
  const cx = safeW / 2;
  const baseY = 58;
  const rx = safeW * 0.42;
  const ry = 44;
  const p = progress != null ? Math.max(0, Math.min(1, progress)) : 0;
  const angle = Math.PI * (1 - p);
  const sunX = cx + rx * Math.cos(angle);
  const sunY = baseY - ry * Math.sin(angle);

  const trackD = `M ${cx - rx} ${baseY} A ${rx} ${ry} 0 0 1 ${cx + rx} ${baseY}`;
  const activeD = `M ${cx - rx} ${baseY} A ${rx} ${ry} 0 0 1 ${sunX.toFixed(1)} ${sunY.toFixed(1)}`;

  return (
    <Svg width={safeW} height={h}>
      <Defs>
        <SvgLinearGradient id="sunArcGrad" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0%" stopColor="#FF9F0A" />
          <Stop offset="100%" stopColor="#FFD60A" />
        </SvgLinearGradient>
      </Defs>
      {/* Horizon rule */}
      <Path
        d={`M 6 ${baseY} L ${safeW - 6} ${baseY}`}
        stroke={isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)'}
        strokeWidth="1"
      />
      {/* Dashed full arc */}
      <Path
        d={trackD}
        stroke={isDark ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.14)'}
        strokeWidth="2.2"
        strokeDasharray="4 4"
        fill="none"
      />
      {progress != null && progress > 0 && (
        <Path d={activeD} stroke="url(#sunArcGrad)" strokeWidth="3" fill="none" strokeLinecap="round" />
      )}
      {progress != null && (
        <>
          <Circle cx={sunX} cy={sunY} r="10" fill="#FFD60A" opacity="0.28" />
          <Circle cx={sunX} cy={sunY} r="5.5" fill="#FFD60A" stroke="#FFFFFF" strokeWidth="2" />
        </>
      )}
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
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [selectedHourIdx, setSelectedHourIdx] = useState(0);
  const [expandedDayIdx, setExpandedDayIdx] = useState(null);
  const [unit, setUnit] = useState('C');
  const [sparkWidth, setSparkWidth] = useState(260);
  const [arcWidth, setArcWidth] = useState(260);
  const requestIdRef = useRef(0);

  // Subtle ambient float animation for the hero weather icon
  const floatAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: 1,
          duration: 2400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 2400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [floatAnim]);

  // Spin animation when silently refreshing
  const spinAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!refreshing) {
      spinAnim.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.timing(spinAnim, {
        toValue: 1,
        duration: 850,
        easing: Easing.linear,
        useNativeDriver: USE_NATIVE_DRIVER,
      })
    );
    loop.start();
    return () => loop.stop();
  }, [refreshing, spinAnim]);

  // Load saved °C / °F preference once
  useEffect(() => {
    getItem(UNIT_KEY)
      .then((val) => {
        if (val === 'F' || val === 'C') setUnit(val);
      })
      .catch(() => {});
  }, []);

  const toggleUnit = () => {
    const next = unit === 'C' ? 'F' : 'C';
    setUnit(next);
    setItem(UNIT_KEY, next).catch(() => {});
  };

  const isDark = theme?.isDark !== false;
  const accent = theme?.accent || '#0A84FF';
  const accentEnd = theme?.accentGradEnd || '#64D2FF';
  const textColor = theme?.text || (isDark ? '#FFFFFF' : '#000000');
  const textSecondary = theme?.textSecondary || (isDark ? 'rgba(235,235,245,0.84)' : '#2C2C30');
  const textMuted = theme?.textMuted || (isDark ? 'rgba(235,235,245,0.58)' : '#63636A');
  const pillSurface = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(118,118,128,0.10)';

  const fetchWeather = useCallback(async (isSilentRefresh = false) => {
    if (!hasLocation) {
      setWeather(null);
      setLoading(false);
      setRefreshing(false);
      setError('Invalid location');
      return;
    }

    const reqId = ++requestIdRef.current;
    if (isSilentRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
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
      setSelectedHourIdx(0);
      if (autoLocation && bundle?.weather) {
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
        if (!isSilentRefresh) {
          setError(e?.message || 'Weather unavailable');
          setForecast([]);
          setHourly([]);
        }
      }
    } finally {
      if (reqId === requestIdRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [hasLocation, hasCoords, lat, lon, city, autoLocation]);

  useEffect(() => {
    fetchWeather(false);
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
    () => buildMorningTip(weather, aqiInfo, nextRainLabel, unit),
    [weather, aqiInfo, nextRainLabel, unit]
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
          onPress={() => fetchWeather(false)}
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
            {convertTemp(weather.temperature, unit)}°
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
    return onPress ? <Pressable onPress={onPress}>{inner}</Pressable> : inner;
  }

  // Full Card: Initial Loading (silent refresh keeps existing data visible!)
  if (loading && !weather) {
    return (
      <LiquidGlass tint={isDark ? theme?.card || '#1C1C1E' : '#FFFFFF'} intensity="regular" radius={30}>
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
      <LiquidGlass tint={isDark ? theme?.card || '#1C1C1E' : '#FFFFFF'} intensity="regular" radius={30}>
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
            onPress={() => fetchWeather(false)}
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
  const sunCountdown = formatSunCountdown(weather.sunrise, weather.sunset);
  const sunProgress =
    weather.sunrise && weather.sunset && weather.sunset > weather.sunrise
      ? Math.max(0, Math.min(1, (Date.now() - weather.sunrise) / (weather.sunset - weather.sunrise)))
      : null;
  const aqiPct = getAqiProgressPct(weather.aqi);
  const uvVal =
    weather.uvIndex != null && !Number.isNaN(Number(weather.uvIndex))
      ? Number(weather.uvIndex)
      : null;
  const uvPct = uvVal != null ? Math.max(0, Math.min(100, (uvVal / 11) * 100)) : null;

  const displayTemp = convertTemp(weather.temperature, unit);
  const displayFeels = convertTemp(weather.feelsLike, unit);
  const displayHigh = convertTemp(weather.highTemp, unit);
  const displayLow = convertTemp(weather.lowTemp, unit);
  const feelsDelta =
    weather.feelsLike != null && weather.temperature != null
      ? Math.round(weather.feelsLike - weather.temperature)
      : 0;
  const feelsTag =
    Math.abs(feelsDelta) <= 1
      ? 'Feels true'
      : feelsDelta > 1
        ? `Feels warmer`
        : `Feels cooler`;

  const heroRangePct =
    weather.highTemp != null && weather.lowTemp != null && weather.highTemp > weather.lowTemp
      ? Math.max(
          4,
          Math.min(
            96,
            ((weather.temperature - weather.lowTemp) / (weather.highTemp - weather.lowTemp)) * 100
          )
        )
      : null;

  const tabOptions = [
    { key: 'overview', label: t('weather.overview', 'Overview') },
    ...(hourly.length > 0 ? [{ key: 'hourly', label: t('weather.hourly', 'Hourly') }] : []),
    { key: 'air', label: t('weather.airAndSun', 'Air & Sun') },
    ...(forecast.length > 0 ? [{ key: 'daily', label: t('weather.week', '7-Day') }] : []),
  ];
  const currentTab = tabOptions.some((o) => o.key === activeTab) ? activeTab : 'overview';

  const updatedLabel = refreshing ? 'Updating…' : weather.timestamp ? formatClockTime(weather.timestamp) : '';
  const umbrellaText =
    (weather.rainChance ?? 0) >= 40
      ? 'Bring Umbrella'
      : (weather.rainChance ?? 0) >= 25
        ? 'Light Rain Risk'
        : 'No Umbrella Needed';
  const umbrellaColor =
    (weather.rainChance ?? 0) >= 40
      ? '#32ADE6'
      : (weather.rainChance ?? 0) >= 25
        ? '#FF9F0A'
        : '#30D158';

  const activeHour = hourly[Math.min(selectedHourIdx, Math.max(0, hourly.length - 1))] || null;

  const metricsGrid = [
    {
      icon: 'water-outline',
      label: 'Humidity',
      value: `${weather.humidity}%`,
      sub: `${humidityHint.label}${weather.dewPoint != null ? ` · Dew ${convertTemp(weather.dewPoint, unit)}°` : ''}`,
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
      radius={32}
      accentColor={auraColor}
      useBlur
    >
      {/* Dynamic Atmospheric Sky Gradient */}
      <LinearGradient
        pointerEvents="none"
        colors={skyGrad}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0.9 }}
        style={StyleSheet.absoluteFill}
      />
      {/* Subtle refractive orb glow behind hero icon */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.skyOrb,
          {
            backgroundColor: withAlpha(auraColor, isDark ? 0.24 : 0.16),
            transform: [
              {
                scale: floatAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.92, 1.1],
                }),
              },
            ],
          },
        ]}
      />

      <View style={styles.container}>
        {/* Header: Location + °C/°F Switch + Silent Refresh */}
        <View style={styles.headerRow}>
          <View style={styles.locWrap}>
            <Ionicons name="location" size={14} color={auraColor} />
            <Text style={[styles.locTitle, { color: textColor }]} numberOfLines={1}>
              {locationTitle || 'Local Weather'}
            </Text>
          </View>
          <View style={styles.headerRight}>
            <GlassPress
              onPress={toggleUnit}
              accessibilityLabel={`Switch to ${unit === 'C' ? 'Fahrenheit' : 'Celsius'}`}
              style={[styles.unitPill, { backgroundColor: pillSurface }]}
            >
              <Text style={[styles.unitText, { color: unit === 'C' ? textColor : textMuted }]}>°C</Text>
              <Text style={[styles.unitDivider, { color: textMuted }]}>/</Text>
              <Text style={[styles.unitText, { color: unit === 'F' ? textColor : textMuted }]}>°F</Text>
            </GlassPress>
            {updatedLabel ? (
              <Text style={[styles.updatedText, { color: refreshing ? auraColor : textMuted }]}>
                {updatedLabel}
              </Text>
            ) : null}
            <Animated.View
              style={{
                transform: [
                  {
                    rotate: spinAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: ['0deg', '360deg'],
                    }),
                  },
                ],
              }}
            >
              <GlassIconButton
                icon="refresh"
                size={15}
                diameter={32}
                theme={theme}
                color={refreshing ? auraColor : textSecondary}
                onPress={() => fetchWeather(true)}
                accessibilityLabel="Refresh weather"
              />
            </Animated.View>
          </View>
        </View>

        {/* Hero Temp + Condition + Animated Icon */}
        <View style={styles.heroRow}>
          <View style={styles.heroLeft}>
            <Text style={[styles.heroTemp, { color: textColor }]}>{displayTemp}°</Text>
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={[styles.heroCondition, { color: textColor }]} numberOfLines={1}>
                {description}
              </Text>
              <Text style={[styles.heroFeels, { color: textMuted }]}>
                Feels {displayFeels}° · {feelsTag}
              </Text>
            </View>
          </View>

          <Animated.View
            style={[
              styles.heroIconWrap,
              {
                backgroundColor: withAlpha(auraColor, isDark ? 0.24 : 0.14),
                borderColor: withAlpha(auraColor, 0.34),
                transform: [
                  {
                    translateY: floatAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [2, -4],
                    }),
                  },
                ],
              },
            ]}
          >
            <Ionicons name={getForecastIconName(weather.icon)} size={34} color={auraColor} />
          </Animated.View>
        </View>

        {/* Today High/Low Interactive Range Strip */}
        {displayLow != null && displayHigh != null && heroRangePct != null && (
          <View style={styles.heroRangeRow}>
            <Text style={[styles.heroRangeLabel, { color: textMuted }]}>L {displayLow}°</Text>
            <View
              style={[
                styles.heroRangeTrack,
                { backgroundColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)' },
              ]}
            >
              <LinearGradient
                colors={['#64D2FF', '#FFD60A', '#FF9F0A']}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={StyleSheet.absoluteFill}
              />
              <View style={[styles.heroRangePin, { left: `${heroRangePct}%` }]} />
            </View>
            <Text style={[styles.heroRangeLabel, { color: textColor }]}>H {displayHigh}°</Text>
          </View>
        )}

        {/* Actionable Morning Tip Banner */}
        {morningTip && (
          <View
            style={[
              styles.tipBanner,
              {
                backgroundColor: withAlpha(morningTip.color, isDark ? 0.17 : 0.11),
                borderColor: withAlpha(morningTip.color, 0.28),
              },
            ]}
          >
            <Ionicons name={morningTip.icon} size={15} color={morningTip.color} />
            <Text style={[styles.tipText, { color: textSecondary }]} numberOfLines={2}>
              {morningTip.text}
            </Text>
          </View>
        )}

        {/* Quick Outfit & Umbrella Chips */}
        {showDetails && (
          <View style={styles.quickPillRow}>
            <View style={[styles.infoChip, { backgroundColor: pillSurface }]}>
              <Ionicons name="shirt-outline" size={13} color={accent} />
              <Text style={[styles.infoChipText, { color: textColor }]} numberOfLines={1}>
                {clothingAdvice}
              </Text>
            </View>
            <View
              style={[
                styles.infoChip,
                { backgroundColor: withAlpha(umbrellaColor, isDark ? 0.18 : 0.12) },
              ]}
            >
              <Ionicons name="umbrella-outline" size={13} color={umbrellaColor} />
              <Text style={[styles.infoChipText, { color: umbrellaColor }]} numberOfLines={1}>
                {umbrellaText}
              </Text>
            </View>
          </View>
        )}

        {/* Segmented Tabs with Liquid Glass Accent */}
        {showDetails && (
          <GlassSegmentedControl
            options={tabOptions}
            value={currentTab}
            onChange={setActiveTab}
            theme={theme}
            height={38}
            accentTint
          />
        )}

        {/* Tab Bodies */}
        {showDetails && (
          <GlassScreenEnter triggerKey={currentTab}>
            {/* TAB: OVERVIEW */}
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
                            <Text style={[styles.metricLabel, { color: textMuted }]}>
                              {m.label}
                            </Text>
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

                {/* Curved SVG Sun Arc Path + Moon Phase */}
                {(weather.sunrise || weather.sunset) && (
                  <View
                    onLayout={(e) => {
                      const w = e.nativeEvent.layout.width;
                      if (w > 120) setArcWidth(w - 28);
                    }}
                    style={[styles.sunCard, { backgroundColor: pillSurface }]}
                  >
                    <View style={styles.sunTop}>
                      <Text style={[styles.daylightText, { color: textColor }]}>
                        {sunCountdown || daylightLabel || 'Sun Path'}
                      </Text>
                      {daylightLabel && sunCountdown ? (
                        <Text style={[styles.sunMutedSmall, { color: textMuted }]}>
                          {daylightLabel}
                        </Text>
                      ) : null}
                    </View>

                    <View style={{ alignItems: 'center' }}>
                      <SunArcGauge progress={sunProgress} isDark={isDark} width={arcWidth} />
                    </View>

                    <View style={styles.sunTimesRow}>
                      <View style={styles.sunTimeBlock}>
                        <Ionicons name="sunny-outline" size={14} color="#FF9F0A" />
                        <Text style={[styles.sunTimeVal, { color: textColor }]}>
                          {formatClockTime(weather.sunrise)}
                        </Text>
                      </View>
                      <View style={styles.sunTimeBlock}>
                        <Ionicons name="moon-outline" size={14} color="#BF5AF2" />
                        <Text style={[styles.sunTimeVal, { color: textColor }]}>
                          {formatClockTime(weather.sunset)}
                        </Text>
                      </View>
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

            {/* TAB: INTERACTIVE HOURLY */}
            {currentTab === 'hourly' && hourly.length > 0 && (
              <View style={styles.tabBody}>
                {activeHour && (
                  <View
                    style={[
                      styles.hourCallout,
                      {
                        backgroundColor: withAlpha(auraColor, isDark ? 0.16 : 0.11),
                        borderColor: withAlpha(auraColor, 0.3),
                      },
                    ]}
                  >
                    <Ionicons
                      name={getForecastIconName(activeHour.icon)}
                      size={22}
                      color={getWeatherConditionInfo(activeHour.condition).color}
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.calloutTitle, { color: textColor }]}>
                        {activeHour.label} · {convertTemp(activeHour.temp, unit)}°{unit}
                      </Text>
                      <Text style={[styles.calloutSub, { color: textMuted }]}>
                        {activeHour.condition || 'Forecast'}
                        {activeHour.rainChance > 0 ? ` · ${activeHour.rainChance}% rain` : ''}
                        {activeHour.windSpeed != null ? ` · ${activeHour.windSpeed} m/s` : ''}
                      </Text>
                    </View>
                    {selectedHourIdx > 0 && (
                      <GlassPress
                        onPress={() => setSelectedHourIdx(0)}
                        style={[styles.nowJumpPill, { backgroundColor: pillSurface }]}
                      >
                        <Text style={[styles.nowJumpText, { color: accent }]}>Now</Text>
                      </GlassPress>
                    )}
                  </View>
                )}

                {hourlySummary && (
                  <View style={styles.summaryStrip}>
                    <View style={[styles.sumChip, { backgroundColor: pillSurface }]}>
                      <Text style={[styles.sumLabel, { color: textMuted }]}>Peak</Text>
                      <Text style={[styles.sumVal, { color: textColor }]}>
                        {convertTemp(hourlySummary.peakTemp.temp, unit)}° · {hourlySummary.peakTemp.label}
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
                  <HourlySparkline
                    items={hourly}
                    color={auraColor}
                    endColor={accentEnd}
                    selectedIdx={selectedHourIdx}
                    unit={unit}
                    width={sparkWidth}
                  />
                </View>

                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.hourlyScroll}
                >
                  {hourly.slice(0, 16).map((h, idx) => {
                    const isSelected = idx === selectedHourIdx;
                    return (
                      <GlassPress
                        key={`${h.time}-${idx}`}
                        onPress={() => setSelectedHourIdx(idx)}
                        style={[
                          styles.hourCard,
                          {
                            backgroundColor: isSelected
                              ? withAlpha(auraColor, isDark ? 0.28 : 0.16)
                              : pillSurface,
                            borderColor: isSelected
                              ? withAlpha(auraColor, 0.55)
                              : 'transparent',
                            borderWidth: 1,
                          },
                        ]}
                      >
                        <Text style={[styles.hourLabel, { color: isSelected ? auraColor : textMuted }]}>
                          {h.label}
                        </Text>
                        <Ionicons
                          name={getForecastIconName(h.icon)}
                          size={19}
                          color={getWeatherConditionInfo(h.condition).color}
                        />
                        <Text style={[styles.hourTemp, { color: textColor }]}>
                          {convertTemp(h.temp, unit)}°
                        </Text>
                        <Text
                          style={[
                            styles.hourRain,
                            { color: h.rainChance > 0 ? '#32ADE6' : textMuted },
                          ]}
                        >
                          {h.rainChance > 0 ? `${h.rainChance}%` : '–'}
                        </Text>
                      </GlassPress>
                    );
                  })}
                </ScrollView>
              </View>
            )}

            {/* TAB: AIR & SUN */}
            {currentTab === 'air' && (
              <View style={styles.tabBody}>
                <View style={[styles.aqiCard, { backgroundColor: pillSurface }]}>
                  <View style={styles.aqiTop}>
                    <View>
                      <Text style={[styles.aqiLabel, { color: textMuted }]}>
                        US Air Quality (AQI)
                      </Text>
                      <View style={styles.aqiValRow}>
                        <Text style={[styles.aqiNum, { color: textColor }]}>
                          {weather.aqi != null ? weather.aqi : '--'}
                        </Text>
                        <View
                          style={[
                            styles.aqiBadge,
                            { backgroundColor: withAlpha(aqiInfo.color, 0.2) },
                          ]}
                        >
                          <Text style={[styles.aqiBadgeText, { color: aqiInfo.color }]}>
                            {aqiInfo.label}
                          </Text>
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
                      <View
                        style={[
                          styles.spectrumPin,
                          { left: `${Math.max(2, Math.min(98, aqiPct))}%` },
                        ]}
                      />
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
                            <Text style={[styles.polVal, { color: textColor }]}>
                              {p.value} µg/m³
                            </Text>
                          </View>
                          <View
                            style={[
                              styles.polTrack,
                              {
                                backgroundColor: isDark
                                  ? 'rgba(255,255,255,0.08)'
                                  : 'rgba(0,0,0,0.07)',
                              },
                            ]}
                          >
                            <View
                              style={[
                                styles.polFill,
                                { width: `${pct}%`, backgroundColor: p.color },
                              ]}
                            />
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
                    <View
                      style={[styles.aqiBadge, { backgroundColor: withAlpha(uvInfo.color, 0.2) }]}
                    >
                      <Text style={[styles.aqiBadgeText, { color: uvInfo.color }]}>
                        {uvInfo.label}
                      </Text>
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
                      <View
                        style={[
                          styles.spectrumPin,
                          { left: `${Math.max(2, Math.min(98, uvPct))}%` },
                        ]}
                      />
                    )}
                  </View>
                  {uvInfo.advice ? (
                    <Text style={[styles.aqiAdvice, { color: textMuted }]}>{uvInfo.advice}</Text>
                  ) : null}
                </View>
              </View>
            )}

            {/* TAB: INTERACTIVE EXPANDABLE 7-DAY FORECAST */}
            {currentTab === 'daily' && forecast.length > 0 && (
              <View style={[styles.dailyCard, { backgroundColor: pillSurface }]}>
                {forecast.map((day, idx) => {
                  const dObj = new Date(day.date);
                  const dayName = idx === 0 ? 'Today' : WEEKDAY[dObj.getDay()] || '';
                  const span = Math.max(1, forecastBounds.max - forecastBounds.min);
                  const leftPct = ((day.minTemp - forecastBounds.min) / span) * 100;
                  const widthPct = Math.max(10, ((day.maxTemp - day.minTemp) / span) * 100);
                  const expanded = expandedDayIdx === idx;
                  const dayCond = getWeatherConditionInfo(day.condition);
                  return (
                    <View key={`${day.date}-${idx}`}>
                      <Pressable
                        onPress={() => setExpandedDayIdx(expanded ? null : idx)}
                        style={styles.dailyRow}
                      >
                        <Text style={[styles.dayName, { color: textColor }]}>{dayName}</Text>
                        <View style={styles.dayIconCol}>
                          <Ionicons
                            name={getForecastIconName(day.icon)}
                            size={18}
                            color={dayCond.color}
                          />
                          {day.rainChance > 0 && (
                            <Text style={styles.dayRainPct}>{day.rainChance}%</Text>
                          )}
                        </View>
                        <Text style={[styles.dayMin, { color: textMuted }]}>
                          {convertTemp(day.minTemp, unit)}°
                        </Text>
                        <View
                          style={[
                            styles.tempRangeTrack,
                            {
                              backgroundColor: isDark
                                ? 'rgba(255,255,255,0.10)'
                                : 'rgba(0,0,0,0.08)',
                            },
                          ]}
                        >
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
                        <Text style={[styles.dayMax, { color: textColor }]}>
                          {convertTemp(day.maxTemp, unit)}°
                        </Text>
                        <Ionicons
                          name={expanded ? 'chevron-up' : 'chevron-down'}
                          size={14}
                          color={textMuted}
                        />
                      </Pressable>
                      {expanded && (
                        <View
                          style={[
                            styles.dayExpanded,
                            {
                              backgroundColor: isDark
                                ? 'rgba(255,255,255,0.04)'
                                : 'rgba(0,0,0,0.03)',
                            },
                          ]}
                        >
                          <Text style={[styles.dayExpandedText, { color: textSecondary }]}>
                            {day.condition || 'Forecast'} · High {convertTemp(day.maxTemp, unit)}°{unit} / Low {convertTemp(day.minTemp, unit)}°{unit}
                            {day.rainChance != null ? ` · Rain ${day.rainChance}%` : ''}
                          </Text>
                          <Text style={[styles.dayExpandedHint, { color: textMuted }]}>
                            {getClothingAdvice(day.maxTemp, day.rainChance, weather.windSpeed)}
                          </Text>
                        </View>
                      )}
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
  skyOrb: {
    position: 'absolute',
    top: -36,
    right: -28,
    width: 150,
    height: 150,
    borderRadius: 75,
  },
  container: { padding: 18, gap: 13 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  locWrap: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6, minWidth: 0 },
  locTitle: { fontFamily: 'Ubuntu_700Bold', fontSize: 15, flexShrink: 1 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  unitPill: { flexDirection: 'row', alignItems: 'center', gap: 2, paddingHorizontal: 8, paddingVertical: 5, borderRadius: 999 },
  unitText: { fontFamily: 'Ubuntu_700Bold', fontSize: 11.5 },
  unitDivider: { fontFamily: 'Ubuntu_400Regular', fontSize: 10.5 },
  updatedText: { fontFamily: 'Ubuntu_500Medium', fontSize: 11, fontVariant: ['tabular-nums'] },
  heroRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  heroLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 13, minWidth: 0 },
  heroTemp: { fontFamily: 'Ubuntu_700Bold', fontSize: 56, lineHeight: 60, letterSpacing: -2.4, fontVariant: ['tabular-nums'] },
  heroCondition: { fontFamily: 'Ubuntu_700Bold', fontSize: 17 },
  heroFeels: { fontFamily: 'Ubuntu_500Medium', fontSize: 12.5, fontVariant: ['tabular-nums'] },
  heroIconWrap: { width: 62, height: 62, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  heroRangeRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  heroRangeLabel: { fontFamily: 'Ubuntu_700Bold', fontSize: 12, fontVariant: ['tabular-nums'] },
  heroRangeTrack: { flex: 1, height: 7, borderRadius: 999, overflow: 'visible', justifyContent: 'center' },
  heroRangePin: { position: 'absolute', width: 13, height: 13, borderRadius: 6.5, backgroundColor: '#FFFFFF', marginLeft: -6.5, borderWidth: 2, borderColor: 'rgba(0,0,0,0.28)' },
  tipBanner: { flexDirection: 'row', alignItems: 'center', gap: 9, borderRadius: 16, borderWidth: 1, paddingHorizontal: 13, paddingVertical: 10 },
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
  sunCard: { borderRadius: 22, padding: 14, gap: 8 },
  sunTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sunMutedSmall: { fontFamily: 'Ubuntu_500Medium', fontSize: 11.5 },
  sunTimesRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: -2 },
  sunTimeBlock: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  sunTimeVal: { fontFamily: 'Ubuntu_700Bold', fontSize: 13.5, fontVariant: ['tabular-nums'] },
  daylightText: { fontFamily: 'Ubuntu_700Bold', fontSize: 13 },
  moonRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6, marginTop: 2 },
  moonText: { fontFamily: 'Ubuntu_500Medium', fontSize: 11.5 },
  hourCallout: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 13, paddingVertical: 10, borderRadius: 18, borderWidth: 1 },
  calloutTitle: { fontFamily: 'Ubuntu_700Bold', fontSize: 14, fontVariant: ['tabular-nums'] },
  calloutSub: { fontFamily: 'Ubuntu_400Regular', fontSize: 12 },
  nowJumpPill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  nowJumpText: { fontFamily: 'Ubuntu_700Bold', fontSize: 11.5 },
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
  dailyRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 12, gap: 9 },
  dayName: { width: 50, fontFamily: 'Ubuntu_700Bold', fontSize: 14 },
  dayIconCol: { width: 40, alignItems: 'center', gap: 1 },
  dayRainPct: { fontFamily: 'Ubuntu_700Bold', fontSize: 10, color: '#32ADE6', fontVariant: ['tabular-nums'] },
  dayMin: { width: 32, textAlign: 'right', fontFamily: 'Ubuntu_500Medium', fontSize: 13.5, fontVariant: ['tabular-nums'] },
  tempRangeTrack: { flex: 1, height: 6, borderRadius: 999, position: 'relative', overflow: 'hidden' },
  tempRangeFill: { position: 'absolute', top: 0, bottom: 0, borderRadius: 999 },
  dayMax: { width: 32, fontFamily: 'Ubuntu_700Bold', fontSize: 13.5, fontVariant: ['tabular-nums'] },
  dayExpanded: { paddingHorizontal: 16, paddingBottom: 12, paddingTop: 4, gap: 3 },
  dayExpandedText: { fontFamily: 'Ubuntu_500Medium', fontSize: 12.5 },
  dayExpandedHint: { fontFamily: 'Ubuntu_400Regular', fontSize: 12 },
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
