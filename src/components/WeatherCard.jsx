import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Location from 'expo-location';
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
import { useTranslation } from '../hooks/useTranslation';

const TABS = [
  { id: 'overview', key: 'weather.overview', label: 'Overview' },
  { id: 'hourly', key: 'weather.hourly', label: 'Hourly' },
  { id: 'air', key: 'weather.airAndSun', label: 'Air & Sun' },
  { id: 'daily', key: 'weather.week', label: '7-Day' },
];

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
    sunny: 'sunny-outline',
    moon: 'moon-outline',
    'partly-cloudy': 'partly-sunny-outline',
    'partly-cloudy-night': 'partly-sunny-outline',
    cloud: 'cloud-outline',
    rainy: 'rainy-outline',
    thunderstorm: 'thunderstorm-outline',
    snow: 'snow-outline',
  };
  return map[icon] || 'partly-sunny-outline';
}

function buildMorningTip(weather, aqiInfo, nextRainText) {
  if (!weather) return null;
  if (weather.rainChance != null && weather.rainChance >= 60) {
    return {
      icon: 'umbrella-outline',
      color: '#38BDF8',
      text: `${nextRainText && nextRainText !== 'No rain data' ? nextRainText : `High rain chance (${weather.rainChance}%)`} — carry an umbrella.`,
    };
  }
  if (weather.aqi != null && weather.aqi > 150) {
    return {
      icon: 'shield-outline',
      color: aqiInfo.color,
      text: `AQI ${weather.aqi} (${aqiInfo.label}) — ${aqiInfo.advice}.`,
    };
  }
  if (weather.uvIndex != null && weather.uvIndex >= 6) {
    return {
      icon: 'sunny-outline',
      color: '#F59E0B',
      text: `Strong UV (${weather.uvIndex}) — sunglasses & sunscreen advised.`,
    };
  }
  if (weather.temperature <= 10) {
    return {
      icon: 'snow-outline',
      color: '#60A5FA',
      text: `Chilly ${weather.temperature}°C outside — layer up this morning.`,
    };
  }
  if (weather.feelsLike >= 34) {
    return {
      icon: 'flame-outline',
      color: '#F97316',
      text: `Feels like ${weather.feelsLike}°C — stay hydrated today.`,
    };
  }
  if (aqiInfo?.advice) {
    return { icon: 'sparkles-outline', color: '#10B981', text: aqiInfo.advice };
  }
  return null;
}

