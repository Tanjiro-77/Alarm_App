import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAlarmStore } from '../context/AlarmContext';
import GlowSwitch from '../components/GlowSwitch';
import { THEME_LIST } from '../constants/themes';
import { ALARM_SOUNDS } from '../constants/sounds';
import {
  getSchedulerDiagnostics,
  requestAlarmPermissions,
  scheduleTestAlarmInSeconds,
  syncAllAlarms,
} from '../services/alarmScheduler';

export default function SettingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { alarms, settings, history, theme, haptic, updateSettings } = useAlarmStore();

  const [diag, setDiag] = useState({
    platform: 'unknown',
    isDevice: true,
    isExpoGo: false,
    permissionStatus: 'checking',
    scheduledCount: 0,
  });

  const refreshDiagnostics = useCallback(async () => {
    const info = await getSchedulerDiagnostics();
    setDiag(info);
  }, []);

  useEffect(() => {
    refreshDiagnostics();
  }, [refreshDiagnostics, alarms.length]);

  const handleGrantPerms = async () => {
    haptic('medium');
    const res = await requestAlarmPermissions();
    if (res.granted) {
      await syncAllAlarms(alarms);
    }
    await refreshDiagnostics();
  };

  const handleTestBackgroundAlarm = async () => {
    haptic('success');
    const id = await scheduleTestAlarmInSeconds(5, settings.defaultSound || 'radar');
    await refreshDiagnostics();
    if (id) {
      Alert.alert(
        '5-Second Background Alarm Armed',
        'Lock your screen or close/minimize the app now — the alarm notification will fire in 5 seconds!'
      );
    } else {
      Alert.alert(
        'Permission Needed',
        'Notification permission is required on mobile devices to trigger alarms while closed.'
      );
    }
  };

  const stats = useMemo(() => {
    const total = history.length;
    const onTimeCount = history.filter((h) => h.onTime).length;
    const rate = total > 0 ? Math.round((onTimeCount / total) * 100) : 100;
    return { total, onTimeCount, rate };
  }, [history]);

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      <View
        style={[
          styles.header,
          {
            paddingTop: Math.max(insets.top, 14) + 6,
            borderBottomColor: theme.cardBorder,
          },
        ]}
      >
        <Pressable
          onPress={() => router.back()}
          style={[styles.backBtn, { backgroundColor: theme.card }]}
        >
          <Ionicons name="chevron-back" size={20} color={theme.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: theme.text }]}>
          Settings & Alarm Engine
        </Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom, 20) + 28 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Closed-App Alarm Reliability Center */}
        <View
          style={[
            styles.card,
            { backgroundColor: theme.card, borderColor: theme.cardBorder },
          ]}
        >
          <View style={styles.titleRow}>
            <Ionicons name="shield-checkmark" size={20} color={theme.success} />
            <Text style={[styles.cardTitle, { color: theme.text }]}>
              Closed-App Alarm Engine
            </Text>
          </View>
          <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
            Alarms are registered with the OS scheduler so they ring even when ByDrop is closed or your screen is locked.
          </Text>

          <View style={styles.diagGrid}>
            <View style={[styles.diagBox, { backgroundColor: theme.cardElevated }]}>
              <Text style={[styles.diagLabel, { color: theme.textMuted }]}>Permissions</Text>
              <Text
                style={[
                  styles.diagValue,
                  {
                    color:
                      diag.permissionStatus === 'granted' ? theme.success : theme.secondary,
                  },
                ]}
              >
                {diag.permissionStatus}
              </Text>
            </View>
            <View style={[styles.diagBox, { backgroundColor: theme.cardElevated }]}>
              <Text style={[styles.diagLabel, { color: theme.textMuted }]}>OS Scheduled</Text>
              <Text style={[styles.diagValue, { color: theme.text }]}>
                {diag.scheduledCount} triggers
              </Text>
            </View>
            <View style={[styles.diagBox, { backgroundColor: theme.cardElevated }]}>
              <Text style={[styles.diagLabel, { color: theme.textMuted }]}>Runtime</Text>
              <Text style={[styles.diagValue, { color: theme.text }]}>
                {diag.isExpoGo ? 'Expo Go' : 'Native Build'}
              </Text>
            </View>
          </View>

          {diag.isExpoGo && (
            <View style={[styles.infoBanner, { backgroundColor: theme.secondarySoft }]}>
              <Ionicons name="information-circle" size={16} color={theme.secondary} />
              <Text style={[styles.infoText, { color: theme.textSecondary }]}>
                Expo Go uses standard notification sound when closed. For custom `.wav` channel sounds & Android lock-screen wake override, build with `npx expo run:android`.
              </Text>
            </View>
          )}

          <View style={styles.btnRow}>
            {diag.permissionStatus !== 'granted' && (
              <Pressable
                onPress={handleGrantPerms}
                style={[styles.secondaryBtn, { backgroundColor: theme.cardElevated }]}
              >
                <Text style={[styles.secondaryBtnText, { color: theme.text }]}>
                  Grant Permissions
                </Text>
              </Pressable>
            )}
            <Pressable
              onPress={handleTestBackgroundAlarm}
              style={[styles.primaryBtn, { backgroundColor: theme.accent }]}
            >
              <Ionicons name="flash" size={16} color="#FFFFFF" />
              <Text style={styles.primaryBtnText}>Test Closed-App Ring (5s)</Text>
            </Pressable>
          </View>
        </View>

        {/* Theme Switcher */}
        <View
          style={[
            styles.card,
            { backgroundColor: theme.card, borderColor: theme.cardBorder },
          ]}
        >
          <Text style={[styles.cardTitle, { color: theme.text }]}>Visual Theme</Text>
          <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
            Choose your studio clock aesthetic
          </Text>

          <View style={{ marginTop: 12, gap: 8 }}>
            {THEME_LIST.map((t) => {
              const active = settings.themeId === t.id;
              return (
                <Pressable
                  key={t.id}
                  onPress={() => {
                    haptic('medium');
                    updateSettings({ themeId: t.id });
                  }}
                  style={[
                    styles.themeRow,
                    {
                      backgroundColor: active ? theme.accentSoft : theme.cardElevated,
                      borderColor: active ? theme.accent : theme.cardBorder,
                    },
                  ]}
                >
                  <View style={styles.swatchGroup}>
                    <View style={[styles.swatch, { backgroundColor: t.bg }]} />
                    <View style={[styles.swatch, { backgroundColor: t.accent }]} />
                    <View style={[styles.swatch, { backgroundColor: t.secondary }]} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.themeName, { color: theme.text }]}>{t.name}</Text>
                    <Text style={[styles.themeDesc, { color: theme.textSecondary }]}>
                      {t.description}
                    </Text>
                  </View>
                  {active && <Ionicons name="checkmark-circle" size={20} color={theme.accent} />}
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Clock & Behavior */}
        <View
          style={[
            styles.card,
            { backgroundColor: theme.card, borderColor: theme.cardBorder },
          ]}
        >
          <Text style={[styles.cardTitle, { color: theme.text }]}>Preferences</Text>

          <View style={[styles.toggleRow, { borderTopColor: theme.cardBorder }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.toggleTitle, { color: theme.text }]}>24-Hour Clock</Text>
              <Text style={[styles.toggleSub, { color: theme.textSecondary }]}>
                Display military / international 24h time
              </Text>
            </View>
            <GlowSwitch
              value={settings.use24Hour}
              onValueChange={() => updateSettings({ use24Hour: !settings.use24Hour })}
              theme={theme}
            />
          </View>

          <View style={[styles.toggleRow, { borderTopColor: theme.cardBorder }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.toggleTitle, { color: theme.text }]}>Haptic Feedback</Text>
              <Text style={[styles.toggleSub, { color: theme.textSecondary }]}>
                Tactile micro-vibrations on controls
              </Text>
            </View>
            <GlowSwitch
              value={settings.hapticsEnabled}
              onValueChange={() =>
                updateSettings({ hapticsEnabled: !settings.hapticsEnabled })
              }
              theme={theme}
            />
          </View>

          <View style={[styles.toggleRow, { borderTopColor: theme.cardBorder }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.toggleTitle, { color: theme.text }]}>
                Default Gradual Crescendo
              </Text>
              <Text style={[styles.toggleSub, { color: theme.textSecondary }]}>
                Fade new alarms in smoothly
              </Text>
            </View>
            <GlowSwitch
              value={settings.defaultCrescendo}
              onValueChange={() =>
                updateSettings({ defaultCrescendo: !settings.defaultCrescendo })
              }
              theme={theme}
            />
          </View>

          <Text style={[styles.subLabel, { color: theme.textMuted }]}>Default Ringtone</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {ALARM_SOUNDS.map((s) => {
              const active = settings.defaultSound === s.id;
              return (
                <Pressable
                  key={s.id}
                  onPress={() => updateSettings({ defaultSound: s.id })}
                  style={[
                    styles.soundChip,
                    {
                      backgroundColor: active ? theme.accentSoft : theme.cardElevated,
                      borderColor: active ? theme.accent : theme.cardBorder,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.soundChipText,
                      { color: active ? theme.accent : theme.textSecondary },
                    ]}
                  >
                    {s.name}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {/* Wake-Up Analytics */}
        <View
          style={[
            styles.card,
            { backgroundColor: theme.card, borderColor: theme.cardBorder },
          ]}
        >
          <Text style={[styles.cardTitle, { color: theme.text }]}>Wake-Up Analytics</Text>
          <View style={styles.diagGrid}>
            <View style={[styles.diagBox, { backgroundColor: theme.cardElevated }]}>
              <Text style={[styles.diagLabel, { color: theme.textMuted }]}>Total Wakes</Text>
              <Text style={[styles.diagValue, { color: theme.text }]}>{stats.total}</Text>
            </View>
            <View style={[styles.diagBox, { backgroundColor: theme.cardElevated }]}>
              <Text style={[styles.diagLabel, { color: theme.textMuted }]}>No-Snooze Rate</Text>
              <Text style={[styles.diagValue, { color: theme.success }]}>{stats.rate}%</Text>
            </View>
          </View>

          {history.length === 0 ? (
            <Text style={[styles.emptyHist, { color: theme.textMuted }]}>
              Dismiss an alarm to start tracking your morning consistency.
            </Text>
          ) : (
            <View style={{ marginTop: 10, gap: 8 }}>
              {history.slice(0, 5).map((h) => (
                <View
                  key={h.id}
                  style={[styles.histRow, { borderBottomColor: theme.cardBorder }]}
                >
                  <View>
                    <Text style={[styles.histLabel, { color: theme.text }]}>{h.label}</Text>
                    <Text style={[styles.histSub, { color: theme.textMuted }]}>
                      {new Date(h.dismissedAt).toLocaleString()}
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.histBadge,
                      { color: h.onTime ? theme.success : theme.secondary },
                    ]}
                  >
                    {h.onTime ? 'On Time' : `${h.snoozeCount}x Snoozed`}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 17,
  },
  content: {
    padding: 18,
    gap: 14,
  },
  card: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 16,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 16,
  },
  cardSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    marginTop: 4,
    lineHeight: 18,
  },
  diagGrid: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  diagBox: {
    flex: 1,
    borderRadius: 14,
    padding: 10,
  },
  diagLabel: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
  },
  diagValue: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
    marginTop: 3,
    textTransform: 'capitalize',
  },
  infoBanner: {
    flexDirection: 'row',
    gap: 8,
    padding: 11,
    borderRadius: 14,
    marginTop: 12,
  },
  infoText: {
    flex: 1,
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    lineHeight: 16,
  },
  btnRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  secondaryBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
  },
  primaryBtn: {
    flex: 1.4,
    flexDirection: 'row',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
    color: '#FFFFFF',
  },
  themeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
  },
  swatchGroup: {
    flexDirection: 'row',
    gap: 4,
  },
  swatch: {
    width: 14,
    height: 28,
    borderRadius: 6,
  },
  themeName: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
  },
  themeDesc: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    marginTop: 2,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  toggleTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
  },
  toggleSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    marginTop: 2,
  },
  subLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
    marginTop: 14,
    marginBottom: 8,
  },
  soundChip: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  soundChipText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
  },
  emptyHist: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    marginTop: 10,
  },
  histRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  histLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
  },
  histSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    marginTop: 2,
  },
  histBadge: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
  },
});
