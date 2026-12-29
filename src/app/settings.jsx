import React, { useCallback, useEffect, useState } from 'react';
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAlarmStore } from '../context/AlarmContext';
import { showAlert } from '../components/AppAlert';
import GlowSwitch from '../components/GlowSwitch';
import { THEMES, THEME_LIST } from '../constants/themes';
import { ALARM_SOUNDS, getAlarmSound } from '../constants/sounds';
import {
  getSchedulerDiagnostics,
  requestAlarmPermissions,
  scheduleTestAlarmInSeconds,
  syncAllAlarms,
} from '../services/alarmScheduler';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { loadAlarms, loadSettings, loadHistory, loadTimers, loadWorldCityIds, saveAlarms, saveSettings, saveHistory, saveTimers, saveWorldCityIds, getItem, setItem } from '../services/storage';

const EXTRA_DATA_KEYS = [
  '@mornix_custom_sounds_v1',
  '@mornix_qr_codes_v1',
  '@mornix_barcodes_v1',
  '@mornix_nfc_tags_v1',
];

export default function SettingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { alarms, settings, history, theme, haptic, updateSettings, reloadFromStorage, clearHistory, resetAllData } = useAlarmStore();

  const [diag, setDiag] = useState({
    permissionStatus: 'checking',
    scheduledCount: 0,
    isExpoGo: false,
  });
  const [themeModalOpen, setThemeModalOpen] = useState(false);
  const [soundModalOpen, setSoundModalOpen] = useState(false);
  const [historyModalOpen, setHistoryModalOpen] = useState(false);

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
    const id = await scheduleTestAlarmInSeconds(5, settings.defaultSound || 'morning_clock');
    await refreshDiagnostics();
    if (id) {
      showAlert(
        '5-Second Alarm Test Armed',
        'Lock your screen or close the app now — the alarm notification will fire in 5 seconds.'
      );
    } else {
      showAlert('Permission Needed', 'Please allow notifications first.');
    }
  };

  const handleExportData = async () => {
    haptic('medium');
    try {
      const [alarms, settingsData, history, timers, worldCities] = await Promise.all([
        loadAlarms(),
        loadSettings(),
        loadHistory(),
        loadTimers(),
        loadWorldCityIds(),
      ]);
      
      // Include optional challenge/sound registrations so a backup is complete.
      const extras = {};
      await Promise.all(
        EXTRA_DATA_KEYS.map(async (key) => {
          const raw = await getItem(key);
          if (raw) {
            try {
              extras[key] = JSON.parse(raw);
            } catch {
              // skip malformed entries
            }
          }
        })
      );

      const exportData = {
        version: '1.0.0',
        exportedAt: new Date().toISOString(),
        alarms,
        settings: settingsData,
        history,
        timers,
        worldCities,
        extras,
      };
      
      const json = JSON.stringify(exportData, null, 2);
      const result = await saveToFile(json);
      
      if (result.downloaded) {
        showAlert('Export Complete', 'Backup downloaded as mornix-backup.json.');
      } else if (result.uri && (await Sharing.isAvailableAsync())) {
        await Sharing.shareAsync(result.uri, {
          mimeType: 'application/json',
          dialogTitle: 'Export Mornix Data',
        });
      } else if (result.uri) {
        showAlert('Export Complete', `Backup saved to:\n${result.uri}`);
      } else {
        throw new Error('No share target available');
      }
    } catch (e) {
      console.error('Export failed:', e);
      showAlert('Export Failed', 'Could not export data. Please try again.');
    }
  };

  const handleImportData = async () => {
    haptic('medium');
    try {
      const result = await DocumentPicker.getDocumentAsync({ 
        type: 'application/json',
        copyToCacheDirectory: true,
      });
      
      if (result.canceled || !result.assets?.[0]) return;
      
      const fileUri = result.assets[0].uri;
      const json = await FileSystem.readAsStringAsync(fileUri);
      const data = JSON.parse(json);
      
      if (!data.alarms || !Array.isArray(data.alarms)) {
        showAlert('Import Failed', 'Invalid backup file format.');
        return;
      }
      
      showAlert(
        'Import Data',
        `Import ${data.alarms.length} alarms and overwrite current data?`,
        [
          { text: 'Cancel', style: 'cancel' },
          { 
            text: 'Import', 
            onPress: async () => {
              await Promise.all([
                saveAlarms(data.alarms),
                data.settings && typeof data.settings === 'object' && !Array.isArray(data.settings)
                  ? saveSettings(data.settings)
                  : null,
                Array.isArray(data.history) ? saveHistory(data.history) : null,
                Array.isArray(data.timers) ? saveTimers(data.timers) : null,
                Array.isArray(data.worldCities) ? saveWorldCityIds(data.worldCities) : null,
              ]);
              if (data.extras && typeof data.extras === 'object' && !Array.isArray(data.extras)) {
                await Promise.all(
                  EXTRA_DATA_KEYS.map(async (key) => {
                    if (data.extras[key] !== undefined) {
                      await setItem(key, JSON.stringify(data.extras[key]));
                    }
                  })
                );
              }
              await reloadFromStorage?.();
              showAlert(
                'Import Complete',
                'Data imported and alarms re-synced successfully.'
              );
            }
          },
        ]
      );
    } catch (e) {
      console.error('Import failed:', e);
      showAlert('Import Failed', 'Could not import data. Please check the file and try again.');
    }
  };

  const saveToFile = async (content) => {
    // Web: trigger a browser download and report downloaded: true.
    if (typeof window !== 'undefined' && window.Blob && typeof document !== 'undefined') {
      const blob = new Blob([content], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'mornix-backup.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      return { downloaded: true, uri: null };
    }
    // Native: write a real file the share sheet can open.
    const fileName = `mornix-backup-${Date.now()}.json`;
    const fileUri = `${FileSystem.cacheDirectory}${fileName}`;
    await FileSystem.writeAsStringAsync(fileUri, content, {
      encoding: FileSystem.EncodingType.UTF8,
    });
    return { downloaded: false, uri: fileUri };
  };

  const activeThemeName = (THEMES[settings.themeId] || THEMES.obsidian).name;

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      <LinearGradient
        pointerEvents="none"
        colors={[`${theme.accent}1C`, 'transparent']}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 220 }}
      />
      {/* Borderless Floating Header */}
      <View
        style={[
          styles.header,
          { paddingTop: Math.max(insets.top, 12) + 10 },
        ]}
      >
        <Pressable
          onPress={() => router.back()}
          hitSlop={12}
          style={({ pressed }) => [styles.backBtn, { opacity: pressed ? 0.45 : 1 }]}
        >
          <Ionicons name="chevron-back" size={22} color={theme.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: theme.text }]}>Settings</Text>
        <View style={styles.backBtn} />
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom, 20) + 32 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Flagship App Status & Theme Hero Banner */}
        <View
          style={{
            borderRadius: 24,
            borderWidth: 1,
            borderColor: `${theme.accent}40`,
            backgroundColor: theme.card,
            paddingHorizontal: 18,
            paddingVertical: 16,
            marginBottom: 16,
            overflow: 'hidden',
            position: 'relative',
            flexDirection: 'row',
            alignItems: 'center',
            gap: 14,
          }}
        >
          <LinearGradient
            pointerEvents="none"
            colors={[`${theme.accent}26`, `${theme.secondary}0F`, 'transparent']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: 0,
              left: 22,
              right: 22,
              height: 1,
              backgroundColor: `${theme.text}24`,
            }}
          />
          <View
            style={{
              width: 48,
              height: 48,
              borderRadius: 15,
              backgroundColor: '#0B0E17',
              borderWidth: 1,
              borderColor: `${theme.accent}4D`,
              overflow: 'hidden',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Image
              source={require('../../assets/icon.png')}
              style={{ width: '100%', height: '100%' }}
              resizeMode="cover"
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: 'Ubuntu_700Bold', fontSize: 16, color: theme.text }}>
              Mornix <Text style={{ color: theme.accent }}>v1.0.0</Text>
            </Text>
            <Text style={{ fontFamily: 'Ubuntu_400Regular', fontSize: 12.5, color: theme.textSecondary, marginTop: 2 }}>
              {diag.scheduledCount} armed · {activeThemeName}
            </Text>
          </View>
          <View
            style={{
              paddingHorizontal: 10,
              paddingVertical: 5,
              borderRadius: 999,
              backgroundColor:
                diag.permissionStatus === 'granted' ? `${theme.success}22` : `${theme.secondary}22`,
              borderWidth: 1,
              borderColor:
                diag.permissionStatus === 'granted' ? `${theme.success}48` : `${theme.secondary}48`,
            }}
          >
            <Text
              style={{
                fontFamily: 'Ubuntu_700Bold',
                fontSize: 10,
                letterSpacing: 0.6,
                color: diag.permissionStatus === 'granted' ? theme.success : theme.secondary,
              }}
            >
              {diag.permissionStatus === 'granted' ? 'READY' : 'SETUP'}
            </Text>
          </View>
        </View>

        {/* Group 1: Background Reliability */}
        <Text style={[styles.groupLabel, { color: theme.textMuted, marginTop: 4 }]}>ALARM ENGINE</Text>
        <View style={[styles.groupCard, { backgroundColor: theme.card, borderColor: theme.cardBorder, overflow: 'hidden', position: 'relative' }]}>
          <LinearGradient
            pointerEvents="none"
            colors={['transparent', `${theme.text}2E`, 'transparent']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={{ position: 'absolute', top: 0, left: 18, right: 18, height: 1, zIndex: 2 }}
          />
          <View style={[styles.row, { borderBottomColor: theme.cardBorder }]}>
            <View
              style={{
                width: 32,
                height: 32,
                borderRadius: 10,
                backgroundColor: `${theme.success}1F`,
                borderWidth: 1,
                borderColor: `${theme.success}40`,
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 12,
              }}
            >
              <Ionicons name="shield-checkmark-outline" size={16} color={theme.success} />
            </View>
            <View style={styles.rowTextWrap}>
              <Text style={[styles.rowTitle, { color: theme.text }]}>Closed-App Alarms</Text>
              <Text style={[styles.rowSub, { color: theme.textMuted }]}>
                {diag.scheduledCount} triggers • {diag.permissionStatus}
              </Text>
            </View>
            {diag.permissionStatus !== 'granted' ? (
              <Pressable
                onPress={handleGrantPerms}
                hitSlop={8}
                style={({ pressed }) => [
                  styles.pillAction,
                  { borderColor: theme.accent, opacity: pressed ? 0.55 : 1 },
                ]}
              >
                <Text style={[styles.pillActionText, { color: theme.accent }]}>Allow</Text>
              </Pressable>
            ) : (
              <Ionicons name="checkmark" size={18} color={theme.success} />
            )}
          </View>

          <Pressable
            onPress={handleTestBackgroundAlarm}
            style={({ pressed }) => [
              styles.row,
              { borderBottomWidth: 0, opacity: pressed ? 0.6 : 1 },
            ]}
          >
            <View
              style={{
                width: 32,
                height: 32,
                borderRadius: 10,
                backgroundColor: `${theme.accent}1F`,
                borderWidth: 1,
                borderColor: `${theme.accent}40`,
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 12,
              }}
            >
              <Ionicons name="flash-outline" size={16} color={theme.accent} />
            </View>
            <View style={styles.rowTextWrap}>
              <Text style={[styles.rowTitle, { color: theme.text }]}>Test Alarm in 5 Seconds</Text>
              <Text style={[styles.rowSub, { color: theme.textMuted }]}>
                Verify ring when locked or closed
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={15} color={theme.textMuted} style={{ opacity: 0.6 }} />
          </Pressable>
        </View>

        {/* Group 2: Preferences */}
        <Text style={[styles.groupLabel, { color: theme.textMuted }]}>GENERAL</Text>
        <View style={[styles.groupCard, { backgroundColor: theme.card, borderColor: theme.cardBorder, overflow: 'hidden', position: 'relative' }]}>
          <LinearGradient
            pointerEvents="none"
            colors={['transparent', `${theme.text}2E`, 'transparent']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={{ position: 'absolute', top: 0, left: 18, right: 18, height: 1, zIndex: 2 }}
          />
          <Pressable
            onPress={() => setThemeModalOpen(true)}
            style={({ pressed }) => [
              styles.row,
              { borderBottomColor: theme.cardBorder, opacity: pressed ? 0.6 : 1 },
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 10,
                  backgroundColor: `${theme.accent}1F`,
                  borderWidth: 1,
                  borderColor: `${theme.accent}40`,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons name="color-palette-outline" size={16} color={theme.accent} />
              </View>
              <Text style={[styles.rowTitle, { color: theme.text }]}>Theme</Text>
            </View>
            <View style={styles.rowRight}>
              <View
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: 5,
                  backgroundColor: theme.accent,
                  borderWidth: 1,
                  borderColor: `${theme.text}33`,
                }}
              />
              <Text style={[styles.rowVal, { color: theme.textSecondary }]}>{activeThemeName}</Text>
              <Ionicons name="chevron-forward" size={15} color={theme.textMuted} style={{ opacity: 0.6 }} />
            </View>
          </Pressable>

          <View style={[styles.row, { borderBottomColor: theme.cardBorder }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 10,
                  backgroundColor: '#3B82F61F',
                  borderWidth: 1,
                  borderColor: '#3B82F640',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons name="time-outline" size={16} color="#3B82F6" />
              </View>
              <Text style={[styles.rowTitle, { color: theme.text }]}>24-Hour Clock</Text>
            </View>
            <GlowSwitch
              value={settings.use24Hour}
              onValueChange={() => updateSettings({ use24Hour: !settings.use24Hour })}
              theme={theme}
            />
          </View>

          <View style={[styles.row, { borderBottomColor: theme.cardBorder }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 10,
                  backgroundColor: `${theme.secondary}1F`,
                  borderWidth: 1,
                  borderColor: `${theme.secondary}40`,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons name="bed-outline" size={16} color={theme.secondary} />
              </View>
              <Text style={[styles.rowTitle, { color: theme.text }]}>3-Min Snooze on Stop</Text>
            </View>
            <GlowSwitch
              value={settings.snoozeOnStop !== false}
              onValueChange={() =>
                updateSettings({ snoozeOnStop: !(settings.snoozeOnStop !== false) })
              }
              theme={theme}
            />
          </View>

          <View style={[styles.row, { borderBottomColor: theme.cardBorder }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 10,
                  backgroundColor: '#8B5CF61F',
                  borderWidth: 1,
                  borderColor: '#8B5CF640',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons name="phone-portrait-outline" size={16} color="#8B5CF6" />
              </View>
              <Text style={[styles.rowTitle, { color: theme.text }]}>Haptic Feedback</Text>
            </View>
            <GlowSwitch
              value={settings.hapticsEnabled}
              onValueChange={() => updateSettings({ hapticsEnabled: !settings.hapticsEnabled })}
              theme={theme}
            />
          </View>

          <Pressable
            onPress={() => setSoundModalOpen(true)}
            style={({ pressed }) => [
              styles.row,
              { borderBottomColor: theme.cardBorder, opacity: pressed ? 0.6 : 1 },
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 10,
                  backgroundColor: '#10B9811F',
                  borderWidth: 1,
                  borderColor: '#10B98140',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons name="musical-notes-outline" size={16} color="#10B981" />
              </View>
              <Text style={[styles.rowTitle, { color: theme.text }]}>Default Ringtone</Text>
            </View>
            <View style={styles.rowRight}>
              <Text style={[styles.rowVal, { color: theme.textSecondary }]}>
                {getAlarmSound(settings.defaultSound).name}
              </Text>
              <Ionicons name="chevron-forward" size={15} color={theme.textMuted} style={{ opacity: 0.6 }} />
            </View>
          </Pressable>

          <View style={[styles.row, { borderBottomColor: theme.cardBorder }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 10,
                  backgroundColor: `${theme.accent}1F`,
                  borderWidth: 1,
                  borderColor: `${theme.accent}40`,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons name="hourglass-outline" size={16} color={theme.accent} />
              </View>
              <Text style={[styles.rowTitle, { color: theme.text }]}>Default Snooze</Text>
            </View>
            <View style={styles.segRow}>
              {[3, 5, 10, 15].map((m) => {
                const active = (settings.defaultSnooze || 3) === m;
                return (
                  <Pressable
                    key={m}
                    onPress={() => {
                      haptic('light');
                      updateSettings({ defaultSnooze: m });
                    }}
                    style={({ pressed }) => [
                      styles.segChip,
                      {
                        backgroundColor: active ? theme.accent : 'transparent',
                        borderColor: active ? theme.accent : theme.cardBorder,
                        opacity: pressed ? 0.6 : 1,
                      },
                    ]}
                  >
                    <Text style={[styles.segText, { color: active ? '#FFFFFF' : theme.textSecondary }]}>
                      {m}m
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={[styles.row, { borderBottomColor: theme.cardBorder }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 10,
                  backgroundColor: `${theme.secondary}1F`,
                  borderWidth: 1,
                  borderColor: `${theme.secondary}40`,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons name="volume-high-outline" size={16} color={theme.secondary} />
              </View>
              <Text style={[styles.rowTitle, { color: theme.text }]}>Default Volume Fade-In</Text>
            </View>
            <GlowSwitch
              value={settings.defaultCrescendo !== false}
              onValueChange={() =>
                updateSettings({ defaultCrescendo: !(settings.defaultCrescendo !== false) })
              }
              theme={theme}
            />
          </View>

          <View style={[styles.row, { borderBottomWidth: 0 }]}>
            <View style={styles.rowTextWrap}>
              <Text style={[styles.rowTitle, { color: theme.text }]}>Share Anonymous Diagnostics</Text>
              <Text style={[styles.rowSub, { color: theme.textMuted }]}>
                Optional crash reports & usage events. Off by default.
              </Text>
            </View>
            <GlowSwitch
              value={settings.analyticsEnabled === true}
              onValueChange={() =>
                updateSettings({ analyticsEnabled: !(settings.analyticsEnabled === true) })
              }
              theme={theme}
            />
          </View>
        </View>

        {/* Group 3: Extra Tools */}
        <Text style={[styles.groupLabel, { color: theme.textMuted }]}>TOOLS</Text>
        <View style={[styles.groupCard, { backgroundColor: theme.card, borderColor: theme.cardBorder, overflow: 'hidden', position: 'relative' }]}>
          <LinearGradient
            pointerEvents="none"
            colors={['transparent', `${theme.text}2E`, 'transparent']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={{ position: 'absolute', top: 0, left: 18, right: 18, height: 1, zIndex: 2 }}
          />
          <Pressable
            onPress={() => {
              haptic('light');
              router.push('/(tabs)/stopwatch');
            }}
            style={({ pressed }) => [
              styles.row,
              { borderBottomColor: theme.cardBorder, opacity: pressed ? 0.6 : 1 },
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
              <View style={[styles.toolBadge, { backgroundColor: `${theme.accent}1A` }]}>
                <Ionicons name="stopwatch-outline" size={17} color={theme.accent} />
              </View>
              <View style={styles.rowTextWrap}>
                <Text style={[styles.rowTitle, { color: theme.text }]}>Stopwatch</Text>
                <Text style={[styles.rowSub, { color: theme.textMuted }]}>
                  Chronograph with lap splits
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={15} color={theme.textMuted} style={{ opacity: 0.6 }} />
          </Pressable>

          <Pressable
            onPress={() => {
              haptic('light');
              router.push('/(tabs)/world');
            }}
            style={({ pressed }) => [
              styles.row,
              { borderBottomWidth: 0, opacity: pressed ? 0.6 : 1 },
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
              <View style={[styles.toolBadge, { backgroundColor: `${theme.secondary}1A` }]}>
                <Ionicons name="globe-outline" size={17} color={theme.secondary} />
              </View>
              <View style={styles.rowTextWrap}>
                <Text style={[styles.rowTitle, { color: theme.text }]}>World Clock</Text>
                <Text style={[styles.rowSub, { color: theme.textMuted }]}>
                  Time zones, scrubber & city weather
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={15} color={theme.textMuted} style={{ opacity: 0.6 }} />
          </Pressable>
        </View>

        {/* Group 4: History & Privacy */}
        <Text style={[styles.groupLabel, { color: theme.textMuted }]}>INFO & LOGS</Text>
        <View style={[styles.groupCard, { backgroundColor: theme.card, borderColor: theme.cardBorder, overflow: 'hidden', position: 'relative' }]}>
          <LinearGradient
            pointerEvents="none"
            colors={['transparent', `${theme.text}2E`, 'transparent']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={{ position: 'absolute', top: 0, left: 18, right: 18, height: 1, zIndex: 2 }}
          />
          <Pressable
            onPress={() => {
              haptic('light');
              router.push('/about');
            }}
            style={({ pressed }) => [
              styles.row,
              { borderBottomColor: theme.cardBorder, opacity: pressed ? 0.6 : 1 },
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
              <View style={[styles.toolBadge, { backgroundColor: `${theme.accent}1F`, borderWidth: 1, borderColor: `${theme.accent}44` }]}>
                <Ionicons name="sparkles-outline" size={16} color={theme.accent} />
              </View>
              <View style={styles.rowTextWrap}>
                <Text style={[styles.rowTitle, { color: theme.text }]}>About Mornix & Developer</Text>
                <Text style={[styles.rowSub, { color: theme.textMuted }]}>
                  Arnav Khari · Architecture & haptics
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={15} color={theme.textMuted} style={{ opacity: 0.6 }} />
          </Pressable>

          <Pressable
            onPress={() => setHistoryModalOpen(true)}
            style={({ pressed }) => [
              styles.row,
              { borderBottomColor: theme.cardBorder, opacity: pressed ? 0.6 : 1 },
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
              <View style={[styles.toolBadge, { backgroundColor: '#3B82F61F', borderWidth: 1, borderColor: '#3B82F640' }]}>
                <Ionicons name="analytics-outline" size={16} color="#3B82F6" />
              </View>
              <Text style={[styles.rowTitle, { color: theme.text }]}>Wake-Up History</Text>
            </View>
            <View style={styles.rowRight}>
              <Text style={[styles.rowVal, { color: theme.textMuted }]}>{history.length}</Text>
              <Ionicons name="chevron-forward" size={15} color={theme.textMuted} style={{ opacity: 0.6 }} />
            </View>
          </Pressable>

          <View style={[styles.row, { borderBottomWidth: 0 }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
              <View style={[styles.toolBadge, { backgroundColor: `${theme.success}1F`, borderWidth: 1, borderColor: `${theme.success}40` }]}>
                <Ionicons name="lock-closed-outline" size={16} color={theme.success} />
              </View>
              <View style={styles.rowTextWrap}>
                <Text style={[styles.rowTitle, { color: theme.text }]}>100% Offline & Private</Text>
                <Text style={[styles.rowSub, { color: theme.textMuted }]}>
                  Local-first, opt-in diagnostics, v1.0.0
                </Text>
              </View>
            </View>
            <Ionicons name="checkmark-circle" size={18} color={theme.success} />
          </View>
        </View>

        {/* Group 4: Data Management */}
        <Text style={[styles.groupLabel, { color: theme.textMuted }]}>DATA</Text>
        <View style={[styles.groupCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          <Pressable
            onPress={handleExportData}
            style={({ pressed }) => [
              styles.row,
              { borderBottomColor: theme.cardBorder, opacity: pressed ? 0.6 : 1 },
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
              <View style={[styles.toolBadge, { backgroundColor: `${theme.secondary}1F`, borderWidth: 1, borderColor: `${theme.secondary}40` }]}>
                <Ionicons name="download-outline" size={16} color={theme.secondary} />
              </View>
              <View style={styles.rowTextWrap}>
                <Text style={[styles.rowTitle, { color: theme.text }]}>Export All Data</Text>
                <Text style={[styles.rowSub, { color: theme.textMuted }]}>
                  Backup alarms, settings & timers to JSON
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={15} color={theme.textMuted} style={{ opacity: 0.6 }} />
          </Pressable>

          <Pressable
            onPress={handleImportData}
            style={({ pressed }) => [
              styles.row,
              { borderBottomColor: theme.cardBorder, opacity: pressed ? 0.6 : 1 },
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
              <View style={[styles.toolBadge, { backgroundColor: '#8B5CF61F', borderWidth: 1, borderColor: '#8B5CF640' }]}>
                <Ionicons name="push-outline" size={16} color="#8B5CF6" />
              </View>
              <View style={styles.rowTextWrap}>
                <Text style={[styles.rowTitle, { color: theme.text }]}>Import Data</Text>
                <Text style={[styles.rowSub, { color: theme.textMuted }]}>
                  Restore from a previous backup file
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={15} color={theme.textMuted} style={{ opacity: 0.6 }} />
          </Pressable>

          <Pressable
            onPress={() => {
              showAlert(
                'Reset All Data',
                'Delete all alarms, timers, wake history, and reset settings to defaults? This cannot be undone.',
                [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Reset Everything',
                    style: 'destructive',
                    onPress: async () => {
                      await resetAllData();
                      await refreshDiagnostics();
                      showAlert('Reset Complete', 'All app data has been cleared.');
                    },
                  },
                ]
              );
            }}
            style={({ pressed }) => [
              styles.row,
              { borderBottomWidth: 0, opacity: pressed ? 0.6 : 1 },
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
              <View style={[styles.toolBadge, { backgroundColor: `${theme.danger}1F`, borderWidth: 1, borderColor: `${theme.danger}44` }]}>
                <Ionicons name="trash-outline" size={16} color={theme.danger} />
              </View>
              <View style={styles.rowTextWrap}>
                <Text style={[styles.rowTitle, { color: theme.danger }]}>Reset All Data</Text>
                <Text style={[styles.rowSub, { color: theme.textMuted }]}>
                  Clear all alarms, history, timers & settings
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={15} color={theme.danger} style={{ opacity: 0.7 }} />
          </Pressable>
        </View>

        {/* Group 5: Legal */}
        <Text style={[styles.groupLabel, { color: theme.textMuted }]}>LEGAL</Text>
        <View style={[styles.groupCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          <Pressable
            onPress={() => router.push('/privacy-policy')}
            style={({ pressed }) => [
              styles.row,
              { borderBottomColor: theme.cardBorder, opacity: pressed ? 0.6 : 1 },
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
              <View style={[styles.toolBadge, { backgroundColor: `${theme.textMuted}1A`, borderWidth: 1, borderColor: `${theme.textMuted}33` }]}>
                <Ionicons name="document-text-outline" size={16} color={theme.textSecondary} />
              </View>
              <Text style={[styles.rowTitle, { color: theme.text }]}>Privacy Policy</Text>
            </View>
            <Ionicons name="chevron-forward" size={15} color={theme.textMuted} style={{ opacity: 0.6 }} />
          </Pressable>

          <Pressable
            onPress={() => router.push('/terms-of-service')}
            style={({ pressed }) => [
              styles.row,
              { borderBottomWidth: 0, opacity: pressed ? 0.6 : 1 },
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
              <View style={[styles.toolBadge, { backgroundColor: `${theme.textMuted}1A`, borderWidth: 1, borderColor: `${theme.textMuted}33` }]}>
                <Ionicons name="shield-outline" size={16} color={theme.textSecondary} />
              </View>
              <Text style={[styles.rowTitle, { color: theme.text }]}>Terms of Service</Text>
            </View>
            <Ionicons name="chevron-forward" size={15} color={theme.textMuted} style={{ opacity: 0.6 }} />
          </Pressable>
        </View>
      </ScrollView>

      {/* Theme Picker Modal */}
      {themeModalOpen && (
      <Modal
        visible
        transparent
        animationType="fade"
        onRequestClose={() => setThemeModalOpen(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setThemeModalOpen(false)}>
          <Pressable
            onPress={() => {}}
            style={[
              styles.sheet,
              { backgroundColor: theme.bgSecondary, borderColor: theme.cardBorder },
            ]}
          >
            <View style={[styles.dragHandle, { backgroundColor: theme.cardBorder }]} />
            <Text style={[styles.sheetTitle, { color: theme.text }]}>Theme</Text>
            {THEME_LIST.map((t) => {
              const active = settings.themeId === t.id;
              return (
                <Pressable
                  key={t.id}
                  onPress={() => {
                    haptic('medium');
                    updateSettings({ themeId: t.id });
                    setThemeModalOpen(false);
                  }}
                  style={({ pressed }) => [
                    styles.themeRow,
                    {
                      backgroundColor: active ? theme.card : 'transparent',
                      borderColor: active ? theme.cardBorder : 'transparent',
                      opacity: pressed ? 0.6 : 1,
                    },
                  ]}
                >
                  <View style={styles.swatchRow}>
                    <View
                      style={[
                        styles.swatch,
                        { backgroundColor: t.bg, borderColor: theme.cardBorder },
                      ]}
                    />
                    <View
                      style={[
                        styles.swatch,
                        styles.swatchOverlap,
                        { backgroundColor: t.accent, borderColor: theme.bgSecondary },
                      ]}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.rowTitle, { color: theme.text }]}>{t.name}</Text>
                    <Text style={[styles.rowSub, { color: theme.textMuted }]}>{t.description}</Text>
                  </View>
                  {active && <Ionicons name="checkmark" size={18} color={theme.accent} />}
                </Pressable>
              );
            })}
          </Pressable>
        </Pressable>
      </Modal>
      )}

      {/* Default Ringtone Picker Modal */}
      {soundModalOpen && (
      <Modal
        visible
        transparent
        animationType="fade"
        onRequestClose={() => setSoundModalOpen(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setSoundModalOpen(false)}>
          <Pressable
            onPress={() => {}}
            style={[
              styles.tallSheet,
              { backgroundColor: theme.bgSecondary, borderColor: theme.cardBorder },
            ]}
          >
            <View style={[styles.dragHandle, { backgroundColor: theme.cardBorder }]} />
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: theme.text, marginBottom: 0 }]}>
                Default Ringtone
              </Text>
              <Pressable
                onPress={() => setSoundModalOpen(false)}
                hitSlop={10}
                style={({ pressed }) => ({ opacity: pressed ? 0.45 : 0.7 })}
              >
                <Ionicons name="close" size={20} color={theme.textSecondary} />
              </Pressable>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.histList}>
              {ALARM_SOUNDS.map((s) => {
                const active = (settings.defaultSound || 'morning_clock') === s.id;
                return (
                  <Pressable
                    key={s.id}
                    onPress={() => {
                      haptic('light');
                      updateSettings({ defaultSound: s.id });
                      setSoundModalOpen(false);
                    }}
                    style={({ pressed }) => [
                      styles.themeRow,
                      {
                        backgroundColor: active ? theme.card : 'transparent',
                        borderColor: active ? theme.cardBorder : 'transparent',
                        opacity: pressed ? 0.6 : 1,
                      },
                    ]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.rowTitle, { color: theme.text }]}>{s.name}</Text>
                      <Text style={[styles.rowSub, { color: theme.textMuted }]}>
                        {s.tag} • {s.intensity}
                      </Text>
                    </View>
                    {active && <Ionicons name="checkmark" size={18} color={theme.accent} />}
                  </Pressable>
                );
              })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
      )}

      {/* Wake History Modal */}
      {historyModalOpen && (
      <Modal
        visible
        transparent
        animationType="fade"
        onRequestClose={() => setHistoryModalOpen(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setHistoryModalOpen(false)}>
          <Pressable
            onPress={() => {}}
            style={[
              styles.tallSheet,
              { backgroundColor: theme.bgSecondary, borderColor: theme.cardBorder },
            ]}
          >
            <View style={[styles.dragHandle, { backgroundColor: theme.cardBorder }]} />
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: theme.text, marginBottom: 0 }]}>
                Wake-Up History
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                {history.length > 0 && (
                  <Pressable
                    onPress={() => {
                      showAlert('Clear History', 'Remove all wake-up history logs?', [
                        { text: 'Cancel', style: 'cancel' },
                        { text: 'Clear', style: 'destructive', onPress: clearHistory },
                      ]);
                    }}
                    hitSlop={8}
                    style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1 })}
                  >
                    <Text style={{ fontFamily: 'Ubuntu_500Medium', fontSize: 13, color: theme.danger }}>
                      Clear
                    </Text>
                  </Pressable>
                )}
                <Pressable
                  onPress={() => setHistoryModalOpen(false)}
                  hitSlop={10}
                  style={({ pressed }) => ({ opacity: pressed ? 0.45 : 0.7 })}
                >
                  <Ionicons name="close" size={20} color={theme.textSecondary} />
                </Pressable>
              </View>
            </View>
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.histList}
            >
              {history.length === 0 ? (
                <Text style={[styles.emptyHistText, { color: theme.textMuted }]}>
                  No dismissed alarms recorded yet.
                </Text>
              ) : (
                history.map((h, index) => (
                  <View
                    key={h.id}
                    style={[
                      styles.histRow,
                      {
                        borderBottomWidth:
                          index === history.length - 1 ? 0 : StyleSheet.hairlineWidth,
                        borderBottomColor: theme.cardBorder,
                      },
                    ]}
                  >
                    <View style={styles.rowTextWrap}>
                      <Text style={[styles.rowTitle, { color: theme.text }]}>{h.label}</Text>
                      <Text style={[styles.rowSub, { color: theme.textMuted }]}>
                        {new Date(h.dismissedAt).toLocaleString()}
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.histStatus,
                        { color: h.onTime ? theme.success : theme.secondary },
                      ]}
                    >
                      {h.onTime ? 'On Time' : `${h.snoozeCount}x Snoozed`}
                    </Text>
                  </View>
                ))
              )}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
      )}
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
    paddingBottom: 14,
  },
  backBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 16,
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 4,
  },
  groupLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
    letterSpacing: 0.8,
    marginTop: 20,
    marginBottom: 8,
    marginLeft: 4,
    opacity: 0.7,
  },
  groupCard: {
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 16,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowTextWrap: {
    flex: 1,
    paddingRight: 12,
  },
  rowTitle: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 14,
  },
  rowSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    marginTop: 2,
    opacity: 0.75,
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  rowVal: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
  },
  pillAction: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  pillActionText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 34,
    gap: 4,
  },
  tallSheet: {
    height: '68%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 12,
  },
  dragHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 12,
    opacity: 0.6,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  sheetTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 17,
    marginBottom: 10,
  },
  themeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'transparent',
  },
  swatchRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  swatch: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1,
  },
  swatchOverlap: {
    marginLeft: -6,
  },
  histList: {
    paddingHorizontal: 20,
    paddingBottom: 32,
  },
  histRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  histStatus: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
  },
  emptyHistText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    textAlign: 'center',
    paddingVertical: 28,
    opacity: 0.75,
  },
  segRow: {
    flexDirection: 'row',
    gap: 6,
  },
  segChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
  },
  segText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
  },
  toolBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});