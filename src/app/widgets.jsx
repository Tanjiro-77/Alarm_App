import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import { useAlarmStore, useMinuteClock } from '../context/AlarmContext';
import { showAlert } from '../components/AppAlert';
import { showToast } from '../components/Toast';
import GlowSwitch from '../components/GlowSwitch';
import {
  GlassButton,
  GlassGroupedSection,
  GlassHeaderBar,
  GlassListRow,
  GlassPress,
  GlassStagger,
  LiquidBackdrop,
  LiquidGlass,
  withAlpha,
} from '../components/LiquidGlass';
import {
  DEFAULT_WIDGET_CONFIG,
  WIDGET_ACCENTS,
  WIDGET_CATALOG,
  WIDGET_QUICK_ACTIONS,
  WIDGET_THEMES,
  getPlacedWidgetCounts,
  hasNativeWidgetBridge,
  loadWidgetConfig,
  loadWidgetWeatherCache,
  pinHomeWidget,
  saveWidgetConfig,
  saveWidgetWeatherCache,
  syncWidgetsLive,
} from '../services/widgetSync';
import { getLiveWeatherByCoords } from '../services/weather';
import { formatCountdown, formatTimeParts, getNextEnabledAlarm } from '../utils/time';
import { getAnalyticsSummary } from '../utils/wakeAnalytics';

