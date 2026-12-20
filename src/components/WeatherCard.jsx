import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  getCurrentWeather,
  getWeatherByCity,
  getWeatherConditionInfo,
} from '../services/weather';

const formatClockTime = (value) => {
  if (!value) return '--:--';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '--:--';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

export default function WeatherCard({
  location,
  theme,
  onPress,
  showDetails = true,
  compact = false,
}) {
  const lat = location?.lat;
  const lon = location?.lon;
  const city = location?.city;
  const hasCoords = typeof lat === 'number' && typeof lon === 'number';
  const hasLocation = hasCoords || Boolean(city);

  const [weather, setWeather] = useState(null);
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
      const data = hasCoords
        ? await getCurrentWeather(lat, lon)
        : await getWeatherByCity(city);

      if (reqId === requestIdRef.current) {
        setWeather(data);
      }
    } catch (e) {
      if (reqId === requestIdRef.current) {
        setError(e?.message || 'Weather unavailable');
      }
    } finally {
      if (reqId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [hasLocation, hasCoords, lat, lon, city]);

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
          { borderColor: theme.cardBorder, opacity: pressed ? 0.6 : 1 },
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
        <ActivityIndicator size="small" color={theme.textMuted} />
      </View>
    );
  }

  // Full Weather Card: Error / Retry
  if (error || !weather) {
    return (
      <Pressable
        onPress={fetchWeather}
        accessibilityRole="button"
        accessibilityLabel="Weather unavailable. Tap to retry"
        style={({ pressed }) => [
          styles.fullCard,
          styles.centeredCard,
          {
            backgroundColor: theme.card,
            borderColor: theme.cardBorder,
            opacity: pressed ? 0.7 : 1,
          },
        ]}
      >
        <Ionicons
          name="cloud-offline-outline"
          size={24}
          color={theme.textMuted}
          style={{ opacity: 0.55 }}
        />
        <Text style={[styles.errorText, { color: theme.textMuted }]}>
          Weather unavailable · Tap to retry
        </Text>
      </Pressable>
    );
  }

  const locationTitle = [weather.city, weather.country].filter(Boolean).join(', ');
  const description = weather.description
    ? weather.description.charAt(0).toUpperCase() + weather.description.slice(1)
    : 'Clear';
  const Container = onPress ? Pressable : View;

  return (
    <Container
      onPress={onPress}
      style={
        onPress
          ? ({ pressed }) => [
              styles.fullCard,
              {
                backgroundColor: theme.card,
                borderColor: theme.cardBorder,
                opacity: pressed ? 0.8 : 1,
              },
            ]
          : [
              styles.fullCard,
              { backgroundColor: theme.card, borderColor: theme.cardBorder },
            ]
      }
    >
      {/* Top Header: City + Condition + Big Temp */}
      <View style={styles.weatherHeader}>
        <View style={{ flex: 1, paddingRight: 12 }}>
          <Text style={[styles.cityName, { color: theme.text }]} numberOfLines={1}>
            {locationTitle || 'Local Weather'}
          </Text>
          <View style={styles.conditionInline}>
            <Ionicons
              name={conditionInfo?.icon || 'sunny-outline'}
              size={13}
              color={conditionInfo?.color || theme.accent}
            />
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

        <Text style={[styles.mainTemp, { color: theme.text }]}>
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

function WeatherDetail({ label, value, icon, color, theme }) {
  return (
    <View style={styles.detailCol}>
      <Ionicons name={icon} size={13} color={color} style={{ opacity: 0.75 }} />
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
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 16,
    paddingVertical: 15,
    gap: 14,
  },
  centeredCard: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 26,
    gap: 8,
  },
  weatherHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cityName: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 16,
  },
  conditionInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 4,
  },
  conditionText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    flexShrink: 1,
  },
  weatherTime: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    opacity: 0.7,
    fontVariant: ['tabular-nums'],
  },
  mainTemp: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 40,
    letterSpacing: -1.5,
    fontVariant: ['tabular-nums'],
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  detailCol: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
  },
  detailValue: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  detailLabel: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 10,
    opacity: 0.75,
  },
  extraDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 8,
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
  },
});