import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Location from 'expo-location';
import {
  GlassButton,
  GlassIconButton,
  GlassPress,
  LiquidBackdrop,
  LiquidGlass,
  withAlpha,
} from './LiquidGlass';
import { getClothingAdvice, getLiveWeatherByCoords } from '../services/weather';
import { saveWidgetWeatherCache, syncWidgetsLive } from '../services/widgetSync';
import { formatTimeParts } from '../utils/time';

let cachedSpeech;
function getSpeechModule() {
  if (cachedSpeech !== undefined) return cachedSpeech;
  try {
    const mod = require('expo-speech');
    cachedSpeech = mod && typeof mod.speak === 'function' ? mod : null;
  } catch {
    cachedSpeech = null;
  }
  return cachedSpeech;
}

/**
 * Frosted Apple Liquid Glass Morning Briefing shown right after dismissing an alarm.
 * Displays greeting, live time, active streak, live weather + outfit tip, and optional speech readout.
 */
export default function MorningBriefingModal({
  visible,
  onClose,
  onStartRoutine,
  theme,
  streak = 0,
  onTimeRate = 0,
  use24Hour = false,
  alarmLabel = '',
}) {
  const [weather, setWeather] = useState(null);
  const [loadingWeather, setLoadingWeather] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [mood, setMood] = useState(null);

  const isDark = theme?.isDark !== false;
  const accent = theme?.accent || '#0A84FF';
  const accentEnd = theme?.accentGradEnd || '#64D2FF';
  const success = theme?.success || '#30D158';
  const warning = theme?.warning || '#FF9F0A';
  const textColor = theme?.text || (isDark ? '#FFFFFF' : '#000000');
  const textMuted = theme?.textMuted || (isDark ? 'rgba(235,235,245,0.60)' : '#63636A');
  const pillSurface = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(118,118,128,0.10)';

  const now = new Date();
  const h = now.getHours();
  const greeting =
    h < 5
      ? 'Early start'
      : h < 12
        ? 'Good morning'
        : h < 17
          ? 'Good afternoon'
          : 'Good evening';
  const timeParts = formatTimeParts(now.getHours(), now.getMinutes(), use24Hour);
  const dateLabel = now.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  useEffect(() => {
    if (!visible) return;
    let active = true;
    setLoadingWeather(true);
    (async () => {
      try {
        const perm = await Location.getForegroundPermissionsAsync();
        if (!perm?.granted) return;
        let pos = null;
        try {
          pos = await Location.getLastKnownPositionAsync();
        } catch {
          pos = null;
        }
        if (!pos?.coords) {
          pos = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          });
        }
        if (!pos?.coords || !active) return;
        const bundle = await getLiveWeatherByCoords(
          pos.coords.latitude,
          pos.coords.longitude
        );
        if (active && bundle?.weather) {
          setWeather(bundle.weather);
          await saveWidgetWeatherCache(bundle.weather);
          syncWidgetsLive({ weatherOverride: {
            temp: `${Math.round(bundle.weather.temperature)}°`,
            condition: String(bundle.weather.description || '').trim(),
            city: String(bundle.weather.city || '').trim(),
          }});
        }
      } catch {
        // Optional weather preview
      } finally {
        if (active) setLoadingWeather(false);
      }
    })();

    return () => {
      active = false;
      try {
        getSpeechModule()?.stop?.();
      } catch {
        // ignore
      }
    };
  }, [visible]);

  const outfitAdvice = weather
    ? getClothingAdvice(weather.temperature, weather.rainChance, weather.windSpeed)
    : null;

  const speechAvailable = Boolean(getSpeechModule());
  const handleSpeakBriefing = () => {
    const speech = getSpeechModule();
    if (!speech) return;
    if (speaking) {
      speech.stop?.();
      setSpeaking(false);
      return;
    }
    const weatherSentence = weather
      ? ` It is ${Math.round(weather.temperature)} degrees with ${weather.description}. ${outfitAdvice ? `Tip: ${outfitAdvice}.` : ''}`
      : '';
    const streakSentence =
      streak > 0 ? ` You are on a ${streak} day wake-up streak.` : '';
    setSpeaking(true);
    speech.speak(
      `${greeting}. It is ${timeParts.time} ${timeParts.period || ''}.${weatherSentence}${streakSentence}`,
      {
        onDone: () => setSpeaking(false),
        onStopped: () => setSpeaking(false),
        onError: () => setSpeaking(false),
      }
    );
  };

  if (!visible) return null;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={[styles.root, { backgroundColor: isDark ? '#02040A' : '#EEF2F8' }]}>
        <LiquidBackdrop theme={theme} secondaryColor={warning} intensity={1.3} />
        <View style={styles.content}>
          <LiquidGlass
            tint={isDark ? theme?.card || '#1C1C1E' : '#FFFFFF'}
            intensity="elevated"
            radius={32}
            accentColor={warning}
            useBlur
          >
            <LinearGradient
              pointerEvents="none"
              colors={[withAlpha(warning, isDark ? 0.22 : 0.14), 'transparent']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0.7 }}
              style={StyleSheet.absoluteFill}
            />

            <View style={styles.cardBody}>
              <View style={styles.topRow}>
                <View style={[styles.sunBadge, { backgroundColor: withAlpha(warning, 0.2) }]}>
                  <Ionicons name="sunny" size={20} color={warning} />
                </View>
                {speechAvailable && (
                  <GlassIconButton
                    icon={speaking ? 'stop' : 'volume-high-outline'}
                    size={18}
                    diameter={38}
                    theme={theme}
                    active={speaking}
                    color={accent}
                    onPress={handleSpeakBriefing}
                    accessibilityLabel="Read morning briefing aloud"
                  />
                )}
              </View>

              <Text style={[styles.greeting, { color: textColor }]}>{greeting}</Text>
              <Text style={[styles.dateText, { color: textMuted }]}>
                {dateLabel}
                {alarmLabel ? ` · ${alarmLabel}` : ''}
              </Text>

              <View style={styles.clockRow}>
                <Text style={[styles.bigClock, { color: textColor }]}>{timeParts.time}</Text>
                {!!timeParts.period && (
                  <Text style={[styles.period, { color: accent }]}>{timeParts.period}</Text>
                )}
              </View>

              {/* Streak + On-Time Summary */}
              <View style={styles.statsRow}>
                <View style={[styles.statPill, { backgroundColor: withAlpha(warning, isDark ? 0.18 : 0.12) }]}>
                  <Ionicons name="flame" size={16} color={warning} />
                  <Text style={[styles.statText, { color: textColor }]}>
                    {streak > 0 ? `${streak}d streak` : 'Fresh start'}
                  </Text>
                </View>
                <View style={[styles.statPill, { backgroundColor: withAlpha(success, isDark ? 0.18 : 0.12) }]}>
                  <Ionicons name="checkmark-circle" size={16} color={success} />
                  <Text style={[styles.statText, { color: textColor }]}>
                    {Math.round(onTimeRate)}% on time
                  </Text>
                </View>
              </View>

              {/* Live Weather Summary */}
              <View style={[styles.weatherBox, { backgroundColor: pillSurface }]}>
                {loadingWeather ? (
                  <View style={styles.weatherLoading}>
                    <ActivityIndicator size="small" color={accent} />
                    <Text style={[styles.weatherSub, { color: textMuted }]}>
                      Checking local weather...
                    </Text>
                  </View>
                ) : weather ? (
                  <>
                    <View style={styles.weatherTop}>
                      <Text style={[styles.weatherTemp, { color: textColor }]}>
                        {Math.round(weather.temperature)}°C
                      </Text>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.weatherDesc, { color: textColor }]}>
                          {weather.description?.charAt(0).toUpperCase() +
                            weather.description?.slice(1)}
                        </Text>
                        <Text style={[styles.weatherSub, { color: textMuted }]}>
                          {weather.city || 'Today'} · Feels {Math.round(weather.feelsLike)}°
                        </Text>
                      </View>
                    </View>
                    {outfitAdvice ? (
                      <View style={styles.outfitRow}>
                        <Ionicons name="shirt-outline" size={14} color={accent} />
                        <Text style={[styles.outfitText, { color: accentEnd }]}>
                          {outfitAdvice}
                        </Text>
                      </View>
                    ) : null}
                  </>
                ) : (
                  <Text style={[styles.weatherSub, { color: textMuted }]}>
                    Enable location in Sleep tab for live morning weather tips.
                  </Text>
                )}
              </View>

              {/* 1-Tap Wake-Up Mood & Energy Check-In */}
              <View style={{ gap: 8, marginTop: 14 }}>
                <Text style={[styles.weatherSub, { color: textMuted, textAlign: 'center' }]}>
                  How are you feeling this morning?
                </Text>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {[
                    { key: 'fresh', label: 'Fresh', icon: 'happy-outline', color: success },
                    { key: 'okay', label: 'Okay', icon: 'remove-circle-outline', color: accent },
                    { key: 'tired', label: 'Tired', icon: 'battery-dead-outline', color: warning },
                  ].map((opt) => {
                    const selected = mood === opt.key;
                    return (
                      <GlassPress
                        key={opt.key}
                        onPress={() => setMood(opt.key)}
                        style={{
                          flex: 1,
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 5,
                          paddingVertical: 10,
                          borderRadius: 999,
                          backgroundColor: selected ? withAlpha(opt.color, 0.24) : pillSurface,
                          borderWidth: 1,
                          borderColor: selected ? withAlpha(opt.color, 0.65) : 'transparent',
                        }}
                      >
                        <Ionicons
                          name={opt.icon}
                          size={16}
                          color={selected ? opt.color : textMuted}
                        />
                        <Text
                          style={{
                            fontFamily: 'Ubuntu_700Bold',
                            fontSize: 12.5,
                            color: selected ? opt.color : textColor,
                          }}
                        >
                          {opt.label}
                        </Text>
                      </GlassPress>
                    );
                  })}
                </View>
              </View>

              <View style={{ gap: 10, marginTop: 16 }}>
                {onStartRoutine ? (
                  <GlassButton
                    label="Start Morning Routine"
                    icon="sparkles-outline"
                    variant="glass"
                    theme={theme}
                    size="md"
                    fullWidth
                    onPress={() => onStartRoutine(mood)}
                  />
                ) : null}
                <GlassButton
                  label="Start My Day"
                  icon="arrow-forward"
                  theme={theme}
                  size="lg"
                  fullWidth
                  onPress={() => onClose?.(mood)}
                />
              </View>
            </View>
          </LiquidGlass>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'center', paddingHorizontal: 20 },
  content: { maxWidth: 420, width: '100%', alignSelf: 'center' },
  cardBody: { padding: 24, overflow: 'hidden' },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  sunBadge: {
    width: 44,
    height: 44,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  greeting: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 30,
    letterSpacing: -0.7,
  },
  dateText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13.5,
    marginTop: 2,
  },
  clockRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    marginTop: 16,
  },
  bigClock: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 52,
    letterSpacing: -2.2,
    fontVariant: ['tabular-nums'],
  },
  period: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 18,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
    flexWrap: 'wrap',
  },
  statPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },
  statText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13,
  },
  weatherBox: {
    marginTop: 16,
    borderRadius: 20,
    padding: 15,
    gap: 8,
  },
  weatherLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  weatherTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  weatherTemp: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 30,
    fontVariant: ['tabular-nums'],
  },
  weatherDesc: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 15,
  },
  weatherSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12.5,
    marginTop: 2,
  },
  outfitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingTop: 4,
  },
  outfitText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13,
  },
});