function WidgetPreviewFrame({ widgetKey, styleDef, accent, live, config, now, use24Hour }) {
  const timeParts = formatTimeParts(now.getHours(), now.getMinutes(), use24Hour);
  const dateLabel = now.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
  const quickAction =
    WIDGET_QUICK_ACTIONS.find((a) => a.key === config.quickActionKey) || WIDGET_QUICK_ACTIONS[0];

  const shell = {
    borderRadius: 24,
    borderWidth: 1,
    borderColor: styleDef.border,
    overflow: 'hidden',
    padding: 14,
  };

  return (
    <LinearGradient
      colors={[styleDef.start, styleDef.end]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={shell}
    >
      {/* Top specular glass lip */}
      <LinearGradient
        pointerEvents="none"
        colors={['rgba(255,255,255,0.22)', 'transparent']}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={styles.previewSheen}
      />

      {widgetKey === 'clock' && (
        <View style={{ gap: 6 }}>
          <View style={styles.previewRow}>
            <Text style={styles.previewMuted}>{dateLabel}</Text>
            <View style={{ flexDirection: 'row', gap: 5 }}>
              {config.showWeather && !!live.weatherTemp && (
                <View style={styles.previewGlassPill}>
                  <Text style={styles.previewPillText}>
                    {live.weatherTemp} {live.weatherCondition ? `· ${live.weatherCondition}` : ''}
                  </Text>
                </View>
              )}
              {config.showStreak && (
                <View style={styles.previewGlassPill}>
                  <Text style={[styles.previewPillText, { color: '#FFD580' }]}>
                    {live.streakShort}
                  </Text>
                </View>
              )}
            </View>
          </View>
          <Text style={styles.previewBigTime}>
            {timeParts.time}
            {timeParts.period ? ` ${timeParts.period}` : ''}
          </Text>
          <Text style={[styles.previewStatus, { color: accent }]} numberOfLines={1}>
            ● {config.showCountdown && live.nextAlarmSub ? live.nextAlarmSub : live.nextAlarmLabel || 'No alarm armed'}
          </Text>
          <View style={styles.previewBtnRow}>
            <View style={[styles.previewAccentBtn, { backgroundColor: accent }]}>
              <Text style={styles.previewBtnText}>+ Alarm</Text>
            </View>
            <View style={styles.previewGlassBtn}>
              <Text style={styles.previewBtnText}>20m Nap</Text>
            </View>
          </View>
        </View>
      )}

      {widgetKey === 'quick' && (
        <View style={styles.previewDockRow}>
          <View>
            <Text style={styles.previewDockTime}>
              {timeParts.time}
              {timeParts.period ? ` ${timeParts.period}` : ''}
            </Text>
            <Text style={[styles.previewDockSub, { color: accent }]}>
              {live.nextAlarmTime ? `Next ${live.nextAlarmTime}` : `${live.activeCount} active`}
            </Text>
          </View>
          <View style={[styles.previewAccentBtn, { backgroundColor: accent, paddingHorizontal: 16 }]}>
            <Text style={styles.previewBtnText}>{quickAction.label}</Text>
          </View>
        </View>
      )}

      {widgetKey === 'weather' && (
        <View style={styles.previewTile}>
          <Text style={[styles.previewTileEyebrow, { color: accent }]}>
            {live.streakShort}
          </Text>
          <Text style={styles.previewTileBig}>{live.weatherTemp || '--°'}</Text>
          <Text style={styles.previewMuted} numberOfLines={1}>
            {live.weatherCondition
              ? live.weatherCity
                ? `${live.weatherCondition} · ${live.weatherCity}`
                : live.weatherCondition
              : 'Tap Sync for weather'}
          </Text>
          <View style={[styles.previewGlassPill, { alignSelf: 'flex-start', marginTop: 6 }]}>
            <Text style={styles.previewPillText}>
              {live.nextAlarmTime || 'No alarm'}
            </Text>
          </View>
        </View>
      )}

      {widgetKey === 'actions' && (
        <View style={styles.previewBtnRow}>
          <View style={styles.previewGlassBtn}>
            <Text style={styles.previewBtnText}>Focus</Text>
          </View>
          <View style={[styles.previewAccentBtn, { backgroundColor: accent }]}>
            <Text style={styles.previewBtnText}>20m Nap</Text>
          </View>
          <View style={styles.previewGlassBtn}>
            <Text style={styles.previewBtnText}>+ Alarm</Text>
          </View>
        </View>
      )}

      {widgetKey === 'streak' && (
        <View style={styles.previewTile}>
          <Text style={styles.previewTileEyebrow}>WAKE STREAK</Text>
          <Text style={[styles.previewTileBig, { color: accent }]}>{live.streakShort}</Text>
          <Text style={styles.previewWhiteSub}>{live.onTimeRate} on time</Text>
          <View style={[styles.previewGlassPill, { alignSelf: 'flex-start', marginTop: 6 }]}>
            <Text style={styles.previewPillText}>
              {live.nextAlarmTime
                ? `${live.nextAlarmTime} · ${live.activeCount} armed`
                : `${live.activeCount} armed`}
            </Text>
          </View>
        </View>
      )}
    </LinearGradient>
  );
}

export default function HomeWidgetsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const now = useMinuteClock();
  const { alarms, history, settings, theme, haptic } = useAlarmStore();

  const [config, setConfig] = useState(DEFAULT_WIDGET_CONFIG);
  const [weatherCache, setWeatherCache] = useState(null);
  const [placedCounts, setPlacedCounts] = useState({});
  const [syncing, setSyncing] = useState(false);

  const isDark = theme.isDark !== false;
  const nativeReady = hasNativeWidgetBridge();

  useEffect(() => {
    let mounted = true;
    (async () => {
      const [cfg, cachedW, counts] = await Promise.all([
        loadWidgetConfig(),
        loadWidgetWeatherCache(),
        getPlacedWidgetCounts(),
      ]);
      if (!mounted) return;
      setConfig(cfg);
      setWeatherCache(cachedW);
      setPlacedCounts(counts);
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const live = useMemo(() => {
    const nextInfo = getNextEnabledAlarm(alarms, now);
    const activeCount = alarms.filter((a) => a.enabled).length;
    let nextAlarmTime = '';
    let nextAlarmLabel = '';
    let nextAlarmSub = '';
    if (nextInfo) {
      const p = formatTimeParts(nextInfo.alarm.hour, nextInfo.alarm.minute, settings.use24Hour);
      nextAlarmTime = `${p.time}${p.period ? ` ${p.period}` : ''}`;
      nextAlarmLabel = `${nextAlarmTime} · ${nextInfo.alarm.label || 'Alarm'}`;
      nextAlarmSub = `${nextAlarmTime} · ${formatCountdown(nextInfo.nextDate, now)}`;
    }
    let streakShort = '0d';
    let onTimeRate = '—';
    try {
      const summary = getAnalyticsSummary(history, { range: 'week' }).stats;
      streakShort = `${Number(summary?.currentStreak) || 0}d`;
      onTimeRate =
        history.length > 0 && Number.isFinite(summary?.onTimeRate)
          ? `${Math.round(summary.onTimeRate)}%`
          : '—';
    } catch {
      // ignore
    }
    return {
      activeCount,
      nextAlarmTime,
      nextAlarmLabel,
      nextAlarmSub,
      streakShort,
      onTimeRate,
      weatherTemp: weatherCache?.temp || '',
      weatherCondition: weatherCache?.condition || '',
      weatherCity: weatherCache?.city || '',
    };
  }, [alarms, history, now, settings.use24Hour, weatherCache]);

  const applyConfig = useCallback(
    async (partial) => {
      haptic('light');
      const next = await saveWidgetConfig({ ...config, ...partial });
      setConfig(next);
      await syncWidgetsLive({
        alarms,
        history,
        settings,
        configOverride: next,
        weatherOverride: weatherCache,
      });
    },
    [alarms, config, haptic, history, settings, weatherCache]
  );

  const handleSyncNow = useCallback(async () => {
    haptic('medium');
    setSyncing(true);
    try {
      let freshWeather = weatherCache;
      try {
        const perm = await Location.getForegroundPermissionsAsync();
        if (perm?.granted) {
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
          if (pos?.coords) {
            const bundle = await getLiveWeatherByCoords(
              pos.coords.latitude,
              pos.coords.longitude
            );
            if (bundle?.weather) {
              await saveWidgetWeatherCache(bundle.weather);
              freshWeather = await loadWidgetWeatherCache();
              setWeatherCache(freshWeather);
            }
          }
        }
      } catch {
        // Sync alarms & streak even if GPS weather is unavailable
      }
      const res = await syncWidgetsLive({
        alarms,
        history,
        settings,
        configOverride: config,
        weatherOverride: freshWeather,
      });
      const counts = await getPlacedWidgetCounts();
      setPlacedCounts(counts);
      showToast(
        res.synced ? 'Home screen widgets synced live!' : 'Previews synced (native build adds widgets)',
        'success',
        2400
      );
    } finally {
      setSyncing(false);
    }
  }, [alarms, config, haptic, history, settings, weatherCache]);

  const handlePinWidget = useCallback(
    async (widget) => {
      haptic('medium');
      if (Platform.OS !== 'android') {
        showAlert('Android Home Widgets', 'Home screen widget pinning is available on Android devices.');
        return;
      }
      const ok = await pinHomeWidget(widget.key);
      if (ok) {
        showToast(`Pin "${widget.title}" on your home screen`, 'success', 2600);
        setTimeout(async () => {
          setPlacedCounts(await getPlacedWidgetCounts());
        }, 1200);
        return;
      }
      showAlert(
        'Add Manually from Launcher',
        `Your launcher or Expo Go runtime didn't open the pin prompt.\n\nTo add "${widget.title}":\n1. Long-press an empty space on your Android home screen\n2. Tap Widgets → Mornix\n3. Drag "${widget.title}" (${widget.size}) onto your page.`
      );
    },
    [haptic]
  );

  const activeTheme = WIDGET_THEMES.find((t) => t.key === config.bgTheme) || WIDGET_THEMES[0];
  const activeAccent = config.accentHex || '#5B9DFF';

  return (
    <SafeAreaView edges={['top', 'bottom']} style={[styles.root, { backgroundColor: theme.bg }]}>
      <LiquidBackdrop theme={theme} />
      <View style={styles.headerWrap}>
        <GlassHeaderBar
          title="Home Widgets"
          subtitle="Experimental · Live Android widgets"
          theme={theme}
          onBack={() => {
            haptic('light');
            if (router.canGoBack()) router.back();
            else router.replace('/settings');
          }}
          right={
            <View
              style={[
                styles.expHeaderBadge,
                {
                  backgroundColor: withAlpha('#FF9F0A', isDark ? 0.22 : 0.16),
                  borderColor: withAlpha('#FF9F0A', 0.48),
                },
              ]}
            >
              <Text style={styles.expHeaderBadgeText}>EXPERIMENTAL</Text>
            </View>
          }
        />
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom, 20) + 28 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <GlassStagger index={0}>
          <LiquidGlass
            tint={isDark ? '#241B0D' : '#FFF8EB'}
            intensity="subtle"
            radius={22}
            borderColor={withAlpha('#FF9F0A', isDark ? 0.42 : 0.36)}
            style={{ marginBottom: 12 }}
          >
            <View style={styles.expBanner}>
              <View style={[styles.expIconCircle, { backgroundColor: withAlpha('#FF9F0A', 0.22) }]}>
                <Ionicons name="flask-outline" size={18} color="#FF9F0A" />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[styles.expBannerTitle, { color: theme.text }]}>
                  Experimental Feature
                </Text>
                <Text style={[styles.expBannerBody, { color: theme.textMuted }]}>
                  Live previews & customization work here right now. Pinning native widgets onto your Android home screen is experimental and requires an APK / dev build.
                </Text>
              </View>
            </View>
          </LiquidGlass>

          <GlassButton
            label={syncing ? 'Syncing Live Data...' : 'Sync All Widgets Now'}
            icon="refresh-outline"
            variant="primary"
            theme={theme}
            loading={syncing}
            fullWidth
            onPress={handleSyncNow}
          />
          {!nativeReady && (
            <Text style={[styles.runtimeNote, { color: theme.textMuted }]}>
              Preview mode active — rebuild Android APK to install the 5 native widgets.
            </Text>
          )}
        </GlassStagger>

        {/* Live Widget Customizer */}
        <GlassStagger index={1}>
          <GlassGroupedSection title="Customize Style" theme={theme}>
            <View style={styles.customizerBlock}>
              <Text style={[styles.customLabel, { color: theme.textSecondary }]}>
                Glass Surface
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
                {WIDGET_THEMES.map((wt) => {
                  const selected = config.bgTheme === wt.key;
                  return (
                    <GlassPress
                      key={wt.key}
                      onPress={() => applyConfig({ bgTheme: wt.key })}
                      style={[
                        styles.themeChip,
                        {
                          backgroundColor: wt.start,
                          borderColor: selected ? activeAccent : wt.border,
                          borderWidth: selected ? 2 : 1,
                        },
                      ]}
                    >
                      <Text style={styles.themeChipText}>{wt.name}</Text>
                    </GlassPress>
                  );
                })}
              </ScrollView>

              <Text style={[styles.customLabel, { color: theme.textSecondary }]}>
                Accent Glow
              </Text>
              <View style={styles.accentRow}>
                {WIDGET_ACCENTS.map((ac) => {
                  const selected = config.accentHex === ac.hex;
                  return (
                    <Pressable
                      key={ac.hex}
                      onPress={() => applyConfig({ accentHex: ac.hex })}
                      style={[
                        styles.accentDot,
                        {
                          backgroundColor: ac.hex,
                          borderWidth: selected ? 3 : 1,
                          borderColor: selected ? '#FFFFFF' : 'rgba(255,255,255,0.25)',
                          transform: [{ scale: selected ? 1.14 : 1 }],
                        },
                      ]}
                    />
                  );
                })}
              </View>

              <Text style={[styles.customLabel, { color: theme.textSecondary }]}>
                Quick Dock Button
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
                {WIDGET_QUICK_ACTIONS.map((qa) => {
                  const selected = config.quickActionKey === qa.key;
                  return (
                    <GlassPress
                      key={qa.key}
                      onPress={() => applyConfig({ quickActionKey: qa.key })}
                      style={[
                        styles.actionChip,
                        {
                          backgroundColor: selected
                            ? withAlpha(activeAccent, 0.22)
                            : isDark
                              ? 'rgba(255,255,255,0.06)'
                              : 'rgba(0,0,0,0.05)',
                          borderColor: selected ? withAlpha(activeAccent, 0.6) : 'transparent',
                        },
                      ]}
                    >
                      <Ionicons
                        name={qa.icon}
                        size={14}
                        color={selected ? activeAccent : theme.textSecondary}
                      />
                      <Text
                        style={[
                          styles.actionChipText,
                          { color: selected ? activeAccent : theme.text },
                        ]}
                      >
                        {qa.label}
                      </Text>
                    </GlassPress>
                  );
                })}
              </ScrollView>
            </View>

            <GlassListRow
              icon="partly-sunny-outline"
              iconBg="#32ADE6"
              title="Show Weather Pill"
              showSeparator
              theme={theme}
              right={
                <GlowSwitch
                  value={Boolean(config.showWeather)}
                  onValueChange={(v) => applyConfig({ showWeather: v })}
                  theme={theme}
                />
              }
            />
            <GlassListRow
              icon="flame-outline"
              iconBg="#FF9F0A"
              title="Show Streak Badge"
              showSeparator
              theme={theme}
              right={
                <GlowSwitch
                  value={Boolean(config.showStreak)}
                  onValueChange={(v) => applyConfig({ showStreak: v })}
                  theme={theme}
                />
              }
            />
            <GlassListRow
              icon="time-outline"
              iconBg="#30D158"
              title="Show Next Ring Countdown"
              theme={theme}
              right={
                <GlowSwitch
                  value={Boolean(config.showCountdown)}
                  onValueChange={(v) => applyConfig({ showCountdown: v })}
                  theme={theme}
                />
              }
            />
          </GlassGroupedSection>
        </GlassStagger>

        {/* Live Previews + 1-Tap Add to Home Screen */}
        {WIDGET_CATALOG.map((widget, idx) => {
          const placed = Number(placedCounts?.[widget.key]) || 0;
          return (
            <GlassStagger key={widget.key} index={idx + 2}>
              <LiquidGlass
                tint={isDark ? theme.card : '#FFFFFF'}
                intensity="regular"
                radius={28}
                accentColor={placed > 0 ? theme.success : activeAccent}
              >
                <View style={styles.widgetCard}>
                  <View style={styles.cardHeader}>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={[styles.cardTitle, { color: theme.text }]}>
                        {widget.title}
                      </Text>
                      <Text style={[styles.cardDesc, { color: theme.textMuted }]}>
                        {widget.desc}
                      </Text>
                    </View>
                    <View style={styles.badgesCol}>
                      <View
                        style={[
                          styles.sizeBadge,
                          { backgroundColor: withAlpha(activeAccent, 0.16) },
                        ]}
                      >
                        <Text style={[styles.sizeText, { color: activeAccent }]}>
                          {widget.size}
                        </Text>
                      </View>
                      {placed > 0 && (
                        <View
                          style={[
                            styles.sizeBadge,
                            { backgroundColor: withAlpha(theme.success, 0.18) },
                          ]}
                        >
                          <Text style={[styles.sizeText, { color: theme.success }]}>
                            {placed} live
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>

                  <WidgetPreviewFrame
                    widgetKey={widget.key}
                    styleDef={activeTheme}
                    accent={activeAccent}
                    live={live}
                    config={config}
                    now={now}
                    use24Hour={settings.use24Hour}
                  />

                  <GlassButton
                    label="Add to Home Screen"
                    icon="add-circle-outline"
                    variant="glass"
                    theme={theme}
                    fullWidth
                    onPress={() => handlePinWidget(widget)}
                  />
                </View>
              </LiquidGlass>
            </GlassStagger>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  headerWrap: { paddingHorizontal: 16 },
  expHeaderBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  expHeaderBadgeText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 0.6,
    color: '#FF9F0A',
  },
  expBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
    padding: 13,
  },
  expIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  expBannerTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13.5,
  },
  expBannerBody: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    lineHeight: 16.5,
  },
  content: { paddingHorizontal: 16, paddingTop: 10, gap: 14 },
  runtimeNote: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11.5,
    textAlign: 'center',
    marginTop: 8,
  },
  customizerBlock: {
    padding: 16,
    gap: 10,
  },
  customLabel: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 11.5,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    marginTop: 2,
  },
  chipsRow: {
    gap: 8,
  },
  themeChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  themeChipText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 12,
    color: '#FFFFFF',
  },
  accentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 2,
  },
  accentDot: {
    width: 30,
    height: 30,
    borderRadius: 15,
  },
  actionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  actionChipText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 12,
  },
  widgetCard: {
    padding: 16,
    gap: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  cardTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 16.5,
    letterSpacing: -0.2,
  },
  cardDesc: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12.5,
    lineHeight: 17,
  },
  badgesCol: {
    alignItems: 'flex-end',
    gap: 4,
  },
  sizeBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  sizeText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 11,
  },
  previewSheen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 36,
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  previewMuted: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11.5,
    color: 'rgba(255,255,255,0.72)',
  },
  previewWhiteSub: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 12.5,
    color: 'rgba(255,255,255,0.88)',
  },
  previewBigTime: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 34,
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.8,
  },
  previewStatus: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 12.5,
  },
  previewGlassPill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.28)',
  },
  previewPillText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10.5,
    color: '#FFFFFF',
  },
  previewBtnRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  previewAccentBtn: {
    flex: 1,
    height: 34,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewGlassBtn: {
    flex: 1,
    height: 34,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.28)',
  },
  previewBtnText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 12,
    color: '#FFFFFF',
  },
  previewDockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  previewDockTime: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 22,
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
  },
  previewDockSub: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 11.5,
  },
  previewTile: {
    gap: 2,
  },
  previewTileEyebrow: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10.5,
    letterSpacing: 0.6,
    color: 'rgba(255,255,255,0.68)',
  },
  previewTileBig: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 34,
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
  },
});
