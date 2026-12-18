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
        <View style={[
          styles.compactCard,
          { backgroundColor: theme.card, borderColor: theme.cardBorder },
        ]}>
          <ActivityIndicator size="small" color={theme.accent} />
        </View>
      );
    }

    if (error || !weather) {
      return (
        <View style={[
          styles.compactCard,
          { backgroundColor: theme.card, borderColor: theme.cardBorder },
        ]}>
          <Ionicons name="cloud-off-outline" size={20} color={theme.textMuted} />
          <Text style={[styles.compactTemp, { color: theme.textMuted }]}>--°</Text>
        </View>
      );
    }

    return (
      <Pressable
        onPress={onPress}
        style={[
          styles.compactCard,
          { backgroundColor: theme.card, borderColor: theme.cardBorder },
        ]}
      >
        <View style={[
          styles.weatherIconWrapper,
          { backgroundColor: conditionInfo?.color + '20' || theme.accent + '20' },
        ]}>
          <Ionicons name={conditionInfo?.icon || 'sunny'} size={24} color={conditionInfo?.color || theme.accent} />
        </View>
        <View style={styles.compactInfo}>
          <Text style={[styles.compactTemp, { color: theme.text }]}>{weather.temperature}°</Text>
          <Text style={[styles.compactCondition, { color: theme.textSecondary }]}>{weather.condition}</Text>
        </View>
        {weather.city && (
          <Text style={[styles.compactCity, { color: theme.textMuted }]}>{weather.city}</Text>
        )}
      </Pressable>
    );
  }

  // Full weather card
  if (loading) {
    return (
      <View style={[
        styles.fullCard,
        { backgroundColor: theme.card, borderColor: theme.cardBorder },
      ]}>
        <ActivityIndicator color={theme.accent} />
      </View>
    );
  }

  if (error || !weather) {
    return (
      <View style={[
        styles.fullCard,
        { backgroundColor: theme.card, borderColor: theme.cardBorder },
      ]}>
        <Ionicons name="cloud-off-outline" size={48} color={theme.textMuted} />
        <Text style={[styles.errorText, { color: theme.textSecondary }]}>Weather unavailable</Text>
      </View>
    );
  }

  const isDay = Date.now() < weather.sunset && Date.now() > weather.sunrise;
  const bgGradient = conditionInfo?.bg || 'linear-gradient(135deg, #3B82F6, #60A5FA)';

  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.fullCard,
        { backgroundColor: theme.card, borderColor: theme.cardBorder },
      ]}
    >
      <View style={styles.weatherHeader}>
        <View>
          <Text style={[styles.cityName, { color: theme.text }]}>{weather.city}, {weather.country}</Text>
          <Text style={[styles.weatherTime, { color: theme.textSecondary }]}>
            Updated {new Date(weather.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </Text>
        </View>
        <View style={[
          styles.mainTempWrapper,
          { backgroundColor: conditionInfo?.color + '20' || theme.accent + '20' },
        ]}>
          <Text style={[styles.mainTemp, { color: conditionInfo?.color || theme.accent }]}>
            {weather.temperature}°
          </Text>
        </View>
      </View>

      <View style={styles.weatherDetails}>
        <View style={styles.detailRow}>
          <WeatherDetail 
            label="Feels Like" 
            value={`${weather.feelsLike}°`} 
            icon="thermometer"
            color={theme.secondary}
            theme={theme}
          />
          <WeatherDetail 
            label="Humidity" 
            value={`${weather.humidity}%`} 
            icon="water"
            color={theme.accent}
            theme={theme}
          />
          <WeatherDetail 
            label="Wind" 
            value={`${weather.windSpeed} m/s`} 
            icon="wind"
            color={theme.success}
            theme={theme}
          />
          {weather.visibility && (
            <WeatherDetail 
              label="Visibility" 
              value={`${weather.visibility} km`} 
              icon="eye"
              color={theme.textMuted}
              theme={theme}
            />
          )}
        </View>

        {showDetails && (
          <View style={styles.extraDetails}>
            <View style={styles.detailItem}>
              <Ionicons name="sunny" size={18} color={theme.secondary} />
              <Text style={[styles.detailLabel, { color: theme.textSecondary }]}>Sunrise</Text>
              <Text style={[styles.detailValue, { color: theme.text }]}>
                {new Date(weather.sunrise).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </Text>
            </View>
            <View style={styles.detailItem}>
              <Ionicons name="moon" size={18} color={theme.accent} />
              <Text style={[styles.detailLabel, { color: theme.textSecondary }]}>Sunset</Text>
              <Text style={[styles.detailValue, { color: theme.text }]}>
                {new Date(weather.sunset).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </Text>
            </View>
            <View style={styles.detailItem}>
              <Ionicons name="speedometer" size={18} color={theme.success} />
              <Text style={[styles.detailLabel, { color: theme.textSecondary }]}>Pressure</Text>
              <Text style={[styles.detailValue, { color: theme.text }]}>{weather.pressure} hPa</Text>
            </View>
          </View>
        )}

        <View style={styles.conditionRow}>
          <View style={[
            styles.conditionBadge,
            { backgroundColor: conditionInfo?.color + '20' || theme.accent + '20' },
          ]}>
            <Ionicons name={conditionInfo?.icon || 'sunny'} size={18} color={conditionInfo?.color || theme.accent} />
            <Text style={[styles.conditionText, { color: conditionInfo?.color || theme.accent }]}>
              {weather.description.charAt(0).toUpperCase() + weather.description.slice(1)}
            </Text>
          </View>
        </View>
      </View>
    </Pressable>
  );
}

function WeatherDetail({ label, value, icon, color, theme }) {
  return (
    <View style={styles.detailCard}>
      <View style={[
        styles.detailIcon,
        { backgroundColor: color + '20' },
      ]}>
        <Ionicons name={icon} size={16} color={color} />
      </View>
      <View>
        <Text style={[styles.detailValue, { color: theme.text }]}>{value}</Text>
        <Text style={[styles.detailLabel, { color: theme.textSecondary }]}>{label}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  compactCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    minWidth: 100,
  },
  weatherIconWrapper: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compactInfo: { gap: 1 },
  compactTemp: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 16,
  },
  compactCondition: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 10,
    textTransform: 'capitalize',
  },
  compactCity: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 10,
    marginTop: 2,
  },
  fullCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
    gap: 16,
  },
  weatherHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  cityName: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 18,
  },
  weatherTime: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    marginTop: 2,
  },
  mainTempWrapper: {
    width: 64,
    height: 64,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mainTemp: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 28,
  },
  weatherDetails: { gap: 16 },
  detailRow: {
    flexDirection: 'row',
    gap: 8,
  },
  detailCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  detailIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailValue: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
  },
  detailLabel: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 10,
    marginTop: 1,
  },
  extraDetails: {
    flexDirection: 'row',
    gap: 12,
  },
  detailItem: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  conditionRow: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  conditionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  conditionText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
    textTransform: 'capitalize',
  },
  errorText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 14,
    textAlign: 'center',
    marginTop: 8,
  },
});