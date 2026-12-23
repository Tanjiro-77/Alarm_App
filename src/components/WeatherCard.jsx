import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Location from 'expo-location';
import {
  getLiveWeatherByCity,
  getLiveWeatherByCoords,
  getWeatherConditionInfo,
} from '../services/weather';

import { useCompactMetrics } from '../hooks/useResponsive';

const formatClockTime = (value) => {
  if (!value) return '--:--';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '--:--';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

const WEEKDAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function WeatherCard({
  location,
  theme,
  onPress,
  showDetails = true,
  compact = false,
}) {
  const ui = useCompactMetrics();
  const lat = location?.lat;
  const lon = location?.lon;
  const city = location?.city;
  const autoLocation = Boolean(location?.autoLocation);
  const hasCoords = typeof lat === 'number' && typeof lon === 'number';
  const hasLocation = hasCoords || Boolean(city) || autoLocation;

  const [weather, setWeather] = useState(null);
  const [forecast, setForecast] = useState([]);
  const [loading, setLoading] = useState(hasLocation);
  const [error, setError] = useState(null);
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
    } catch (e) {
      if (reqId === requestIdRef.current) {
        setError(e?.message || 'Weather unavailable');
        setForecast([]);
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

  // Compact Pill Mode (used in WorldTabScreen)
  if (compact) {
    if (loading) {
      return (
        <View style={[styles.compactPill, { borderColor: theme.cardBorder }]}>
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
            { borderColor: theme.cardBorder, opacity: pressed ? 0.5 : 0.65 },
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
        <View style={[styles.compactPill, { borderColor: theme.cardBorder }]}>
          {compactContent}
        </View>
      );
    }

    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          styles.compactPill,
          { borderColor: theme.cardBorder, opacity: pressed ? 0.5 : 1 },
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
      </View>
    );
  }

  // Full Weather Card: Error / Retry (no API key required)
  if (error || !weather) {
    return (
      <Pressable
        onPress={fetchWeather}
        accessibilityRole="button"
        accessibilityLabel="Weather unavailable. Tap to retry"
        style={[
          styles.fullCard,
          styles.centeredCard,
          { backgroundColor: theme.card, borderColor: theme.cardBorder },
        ]}
      >
        <Ionicons name="cloud-offline-outline" size={24} color={theme.textMuted} />
        <Text style={[styles.errorText, { color: theme.textMuted }]}>
          {error || 'Weather unavailable'}
        </Text>
        <Text style={[styles.retryText, { color: theme.accent }]}>Tap to retry</Text>
      </Pressable>
    );
  }

  const locationTitle = [weather.city, weather.country].filter(Boolean).join(', ');
  const description = weather.description
    ? weather.description.charAt(0).toUpperCase() + weather.description.slice(1)
    : 'Clear';
  const auraColor = conditionInfo?.color || theme.accent;
  const Container = onPress ? Pressable : View;

  return (
    <Container
      onPress={onPress}
      style={
        onPress
          ? ({ pressed }) => [
              styles.fullCard,
              { backgroundColor: theme.card, borderColor: `${auraColor}3D` },
              pressed && { opacity: 0.85 },
            ]
          : [
              styles.fullCard,
              { backgroundColor: theme.card, borderColor: `${auraColor}3D` },
            ]
      }
    >
      {/* Living Atmospheric Sky Gradient */}
      <LinearGradient
        pointerEvents="none"
        colors={[`${auraColor}28`, `${auraColor}08`, 'transparent']}
        start={{ x: 1, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View
        pointerEvents="none"
        style={[styles.topRim, { backgroundColor: `${theme.text}22` }]}
      />

      {/* Top Header: City + Condition + Big Temp */}
      <View style={styles.weatherHeader}>
        <View style={{ flex: 1, paddingRight: 12 }}>
          <Text style={[styles.cityName, { color: theme.text }]} numberOfLines={1}>
            {locationTitle || 'Local Weather'}
          </Text>
          <View style={styles.conditionInline}>
            <View
              style={[
                styles.conditionIconWrap,
                { backgroundColor: `${auraColor}26`, borderColor: `${auraColor}44` },
              ]}
            >
              <Ionicons
                name={conditionInfo?.icon || 'sunny-outline'}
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
        </View>

        <Text style={[styles.mainTemp, { color: theme.text, fontSize: ui.weatherTemp }]}>
          {Math.round(weather.temperature)}°
        </Text>
      </View>

      {/* Primary Metrics Row */}
      <View style={[styles.detailRow, { borderTopColor: theme.cardBorder }]}>
        <WeatherDetail
          label="Feels"
          value={`${Math.round(weather.feelsLike)}°`}
          icon="thermometer-outline"
          color={theme.textMuted}
          theme={theme}
        />
        <WeatherDetail
          label="Humidity"
          value={`${weather.humidity}%`}
          icon="water-outline"
          color={theme.textMuted}
          theme={theme}
        />
        <WeatherDetail
          label="Wind"
          value={`${weather.windSpeed} m/s`}
          icon="leaf-outline"
          color={theme.textMuted}
          theme={theme}
        />
        {weather.visibility != null && (
          <WeatherDetail
            label="Visibility"
            value={`${weather.visibility} km`}
            icon="eye-outline"
            color={theme.textMuted}
            theme={theme}
          />
        )}
      </View>

      {/* 5-Day Forecast */}
      {showDetails && forecast.length > 0 && (
        <View style={[styles.forecastRow, { borderTopColor: theme.cardBorder }]}>
          {forecast.slice(0, 5).map((day, idx) => {
            const dayName =
              idx === 0
                ? 'Today'
                : WEEKDAY[new Date(day.date).getDay()] || day.date.slice(0, 3);
            return (
              <View key={day.date} style={styles.forecastDay}>
                <Text style={[styles.forecastDayName, { color: theme.textMuted }]}>{dayName}</Text>
                <Ionicons
                  name={getForecastIconName(day.icon)}
                  size={18}
                  color={theme.textSecondary}
                />
                <Text style={[styles.forecastTemp, { color: theme.text }]}>
                  {day.maxTemp}°
                </Text>
                <Text style={[styles.forecastTempLow, { color: theme.textMuted }]}>
                  {day.minTemp}°
                </Text>
              </View>
            );
          })}
        </View>
      )}

      {/* Optional Extra Details */}
      {showDetails && (
        <View style={[styles.extraDetails, { borderTopColor: theme.cardBorder }]}>
          <View style={styles.detailItem}>
            <Text style={[styles.detailLabel, { color: theme.textMuted }]}>Sunrise</Text>
            <Text style={[styles.detailValue, { color: theme.textSecondary }]}>
              {formatClockTime(weather.sunrise)}
            </Text>
          </View>
          <View style={styles.detailItem}>
            <Text style={[styles.detailLabel, { color: theme.textMuted }]}>Sunset</Text>
            <Text style={[styles.detailValue, { color: theme.textSecondary }]}>
              {formatClockTime(weather.sunset)}
            </Text>
          </View>
          <View style={styles.detailItem}>
            <Text style={[styles.detailLabel, { color: theme.textMuted }]}>Pressure</Text>
            <Text style={[styles.detailValue, { color: theme.textSecondary }]}>
              {weather.pressure != null ? `${weather.pressure} hPa` : '--'}
            </Text>
          </View>
        </View>
      )}
    </Container>
  );
}

// Map weather.js icon names to Ionicons names.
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

function WeatherDetail({ label, value, icon, color, theme }) {
  return (
    <View style={styles.detailCol}>
      <Ionicons name={icon} size={13} color={color} style={{ opacity: 0.8 }} />
      <Text style={[styles.detailValue, { color: theme.text }]}>{value}</Text>
      <Text style={[styles.detailLabel, { color: theme.textMuted }]}>{label}</Text>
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
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 15,
    paddingVertical: 14,
    gap: 11,
    overflow: 'hidden',
    position: 'relative',
  },
  topRim: {
    position: 'absolute',
    top: 0,
    left: 22,
    right: 22,
    height: 1,
  },
  conditionIconWrap: {
    width: 22,
    height: 22,
    borderRadius: 7,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centeredCard: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 26,
    gap: 8,
  },
  weatherHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  cityName: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 16,
  },
  conditionInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 3,
    flexWrap: 'wrap',
  },
  conditionText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12.5,
  },
  weatherTime: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
  },
  mainTemp: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 40,
    letterSpacing: -1.4,
    fontVariant: ['tabular-nums'],
  },
  detailRow: {
    flexDirection: 'row',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 14,
  },
  detailCol: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
  },
  detailValue: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
  },
  detailLabel: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 10,
  },
  forecastRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 14,
    gap: 6,
  },
  forecastDay: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  forecastDayName: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 10,
  },
  forecastTemp: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
  },
  forecastTempLow: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
  },
  extraDetails: {
    flexDirection: 'row',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 12,
  },
  detailItem: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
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