function getGlassPalette(theme, auraColor) {
  const isDark = theme.isDark !== false;
  return {
    isDark,
    cardBg: isDark ? theme.card : 'rgba(255,255,255,0.88)',
    borderTint: isDark ? `${auraColor}44` : `${auraColor}38`,
    auraStart: isDark ? `${auraColor}2E` : `${auraColor}22`,
    auraMid: isDark ? `${auraColor}0E` : `${auraColor}0A`,
    sheenTop: isDark ? 'rgba(224,236,255,0.11)' : 'rgba(255,255,255,0.88)',
    sheenBottom: isDark ? 'rgba(8,12,24,0.18)' : 'rgba(218,228,252,0.12)',
    innerBevel: isDark ? 'rgba(255,255,255,0.09)' : 'rgba(255,255,255,0.90)',
    specularPeak: isDark ? 'rgba(255,255,255,0.44)' : 'rgba(255,255,255,0.98)',
    tileBg: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.032)',
    tileBgStrong: isDark ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.74)',
    tileBorder: isDark ? theme.cardBorder : 'rgba(15,23,42,0.07)',
    pillBg: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.045)',
    tabRailBg: isDark ? 'rgba(0,0,0,0.24)' : 'rgba(15,23,42,0.055)',
    tabActiveBg: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.95)',
    tabActiveBorder: isDark ? 'rgba(255,255,255,0.22)' : 'rgba(15,23,42,0.08)',
    trackBg: isDark ? 'rgba(255,255,255,0.10)' : 'rgba(15,23,42,0.10)',
    shadowStyle:
      Platform.OS === 'web'
        ? {
            boxShadow: isDark
              ? '0px 10px 28px rgba(0,0,0,0.34)'
              : '0px 8px 24px rgba(15,23,42,0.08)',
          }
        : {
            shadowColor: '#000000',
            shadowOpacity: isDark ? 0.30 : 0.08,
            shadowRadius: 16,
            shadowOffset: { width: 0, height: 6 },
            elevation: isDark ? 6 : 3,
          },
  };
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
  const requestIdRef = useRef(0);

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
          throw new Error('Location permission is needed to show local weather.');
        }
        const position = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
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
          // Reverse geocoding is optional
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
    } catch (e) {
      if (reqId === requestIdRef.current) {
        setError(e?.message || 'Weather unavailable');
        setForecast([]);
        setHourly([]);
      }
    } finally {
      if (reqId === requestIdRef.current) {
        setLoading(false);
      }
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
    () =>
      weather
        ? getClothingAdvice(weather.temperature, weather.rainChance, weather.windSpeed)
        : '',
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
      if (h.windSpeed != null && (maxWind == null || h.windSpeed > maxWind)) {
        maxWind = h.windSpeed;
      }
    }
    return { peakTemp, peakRain, maxWind };
  }, [hourly]);

  const isDark = theme.isDark !== false;
  const compactBg = isDark ? 'rgba(255,255,255,0.055)' : 'rgba(255,255,255,0.78)';
  const compactBorder = isDark ? theme.cardBorder : 'rgba(15,23,42,0.09)';

  // Compact Pill Mode (used in WorldTabScreen)
  if (compact) {
    if (loading) {
      return (
        <View style={[styles.compactPill, { backgroundColor: compactBg, borderColor: compactBorder }]}>
          <ActivityIndicator size="small" color={theme.textMuted} />
        </View>
      );
    }

    if (error || !weather) {
      return (
        <Pressable
          onPress={fetchWeather}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Retry loading weather"
          style={({ pressed }) => [
            styles.compactPill,
            { backgroundColor: compactBg, borderColor: compactBorder, opacity: pressed ? 0.5 : 0.7 },
          ]}
        >
          <Ionicons name="cloud-offline-outline" size={13} color={theme.textMuted} />
          <Text style={[styles.compactTemp, { color: theme.textMuted }]}>--°</Text>
        </Pressable>
      );
    }

    const compactContent = (
      <>
        <Ionicons
          name={conditionInfo?.icon || 'sunny-outline'}
          size={14}
          color={conditionInfo?.color || theme.textSecondary}
        />
        <Text style={[styles.compactTemp, { color: theme.textSecondary }]}>
          {Math.round(weather.temperature)}°
        </Text>
      </>
    );

    if (!onPress) {
      return (
        <View style={[styles.compactPill, { backgroundColor: compactBg, borderColor: compactBorder }]}>
          {compactContent}
        </View>
      );
    }

    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          styles.compactPill,
          { backgroundColor: compactBg, borderColor: compactBorder, opacity: pressed ? 0.55 : 1 },
        ]}
      >
        {compactContent}
      </Pressable>
    );
  }

  // Full Weather Card: Loading
  if (loading) {
    return (
      <View
        style={[
          styles.fullCard,
          styles.centeredCard,
          { backgroundColor: theme.card, borderColor: theme.cardBorder },
        ]}
      >
        <ActivityIndicator size="small" color={theme.accent} />
        <Text style={[styles.loadingText, { color: theme.textMuted }]}>
          {t('weather.loading', 'Loading weather...')}
        </Text>
      </View>
    );
  }

  // Full Weather Card: Error / Retry
  if (error || !weather) {
    const errorDisplay =
      error === 'Weather unavailable' || !error
        ? t('weather.unavailable', 'Weather unavailable')
        : error;
    return (
      <Pressable
        onPress={fetchWeather}
        accessibilityRole="button"
        accessibilityLabel={`${errorDisplay}. ${t('weather.tapRetry', 'Tap to retry')}`}
        style={[
          styles.fullCard,
          styles.centeredCard,
          { backgroundColor: theme.card, borderColor: theme.cardBorder },
        ]}
      >
        <Ionicons name="cloud-offline-outline" size={24} color={theme.textMuted} />
        <Text style={[styles.errorText, { color: theme.textMuted }]}>
          {errorDisplay}
        </Text>
        <Text style={[styles.retryText, { color: theme.accent }]}>
          {t('weather.tapRetry', 'Tap to retry')}
        </Text>
      </Pressable>
    );
  }

  const auraColor = conditionInfo?.color || theme.accent;
  const glass = getGlassPalette(theme, auraColor);
  const locationTitle = [weather.city, weather.country].filter(Boolean).join(', ');
  const description = weather.description
    ? weather.description.charAt(0).toUpperCase() + weather.description.slice(1)
    : 'Clear';
  const daylightLabel = formatDaylight(weather.daylightSeconds);
  const sunProgress =
    weather.sunrise && weather.sunset && weather.sunset > weather.sunrise
      ? Math.max(
          0,
          Math.min(1, (Date.now() - weather.sunrise) / (weather.sunset - weather.sunrise))
        )
      : null;

  const rainPct = weather.rainChance ?? 0;
  const umbrellaValue =
    rainPct >= 40 ? 'Bring it' : rainPct >= 25 ? 'Maybe' : 'Leave it';
  const umbrellaColor =
    rainPct >= 40 ? '#38BDF8' : rainPct >= 25 ? '#F59E0B' : '#10B981';

  const hasRainToday = weather.rainTotal != null && weather.rainTotal > 0;
  const visibleTabs = TABS.filter((t) => {
    if (t.id === 'hourly') return hourly.length > 0;
    if (t.id === 'daily') return forecast.length > 0;
    return true;
  });
  const currentTab = visibleTabs.some((t) => t.id === activeTab) ? activeTab : 'overview';

  const Container = onPress ? Pressable : View;

  return (
    <Container
      onPress={onPress}
      style={
        onPress
          ? ({ pressed }) => [
              styles.fullCard,
              glass.shadowStyle,
              { backgroundColor: glass.cardBg, borderColor: glass.borderTint },
              pressed && { opacity: 0.92 },
            ]
          : [
              styles.fullCard,
              glass.shadowStyle,
              { backgroundColor: glass.cardBg, borderColor: glass.borderTint },
            ]
      }
    >
      {/* Layer 1: Atmospheric Condition Aura Gradient */}
      <LinearGradient
        pointerEvents="none"
        colors={[glass.auraStart, glass.auraMid, 'transparent']}
        start={{ x: 1, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Layer 2: Liquid Glass Body Sheen */}
      <LinearGradient
        pointerEvents="none"
        colors={[glass.sheenTop, 'transparent', glass.sheenBottom]}
        start={{ x: 0.08, y: 0 }}
        end={{ x: 0.92, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Layer 3: Optical Inner Bevel Refraction Border */}
      <View
        pointerEvents="none"
        style={[styles.innerBevel, { borderColor: glass.innerBevel }]}
      />

      {/* Layer 4: Specular Top Hairline Rim */}
      <LinearGradient
        pointerEvents="none"
        colors={['transparent', glass.specularPeak, 'transparent']}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={styles.specularTop}
      />

      {/* Layer 5: Specular Bottom Bounce Rim */}
      <LinearGradient
        pointerEvents="none"
        colors={['transparent', `${auraColor}42`, 'transparent']}
        start={{ x: 0.05, y: 0.5 }}
        end={{ x: 0.95, y: 0.5 }}
        style={styles.specularBottom}
      />

      {/* Header */}
      <View style={styles.weatherHeader}>
        <View style={{ flex: 1, paddingRight: 10 }}>
          <View style={styles.cityRow}>
            <Ionicons name="location-sharp" size={13} color={auraColor} />
            <Text style={[styles.cityName, { color: theme.text }]} numberOfLines={1}>
              {locationTitle || 'Local Weather'}
            </Text>
          </View>

          <View style={styles.conditionInline}>
            <View
              style={[
                styles.conditionIconWrap,
                { backgroundColor: `${auraColor}24`, borderColor: `${auraColor}48` },
              ]}
            >
              <Ionicons
                name={
                  weather.isDay === false && conditionInfo?.icon === 'sunny'
                    ? 'moon'
                    : conditionInfo?.icon || 'sunny-outline'
                }
                size={13}
                color={auraColor}
              />
            </View>
            <Text style={[styles.conditionText, { color: theme.textSecondary }]} numberOfLines={1}>
              {description}
            </Text>
            {!!weather.timestamp && (
              <Text style={[styles.weatherTime, { color: theme.textMuted }]}>
                • {formatClockTime(weather.timestamp)}
              </Text>
            )}
          </View>

          <View style={styles.pillRow}>
            {weather.highTemp != null && weather.lowTemp != null && (
              <View
                style={[
                  styles.miniBadge,
                  { backgroundColor: glass.pillBg, borderColor: glass.tileBorder },
                ]}
              >
                <Text style={[styles.miniBadgeText, { color: theme.textSecondary }]}>
                  H:{weather.highTemp}°  L:{weather.lowTemp}°
                </Text>
              </View>
            )}
            {weather.aqi != null && (
              <View
                style={[
                  styles.miniBadge,
                  {
                    backgroundColor: `${aqiInfo.color}1E`,
                    borderColor: `${aqiInfo.color}52`,
                  },
                ]}
              >
                <View style={[styles.dot, { backgroundColor: aqiInfo.color }]} />
                <Text style={[styles.miniBadgeText, { color: aqiInfo.color }]}>
                  AQI {weather.aqi} · {aqiInfo.label}
                </Text>
              </View>
            )}
            {hasRainToday && (
              <View
                style={[
                  styles.miniBadge,
                  {
                    backgroundColor: 'rgba(56,189,248,0.16)',
                    borderColor: 'rgba(56,189,248,0.42)',
                  },
                ]}
              >
                <Ionicons name="rainy-outline" size={10} color="#38BDF8" />
                <Text style={[styles.miniBadgeText, { color: '#38BDF8' }]}>
                  {weather.rainTotal} mm
                </Text>
              </View>
            )}
          </View>
        </View>

        <View style={styles.tempRight}>
          <Text style={[styles.mainTemp, { color: theme.text }]}>
            {Math.round(weather.temperature)}°
          </Text>
          <View style={styles.tempActions}>
            <Text style={[styles.feelsMini, { color: theme.textMuted }]}>
              {t('weather.feelsLike', 'Feels like')} {Math.round(weather.feelsLike)}°
            </Text>
            <Pressable
              onPress={fetchWeather}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Refresh weather"
              style={({ pressed }) => [
                styles.refreshBtn,
                {
                  backgroundColor: glass.pillBg,
                  borderColor: glass.tileBorder,
                  opacity: pressed ? 0.5 : 0.9,
                },
              ]}
            >
              <Ionicons name="refresh" size={12} color={theme.textSecondary} />
            </Pressable>
          </View>
        </View>
      </View>

      {/* Morning Decision Strip — readable in 1 second when half-asleep */}
      {showDetails && (
        <View style={styles.decisionGrid}>
          <DecisionChip
            icon="shirt-outline"
            title={t('weather.wear', 'Wear')}
            value={clothingAdvice}
            color="#F59E0B"
            theme={theme}
            glass={glass}
          />
          <DecisionChip
            icon="umbrella-outline"
            title={t('weather.umbrella', 'Umbrella')}
            value={umbrellaValue}
            sub={hourly.length > 0 ? nextRainLabel : rainPct > 0 ? `${rainPct}% chance` : 'Clear'}
            color={umbrellaColor}
            theme={theme}
            glass={glass}
          />
          <DecisionChip
            icon="leaf-outline"
            title={t('weather.air', 'Air')}
            value={
              weather.aqi != null
                ? `${weather.aqi} · ${aqiInfo.label}`
                : t('weather.unavailable', 'Unavailable')
            }
            sub={aqiInfo.advice || 'No AQI data'}
            color={aqiInfo.color}
            theme={theme}
            glass={glass}
          />
          <DecisionChip
            emoji={moonPhase.emoji}
            title={t('weather.moon', 'Moon')}
            value={moonPhase.name}
            sub={`${moonPhase.illumination}% lit`}
            color="#818CF8"
            theme={theme}
            glass={glass}
          />
        </View>
      )}

      {/* Interactive View Tabs */}
      {showDetails && (
        <View
          accessibilityRole="tablist"
          style={[
            styles.tabRail,
            { backgroundColor: glass.tabRailBg, borderColor: glass.tileBorder },
          ]}
        >
          {visibleTabs.map((tab) => {
            const active = currentTab === tab.id;
            return (
              <Pressable
                key={tab.id}
                onPress={() => setActiveTab(tab.id)}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                style={({ pressed }) => [
                  styles.tabBtn,
                  active && {
                    backgroundColor: glass.tabActiveBg,
                    borderColor: glass.tabActiveBorder,
                  },
                  pressed && !active && { opacity: 0.7 },
                ]}
              >
                {active && (
                  <LinearGradient
                    pointerEvents="none"
                    colors={['transparent', glass.specularPeak, 'transparent']}
                    start={{ x: 0, y: 0.5 }}
                    end={{ x: 1, y: 0.5 }}
                    style={styles.tabRim}
                  />
                )}
                <Text
                  numberOfLines={1}
                  style={[
                    styles.tabLabel,
                    { color: active ? theme.text : theme.textMuted },
                    active && styles.tabLabelActive,
                  ]}
                >
                  {t(tab.key, tab.label)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}

      {/* TAB: OVERVIEW (or compact fallback when showDetails=false) */}
      {(!showDetails || currentTab === 'overview') && (
        <View style={styles.tabBody}>
          {showDetails && morningTip && (
            <View
              style={[
                styles.tipBanner,
                {
                  backgroundColor: `${morningTip.color}16`,
                  borderColor: `${morningTip.color}40`,
                },
              ]}
            >
              <Ionicons name={morningTip.icon} size={15} color={morningTip.color} />
              <Text style={[styles.tipText, { color: theme.textSecondary }]} numberOfLines={2}>
                {morningTip.text}
              </Text>
            </View>
          )}

          {/* 6-Tile Plain-English Metrics Grid */}
          <View style={styles.metricsGrid}>
            <MetricTile
              icon="thermometer-outline"
              label={t('weather.feelsLike', 'Feels like')}
              value={`${Math.round(weather.feelsLike)}°`}
              sub={
                weather.dewPoint != null
                  ? `${t('weather.dew', 'Dew Point')} ${weather.dewPoint}°`
                  : weather.highTemp != null
                  ? `Max ${weather.highTemp}°`
                  : undefined
              }
              color="#F97316"
              theme={theme}
              glass={glass}
            />
            <MetricTile
              icon="water-outline"
              label={t('weather.humidity', 'Humidity')}
              value={`${weather.humidity}%`}
              sub={humidityHint.label !== '--' ? humidityHint.label : undefined}
              color={humidityHint.color}
              theme={theme}
              glass={glass}
            />
            <MetricTile
              icon="leaf-outline"
              label={t('weather.wind', 'Wind')}
              value={`${weather.windSpeed} m/s ${weather.windDirection || ''}`.trim()}
              sub={
                weather.windGusts != null
                  ? `${t('weather.gust', 'Gusts')} ${weather.windGusts}${weather.maxWind != null ? ` · Max ${weather.maxWind}` : ''}`
                  : weather.maxWind != null
                  ? `Max ${weather.maxWind} m/s`
                  : undefined
              }
              color="#10B981"
              theme={theme}
              glass={glass}
            />
            <MetricTile
              icon="sunny-outline"
              label={t('weather.uvIndex', 'UV Index')}
              value={weather.uvIndex != null ? `${weather.uvIndex}` : '--'}
              sub={
                uvInfo.label !== '--'
                  ? `${uvInfo.label}${uvInfo.advice ? ` — ${uvInfo.advice}` : ''}`
                  : undefined
              }
              color={uvInfo.color}
              theme={theme}
              glass={glass}
            />
            <MetricTile
              icon="speedometer-outline"
              label={t('weather.pressure', 'Pressure')}
              value={weather.pressure != null ? `${weather.pressure} hPa` : '--'}
              sub={
                pressureHint.label !== '--'
                  ? `${pressureHint.label} · ${pressureHint.hint}`
                  : undefined
              }
              color={pressureHint.color}
              theme={theme}
              glass={glass}
            />
            <MetricTile
              icon={hasRainToday ? 'rainy-outline' : 'eye-outline'}
              label={
                hasRainToday
                  ? t('weather.rainToday', 'Rain Today')
                  : t('weather.visibility', 'Visibility')
              }
              value={
                hasRainToday
                  ? `${weather.rainTotal} mm`
                  : weather.visibility != null
                  ? `${weather.visibility} km`
                  : '--'
              }
              sub={
                hasRainToday
                  ? weather.rainChance != null
                    ? `${weather.rainChance}% peak`
                    : 'Total expected'
                  : weather.cloudCover != null
                  ? `${t('weather.cloud', 'Clouds')} ${weather.cloudCover}%`
                  : undefined
              }
              color={hasRainToday ? '#38BDF8' : '#94A3B8'}
              theme={theme}
              glass={glass}
            />
          </View>

          {showDetails && weather.sunrise && weather.sunset && (
            <SunProgressBar
              sunrise={weather.sunrise}
              sunset={weather.sunset}
              sunProgress={sunProgress}
              daylightLabel={daylightLabel}
              sunriseLabel={t('weather.sunrise', 'Sunrise')}
              sunsetLabel={t('weather.sunset', 'Sunset')}
              theme={theme}
              glass={glass}
            />
          )}
        </View>
      )}

      {/* TAB: HOURLY (24h) */}
      {showDetails && currentTab === 'hourly' && hourly.length > 0 && (
        <View style={styles.tabBody}>
          <View style={styles.sectionHeaderRow}>
            <Text style={[styles.sectionTitle, { color: theme.textMuted }]}>
              {t('weather.hourly24', 'Next 24 Hours').toUpperCase()}
            </Text>
            <View
              style={[
                styles.inlinePill,
                { backgroundColor: `${umbrellaColor}1A`, borderColor: `${umbrellaColor}40` },
              ]}
            >
              <Ionicons name="umbrella-outline" size={11} color={umbrellaColor} />
              <Text style={[styles.inlinePillText, { color: umbrellaColor }]} numberOfLines={1}>
                {nextRainLabel}
              </Text>
            </View>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.hourlyScroll}
          >
            {hourly.map((h, i) => {
              const isNow = i === 0;
              const rainy = (h.rainChance || 0) >= 30;
              return (
                <View
                  key={`${h.time}-${i}`}
                  style={[
                    styles.hourlyPill,
                    {
                      backgroundColor: isNow ? `${auraColor}24` : glass.tileBg,
                      borderColor: isNow ? `${auraColor}58` : glass.tileBorder,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.hourlyLabel,
                      { color: isNow ? theme.text : theme.textMuted },
                    ]}
                  >
                    {h.label}
                  </Text>
                  <Ionicons
                    name={getForecastIconName(h.icon)}
                    size={17}
                    color={isNow ? auraColor : rainy ? '#38BDF8' : theme.textSecondary}
                  />
                  <Text style={[styles.hourlyTemp, { color: theme.text }]}>{h.temp}°</Text>
                  <Text
                    style={[
                      styles.hourlyRain,
                      { color: rainy ? '#38BDF8' : theme.textMuted },
                    ]}
                  >
                    {h.rainChance > 0 ? `${h.rainChance}%` : '—'}
                  </Text>
                  {h.windSpeed != null && (
                    <View style={styles.hourlyWindRow}>
                      <Ionicons name="leaf-outline" size={8} color={theme.textMuted} />
                      <Text style={[styles.hourlyWind, { color: theme.textMuted }]}>
                        {h.windSpeed}
                      </Text>
                    </View>
                  )}
                </View>
              );
            })}
          </ScrollView>

          {hourlySummary && (
            <View
              style={[
                styles.summaryStrip,
                { backgroundColor: glass.tileBg, borderColor: glass.tileBorder },
              ]}
            >
              <SummaryItem
                label="Peak Temp"
                value={`${hourlySummary.peakTemp.temp}°`}
                sub={hourlySummary.peakTemp.label}
                color="#F97316"
                theme={theme}
              />
              <View style={[styles.summaryDivider, { backgroundColor: glass.tileBorder }]} />
              <SummaryItem
                label="Peak Rain"
                value={`${hourlySummary.peakRain.rainChance || 0}%`}
                sub={hourlySummary.peakRain.rainChance > 0 ? hourlySummary.peakRain.label : 'Dry'}
                color="#38BDF8"
                theme={theme}
              />
              <View style={[styles.summaryDivider, { backgroundColor: glass.tileBorder }]} />
              <SummaryItem
                label="Max Wind"
                value={hourlySummary.maxWind != null ? `${hourlySummary.maxWind} m/s` : '--'}
                sub="24h peak"
                color="#10B981"
                theme={theme}
              />
            </View>
          )}
        </View>
      )}

      {/* TAB: AIR & SUN */}
      {showDetails && currentTab === 'air' && (
        <View style={styles.tabBody}>
          {/* Air Quality Header Banner */}
          <View
            style={[
              styles.aqiBanner,
              {
                backgroundColor: `${aqiInfo.color}16`,
                borderColor: `${aqiInfo.color}42`,
              },
            ]}
          >
            <View style={{ flex: 1 }}>
              <View style={styles.aqiTitleRow}>
                <Text style={[styles.aqiBig, { color: aqiInfo.color }]}>
                  {weather.aqi != null ? weather.aqi : '--'}
                </Text>
                <View>
                  <Text style={[styles.aqiLabel, { color: theme.text }]}>
                    US AQI · {aqiInfo.label}
                  </Text>
                  <Text style={[styles.aqiAdvice, { color: theme.textSecondary }]} numberOfLines={1}>
                    {aqiInfo.advice || 'Air quality data currently unavailable'}
                  </Text>
                </View>
              </View>
            </View>
            {weather.europeanAqi != null && (
              <View
                style={[
                  styles.euBadge,
                  {
                    backgroundColor: `${euAqiInfo.color}20`,
                    borderColor: `${euAqiInfo.color}50`,
                  },
                ]}
              >
                <Text style={[styles.euBadgeLabel, { color: theme.textMuted }]}>EU AQI</Text>
                <Text style={[styles.euBadgeValue, { color: euAqiInfo.color }]}>
                  {weather.europeanAqi} · {euAqiInfo.label}
                </Text>
              </View>
            )}
          </View>

          {/* Pollutants Grid */}
          <View style={styles.metricsGrid}>
            <MetricTile
              icon="analytics-outline"
              label="PM2.5"
              value={weather.pm25 != null ? `${weather.pm25}` : '--'}
              sub="µg/m³ · Fine"
              color={aqiInfo.color}
              theme={theme}
              glass={glass}
            />
            <MetricTile
              icon="layers-outline"
              label="PM10"
              value={weather.pm10 != null ? `${weather.pm10}` : '--'}
              sub="µg/m³ · Coarse"
              color="#94A3B8"
              theme={theme}
              glass={glass}
            />
            <MetricTile
              icon="sunny-outline"
              label="Ozone (O₃)"
              value={weather.ozone != null ? `${weather.ozone}` : '--'}
              sub="µg/m³ · Ground"
              color="#F59E0B"
              theme={theme}
              glass={glass}
            />
            <MetricTile
              icon="cloud-outline"
              label="NO₂"
              value={weather.no2 != null ? `${weather.no2}` : '--'}
              sub="µg/m³ · Traffic"
              color="#F97316"
              theme={theme}
              glass={glass}
            />
            <MetricTile
              icon="flame-outline"
              label="CO"
              value={weather.co != null ? `${weather.co}` : '--'}
              sub="µg/m³ · Gas"
              color="#EF4444"
              theme={theme}
              glass={glass}
            />
            <MetricTile
              icon="cloudy-outline"
              label={t('weather.cloud', 'Clouds')}
              value={weather.cloudCover != null ? `${weather.cloudCover}%` : '--'}
              sub={weather.visibility != null ? `Vis ${weather.visibility} km` : 'Sky opacity'}
              color="#60A5FA"
              theme={theme}
              glass={glass}
            />
          </View>

          {/* Sun Progress & Golden Hour */}
          {weather.sunrise && weather.sunset && (
            <View
              style={[
                styles.astroCard,
                { backgroundColor: glass.tileBg, borderColor: glass.tileBorder },
              ]}
            >
              <SunProgressBar
                sunrise={weather.sunrise}
                sunset={weather.sunset}
                sunProgress={sunProgress}
                daylightLabel={daylightLabel}
                sunriseLabel={t('weather.sunrise', 'Sunrise')}
                sunsetLabel={t('weather.sunset', 'Sunset')}
                theme={theme}
                glass={glass}
                noBorder
              />
              {goldenHour && (
                <View style={{ gap: 6 }}>
                  <Text style={[styles.sectionTitle, { color: theme.textMuted }]}>
                    {t('weather.goldenHour', 'Golden Hour').toUpperCase()}
                  </Text>
                  <View style={styles.goldenRow}>
                  <View
                    style={[
                      styles.goldenChip,
                      {
                        backgroundColor: 'rgba(245,158,11,0.12)',
                        borderColor: 'rgba(245,158,11,0.34)',
                      },
                    ]}
                  >
                    <Ionicons name="sunny-outline" size={12} color="#F59E0B" />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.goldenLabel, { color: theme.textMuted }]}>
                        Morning Golden
                      </Text>
                      <Text style={[styles.goldenTime, { color: theme.text }]} numberOfLines={1}>
                        {formatClockTime(goldenHour.morningStart)} – {formatClockTime(goldenHour.morningEnd)}
                      </Text>
                    </View>
                  </View>
                  <View
                    style={[
                      styles.goldenChip,
                      {
                        backgroundColor: 'rgba(249,115,22,0.12)',
                        borderColor: 'rgba(249,115,22,0.34)',
                      },
                    ]}
                  >
                    <Ionicons name="partly-sunny-outline" size={12} color="#F97316" />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.goldenLabel, { color: theme.textMuted }]}>
                        Evening Golden
                      </Text>
                      <Text style={[styles.goldenTime, { color: theme.text }]} numberOfLines={1}>
                        {formatClockTime(goldenHour.eveningStart)} – {formatClockTime(goldenHour.eveningEnd)}
                      </Text>
                    </View>
                  </View>
                </View>
                </View>
              )}
            </View>
          )}

          {/* Moon Phase Card */}
          <View
            style={[
              styles.moonCard,
              { backgroundColor: glass.tileBg, borderColor: glass.tileBorder },
            ]}
          >
            <Text style={styles.moonEmoji}>{moonPhase.emoji}</Text>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[styles.goldenLabel, { color: theme.textMuted }]}>
                {t('weather.moonPhase', 'Moon Phase').toUpperCase()}
              </Text>
              <View style={styles.moonTitleRow}>
                <Text style={[styles.moonName, { color: theme.text }]}>{moonPhase.name}</Text>
                <Text style={[styles.moonLit, { color: '#818CF8' }]}>
                  {moonPhase.illumination}% lit
                </Text>
              </View>
              <View style={[styles.moonTrack, { backgroundColor: glass.trackBg }]}>
                <LinearGradient
                  colors={['#818CF8', '#C4B5FD']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={[styles.moonFill, { width: `${Math.max(4, moonPhase.illumination)}%` }]}
                />
              </View>
            </View>
          </View>
        </View>
      )}

      {/* TAB: 7-DAY */}
      {showDetails && currentTab === 'daily' && forecast.length > 0 && (
        <View style={styles.tabBody}>
          <View style={styles.sectionHeaderRow}>
            <Text style={[styles.sectionTitle, { color: theme.textMuted }]}>
              {t('weather.forecast7', '7-Day Forecast').toUpperCase()}
            </Text>
            {(hasRainToday || weather.maxWind != null) && (
              <Text style={[styles.dailyMeta, { color: theme.textMuted }]}>
                {[
                  hasRainToday ? `${weather.rainTotal} mm today` : null,
                  weather.maxWind != null ? `Max ${weather.maxWind} m/s` : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </Text>
            )}
          </View>

          <View style={styles.dailyList}>
            {forecast.map((day, idx) => {
              const dayName =
                idx === 0
                  ? 'Today'
                  : WEEKDAY[new Date(day.date).getDay()] || day.date.slice(0, 3);
              const span = forecastBounds.max - forecastBounds.min;
              const leftPct = Math.max(0, ((day.minTemp - forecastBounds.min) / span) * 100);
              const widthPct = Math.max(10, ((day.maxTemp - day.minTemp) / span) * 100);

              return (
                <View key={day.date} style={styles.dailyRow}>
                  <Text
                    style={[
                      styles.dailyName,
                      { color: idx === 0 ? theme.text : theme.textSecondary },
                    ]}
                  >
                    {dayName}
                  </Text>
                  <View style={styles.dailyIconWrap}>
                    <Ionicons
                      name={getForecastIconName(day.icon)}
                      size={16}
                      color={day.rainChance >= 40 ? '#38BDF8' : theme.textSecondary}
                    />
                    {day.rainChance >= 20 && (
                      <Text style={styles.dailyRain}>{day.rainChance}%</Text>
                    )}
                  </View>
                  <Text style={[styles.dailyLow, { color: theme.textMuted }]}>
                    {day.minTemp}°
                  </Text>
                  <View style={[styles.rangeTrack, { backgroundColor: glass.trackBg }]}>
                    <LinearGradient
                      colors={['#38BDF8', '#F59E0B', '#F97316']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={[
                        styles.rangeFill,
                        { left: `${leftPct}%`, width: `${Math.min(100 - leftPct, widthPct)}%` },
                      ]}
                    />
                  </View>
                  <Text style={[styles.dailyHigh, { color: theme.text }]}>
                    {day.maxTemp}°
                  </Text>
                  {day.uvMax != null && (
                    <Text
                      style={[
                        styles.dailyUv,
                        { color: getUvInfo(day.uvMax).color },
                      ]}
                    >
                      {day.uvMax}
                    </Text>
                  )}
                </View>
              );
            })}
          </View>

          {forecast.some((d) => d.uvMax != null) && (
            <Text style={[styles.uvLegend, { color: theme.textMuted }]}>
              Right column shows peak daily UV index.
            </Text>
          )}
        </View>
      )}
    </Container>
  );
}

function DecisionChip({ icon, emoji, title, value, sub, color, theme, glass }) {
  return (
    <View
      style={[
        styles.decisionChip,
        {
          backgroundColor: glass.tileBg,
          borderColor: glass.tileBorder,
        },
      ]}
    >
      <View style={styles.decisionHeader}>
        {emoji ? (
          <Text style={styles.decisionEmoji}>{emoji}</Text>
        ) : (
          <View style={[styles.decisionIconWrap, { backgroundColor: `${color}1F` }]}>
            <Ionicons name={icon} size={11} color={color} />
          </View>
        )}
        <Text style={[styles.decisionTitle, { color: theme.textMuted }]} numberOfLines={1}>
          {title.toUpperCase()}
        </Text>
      </View>
      <Text style={[styles.decisionValue, { color: theme.text }]} numberOfLines={1}>
        {value}
      </Text>
      {!!sub && (
        <Text style={[styles.decisionSub, { color: theme.textSecondary }]} numberOfLines={1}>
          {sub}
        </Text>
      )}
    </View>
  );
}

function MetricTile({ icon, label, value, sub, color, theme, glass }) {
  return (
    <View
      style={[
        styles.metricTile,
        {
          backgroundColor: glass.tileBg,
          borderColor: glass.tileBorder,
        },
      ]}
    >
      <View style={styles.metricTop}>
        <Ionicons name={icon} size={13} color={color} />
        <Text style={[styles.metricLabel, { color: theme.textMuted }]} numberOfLines={1}>
          {label}
        </Text>
      </View>
      <Text style={[styles.metricValue, { color: theme.text }]} numberOfLines={1}>
        {value}
      </Text>
      {!!sub && (
        <Text style={[styles.metricSub, { color: theme.textMuted }]} numberOfLines={1}>
          {sub}
        </Text>
      )}
    </View>
  );
}

function SummaryItem({ label, value, sub, color, theme }) {
  return (
    <View style={styles.summaryItem}>
      <Text style={[styles.summaryLabel, { color: theme.textMuted }]}>{label}</Text>
      <Text style={[styles.summaryValue, { color }]}>{value}</Text>
      <Text style={[styles.summarySub, { color: theme.textSecondary }]} numberOfLines={1}>
        {sub}
      </Text>
    </View>
  );
}

function SunProgressBar({
  sunrise,
  sunset,
  sunProgress,
  daylightLabel,
  sunriseLabel = 'Sunrise',
  sunsetLabel = 'Sunset',
  theme,
  glass,
  noBorder = false,
}) {
  return (
    <View style={[styles.sunWrap, noBorder && { borderTopWidth: 0, paddingTop: 0 }]}>
      <View style={styles.sunHeader}>
        <View style={styles.sunEnd}>
          <Ionicons name="sunny-outline" size={13} color="#F59E0B" />
          <View>
            <Text style={[styles.sunLabel, { color: theme.textMuted }]}>{sunriseLabel}</Text>
            <Text style={[styles.sunTime, { color: theme.textSecondary }]}>
              {formatClockTime(sunrise)}
            </Text>
          </View>
        </View>
        {daylightLabel && (
          <Text style={[styles.daylightText, { color: theme.textMuted }]}>{daylightLabel}</Text>
        )}
        <View style={styles.sunEnd}>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={[styles.sunLabel, { color: theme.textMuted }]}>{sunsetLabel}</Text>
            <Text style={[styles.sunTime, { color: theme.textSecondary }]}>
              {formatClockTime(sunset)}
            </Text>
          </View>
          <Ionicons name="moon-outline" size={13} color="#818CF8" />
        </View>
      </View>
      <View style={[styles.sunTrack, { backgroundColor: glass.trackBg }]}>
        {sunProgress != null && (
          <>
            <LinearGradient
              colors={['#F59E0B', '#F97316', '#818CF8']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={[styles.sunFill, { width: `${Math.round(sunProgress * 100)}%` }]}
            />
            <View
              style={[
                styles.sunKnob,
                {
                  left: `${Math.round(sunProgress * 100)}%`,
                  backgroundColor: '#FDE68A',
                  shadowColor: '#F59E0B',
                },
              ]}
            />
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  compactPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  compactTemp: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
  fullCard: {
    borderRadius: 24,
    borderWidth: 1,
    paddingHorizontal: 15,
    paddingVertical: 15,
    gap: 12,
    overflow: 'hidden',
    position: 'relative',
  },
  innerBevel: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 23,
    borderWidth: StyleSheet.hairlineWidth,
  },
  specularTop: {
    position: 'absolute',
    top: 0,
    left: 20,
    right: 20,
    height: 1.2,
  },
  specularBottom: {
    position: 'absolute',
    bottom: 0,
    left: 26,
    right: 26,
    height: StyleSheet.hairlineWidth,
  },
  centeredCard: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 28,
    gap: 8,
  },
  loadingText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
  },
  weatherHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  cityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  cityName: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 16.5,
    flexShrink: 1,
  },
  conditionInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 5,
    flexWrap: 'wrap',
  },
  conditionIconWrap: {
    width: 22,
    height: 22,
    borderRadius: 7,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  conditionText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12.5,
  },
  weatherTime: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
  },
  pillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  miniBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  miniBadgeText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
  },
  tempRight: {
    alignItems: 'flex-end',
    gap: 4,
  },
  mainTemp: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 48,
    lineHeight: 50,
    letterSpacing: -2,
    fontVariant: ['tabular-nums'],
  },
  tempActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  feelsMini: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  refreshBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  decisionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  decisionChip: {
    width: '48.6%',
    flexGrow: 1,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 2,
  },
  decisionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  decisionIconWrap: {
    width: 18,
    height: 18,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  decisionEmoji: {
    fontSize: 13,
    lineHeight: 16,
  },
  decisionTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 0.7,
  },
  decisionValue: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 12,
    marginTop: 1,
  },
  decisionSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 10,
  },
  tabRail: {
    flexDirection: 'row',
    borderRadius: 14,
    borderWidth: 1,
    padding: 3,
    gap: 3,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 6.5,
    paddingHorizontal: 4,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  tabRim: {
    position: 'absolute',
    top: 0,
    left: 10,
    right: 10,
    height: 1,
  },
  tabLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
  },
  tabLabelActive: {
    fontFamily: 'Ubuntu_700Bold',
  },
  tabBody: {
    gap: 11,
  },
  tipBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 11,
    paddingVertical: 9,
    borderRadius: 13,
    borderWidth: 1,
  },
  tipText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11.5,
    lineHeight: 16,
    flex: 1,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sectionTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10,
    letterSpacing: 1.0,
  },
  inlinePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
    flexShrink: 1,
  },
  inlinePillText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 10,
    flexShrink: 1,
  },
  hourlyScroll: {
    gap: 7,
    paddingRight: 4,
  },
  hourlyPill: {
    width: 54,
    paddingVertical: 9,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    gap: 4,
  },
  hourlyLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 10.5,
  },
  hourlyTemp: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  hourlyRain: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 9.5,
    fontVariant: ['tabular-nums'],
  },
  hourlyWindRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    marginTop: 1,
  },
  hourlyWind: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 9,
    fontVariant: ['tabular-nums'],
  },
  summaryStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 9,
    paddingHorizontal: 8,
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
    gap: 1,
  },
  summaryDivider: {
    width: StyleSheet.hairlineWidth,
    height: 28,
  },
  summaryLabel: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 9.5,
  },
  summaryValue: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
  summarySub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 9.5,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  metricTile: {
    width: '31.5%',
    flexGrow: 1,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 8.5,
    gap: 2.5,
  },
  metricTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metricLabel: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 9.5,
    flexShrink: 1,
  },
  metricValue: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
  metricSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 9.5,
    fontVariant: ['tabular-nums'],
  },
  aqiBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    borderRadius: 15,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  aqiTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  aqiBig: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 28,
    lineHeight: 30,
    fontVariant: ['tabular-nums'],
  },
  aqiLabel: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 12.5,
  },
  aqiAdvice: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 10.5,
    marginTop: 1,
  },
  euBadge: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 5,
    alignItems: 'flex-end',
  },
  euBadgeLabel: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 8.5,
    letterSpacing: 0.6,
  },
  euBadgeValue: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
  },
  astroCard: {
    borderRadius: 15,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 11,
    gap: 10,
  },
  goldenRow: {
    flexDirection: 'row',
    gap: 8,
  },
  goldenChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 11,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 6.5,
  },
  goldenLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 9,
  },
  goldenTime: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
  },
  moonCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    borderRadius: 15,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  moonEmoji: {
    fontSize: 26,
    lineHeight: 30,
  },
  moonTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  moonName: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 12.5,
  },
  moonLit: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  moonTrack: {
    height: 5,
    borderRadius: 999,
    overflow: 'hidden',
  },
  moonFill: {
    height: 5,
    borderRadius: 999,
  },
  sunWrap: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(148,163,184,0.18)',
    paddingTop: 10,
    gap: 7,
  },
  sunHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sunEnd: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  sunTime: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  sunLabel: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 9,
  },
  daylightText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 10.5,
  },
  sunTrack: {
    height: 5,
    borderRadius: 999,
    position: 'relative',
    justifyContent: 'center',
  },
  sunFill: {
    height: 5,
    borderRadius: 999,
  },
  sunKnob: {
    position: 'absolute',
    width: 11,
    height: 11,
    borderRadius: 6,
    marginLeft: -5.5,
    shadowOpacity: 0.9,
    shadowRadius: 6,
    elevation: 4,
  },
  dailyList: {
    gap: 9,
  },
  dailyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  dailyMeta: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 10,
    fontVariant: ['tabular-nums'],
  },
  dailyName: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12.5,
    width: 42,
  },
  dailyIconWrap: {
    width: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  dailyRain: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 9.5,
    color: '#38BDF8',
    fontVariant: ['tabular-nums'],
  },
  dailyLow: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
    width: 26,
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
  },
  rangeTrack: {
    flex: 1,
    height: 5,
    borderRadius: 999,
    overflow: 'hidden',
    position: 'relative',
  },
  rangeFill: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    borderRadius: 999,
  },
  dailyHigh: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 12.5,
    width: 26,
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
  },
  dailyUv: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10,
    width: 18,
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
  },
  uvLegend: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 9.5,
    textAlign: 'right',
  },
  errorText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12.5,
    textAlign: 'center',
    paddingHorizontal: 12,
  },
  retryText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
  },
});
