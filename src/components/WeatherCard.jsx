import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, Pressable, StyleSheet, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getCurrentWeather, getWeatherByCity, getWeatherConditionInfo } from '../services/weather';

export default function WeatherCard({ 
  location, 
  theme, 
  onPress,
  showDetails = true,
  compact = false 
}) {
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchWeather = useCallback(async () => {
    if (!location) return;
    
    setLoading(true);
    setError(null);
    
    try {
      let data;
      if (location.lat && location.lon) {
        data = await getCurrentWeather(location.lat, location.lon);
      } else if (location.city) {
        data = await getWeatherByCity(location.city);
      } else {
        throw new Error('Invalid location');
      }
      
      setWeather(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [location]);

  useEffect(() => {
    fetchWeather();
  }, [fetchWeather]);

  const conditionInfo = weather ? getWeatherConditionInfo(weather.condition) : null;

  if (compact) {
    if (loading) {
      return (
        <View style={styles.compactWrap}>
          <ActivityIndicator size="small" color={theme.textMuted} />
        </View>
      );
    }

    if (error || !weather) {
      return (
        <View style={styles.compactWrap}>
          <Ionicons name="cloud-offline-outline" size={14} color={theme.textMuted} style={{ opacity: 0.5 }} />
          <Text style={[styles.compactTemp, { color: theme.textMuted, opacity: 0.5 }]}>--°</Text>
        </View>
      );
    }

    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [styles.compactWrap, { opacity: pressed && onPress ? 0.55 : 1 }]}
      >
        <Ionicons
          name={conditionInfo?.icon || 'sunny-outline'}
          size={15}
          color={conditionInfo?.color || theme.textSecondary}
        />
        <Text style={[styles.compactTemp, { color: theme.textSecondary }]}>
          {weather.temperature}°
        </Text>
      </Pressable>
    );
  }

  // Full weather card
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

  if (error || !weather) {
    return (
      <View
        style={[
          styles.fullCard,
          styles.centeredCard,
          { backgroundColor: theme.card, borderColor: theme.cardBorder },
        ]}
      >
        <Ionicons name="cloud-offline-outline" size={24} color={theme.textMuted} style={{ opacity: 0.5 }} />
        <Text style={[styles.errorText, { color: theme.textMuted }]}>Weather unavailable</Text>
      </View>
    );
  }

  const isDay = Date.now() < weather.sunset && Date.now() > weather.sunrise;
  const bgGradient = conditionInfo?.bg || 'linear-gradient(135deg, #3B82F6, #60A5FA)';

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.fullCard,
        {
          backgroundColor: theme.card,
          borderColor: theme.cardBorder,
          opacity: pressed && onPress ? 0.78 : 1,
        },
      ]}
    >
      {/* Top Header: City + Condition + Big Temp */}
      <View style={styles.weatherHeader}>
        <View style={{ flex: 1, paddingRight: 12 }}>
          <Text style={[styles.cityName, { color: theme.text }]} numberOfLines={1}>
            {weather.city}, {weather.country}
          </Text>
          <View style={styles.conditionInline}>
            <Ionicons
              name={conditionInfo?.icon || 'sunny-outline'}
              size={13}
              color={conditionInfo?.color || theme.accent}
            />
            <Text style={[styles.conditionText, { color: theme.textSecondary }]} numberOfLines={1}>
              {weather.description.charAt(0).toUpperCase() + weather.description.slice(1)}
            </Text>
            <Text style={[styles.weatherTime, { color: theme.textMuted }]}>
              • {new Date(weather.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </Text>
          </View>
        </View>

        <Text style={[styles.mainTemp, { color: theme.text }]}>
          {weather.temperature}°
        </Text>
      </View>

      {/* Primary Metrics Row */}
      <View style={[styles.detailRow, { borderTopColor: theme.cardBorder }]}>
        <WeatherDetail
          label="Feels"
          value={`${weather.feelsLike}°`}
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
        {weather.visibility && (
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
              {new Date(weather.sunrise).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </Text>
          </View>
          <View style={styles.detailItem}>
            <Text style={[styles.detailLabel, { color: theme.textMuted }]}>Sunset</Text>
            <Text style={[styles.detailValue, { color: theme.textSecondary }]}>
              {new Date(weather.sunset).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </Text>
          </View>
          <View style={styles.detailItem}>
            <Text style={[styles.detailLabel, { color: theme.textMuted }]}>Pressure</Text>
            <Text style={[styles.detailValue, { color: theme.textSecondary }]}>
              {weather.pressure} hPa
            </Text>
          </View>
        </View>
      )}
    </Pressable>
  );
}

function WeatherDetail({ label, value, icon, color, theme }) {
  return (
    <View style={styles.detailCol}>
      <Ionicons name={icon} size={13} color={color} style={{ opacity: 0.7 }} />
      <Text style={[styles.detailValue, { color: theme.text }]}>{value}</Text>
      <Text style={[styles.detailLabel, { color: theme.textMuted }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  compactWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 5,
    paddingLeft: 8,
    minWidth: 52,
  },
  compactTemp: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
    fontVariant: ['tabular-nums'],
  },
  fullCard: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 18,
    paddingVertical: 16,
    gap: 14,
  },
  centeredCard: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 28,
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
    textTransform: 'capitalize',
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
    fontSize: 13,
    textAlign: 'center',
  },
});