import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Modal,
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
import { THEMES, THEME_LIST } from '../constants/themes';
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
  '@bydrop_custom_sounds_v1',
  '@bydrop_qr_codes_v1',
  '@bydrop_barcodes_v1',
  '@bydrop_nfc_tags_v1',
];

export default function SettingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { alarms, settings, history, theme, haptic, updateSettings } = useAlarmStore();

  const [diag, setDiag] = useState({
    permissionStatus: 'checking',
    scheduledCount: 0,
    isExpoGo: false,
  });
  const [themeModalOpen, setThemeModalOpen] = useState(false);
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
      Alert.alert(
        '5-Second Alarm Test Armed',
        'Lock your screen or close the app now — the alarm notification will fire in 5 seconds.'
      );
    } else {
      Alert.alert('Permission Needed', 'Please allow notifications first.');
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
        version: '2.1.0',
        exportedAt: new Date().toISOString(),
        alarms,
        settings: settingsData,
        history,
        timers,
        worldCities,
        extras,
      };
      
      const json = JSON.stringify(exportData, null, 2);
      const uri = await saveToFile(json);
      
      if (uri && (await Sharing.isAvailableAsync())) {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/json',
          dialogTitle: 'Export ByDrop Alarm Data',
        });
      } else if (uri) {
        Alert.alert('Export Complete', `Backup saved to:\n${uri}`);
      } else {
        throw new Error('No share target available');
      }
    } catch (e) {
      console.error('Export failed:', e);
      Alert.alert('Export Failed', 'Could not export data. Please try again.');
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
        Alert.alert('Import Failed', 'Invalid backup file format.');
        return;
      }
      
      Alert.alert(
        'Import Data',
        `Import ${data.alarms.length} alarms and overwrite current data?`,
        [
          { text: 'Cancel', style: 'cancel' },
          { 
            text: 'Import', 
            onPress: async () => {
              await Promise.all([
                saveAlarms(data.alarms),
                data.settings && saveSettings(data.settings),
                data.history && saveHistory(data.history),
                data.timers && saveTimers(data.timers),
                data.worldCities && saveWorldCityIds(data.worldCities),
              ]);
              if (data.extras && typeof data.extras === 'object') {
                await Promise.all(
                  EXTRA_DATA_KEYS.map(async (key) => {
                    if (data.extras[key] !== undefined) {
                      await setItem(key, JSON.stringify(data.extras[key]));
                    }
                  })
                );
              }
              Alert.alert(
                'Import Complete',
                'Data imported successfully. Restart the app to see all changes.'
              );
            }
          },
        ]
      );
    } catch (e) {
      console.error('Import failed:', e);
      Alert.alert('Import Failed', 'Could not import data. Please check the file and try again.');
    }
  };

  const saveToFile = async (content) => {
    // Web: trigger a browser download and report no share URI.
    if (typeof window !== 'undefined' && window.Blob && typeof document !== 'undefined') {
      const blob = new Blob([content], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'bydrop-alarm-backup.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      return null;
    }
    // Native: write a real file the share sheet can open.
    const fileName = `bydrop-alarm-backup-${Date.now()}.json`;
    const fileUri = `${FileSystem.cacheDirectory}${fileName}`;
    await FileSystem.writeAsStringAsync(fileUri, content, {
      encoding: FileSystem.EncodingType.UTF8,
    });
    return fileUri;
  };

  const activeThemeName = (THEMES[settings.themeId] || THEMES.obsidian).name;

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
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
        {/* Group 1: Background Reliability */}
        <Text style={[styles.groupLabel, { color: theme.textMuted, marginTop: 4 }]}>ALARM ENGINE</Text>
        <View style={[styles.groupCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          <View style={[styles.row, { borderBottomColor: theme.cardBorder }]}>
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
            <View style={styles.rowTextWrap}>
              <Text style={[styles.rowTitle, { color: theme.text }]}>Test Alarm in 5 Seconds</Text>
              <Text style={[styles.rowSub, { color: theme.textMuted }]}>
                Verify ring when locked or closed
              </Text>
            </View>
            <Ionicons name="flash-outline" size={17} color={theme.accent} />
          </Pressable>
        </View>

        {/* Group 2: Preferences */}
        <Text style={[styles.groupLabel, { color: theme.textMuted }]}>GENERAL</Text>
        <View style={[styles.groupCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          <Pressable
            onPress={() => setThemeModalOpen(true)}
            style={({ pressed }) => [
              styles.row,
              { borderBottomColor: theme.cardBorder, opacity: pressed ? 0.6 : 1 },
            ]}
          >
            <Text style={[styles.rowTitle, { color: theme.text }]}>Theme</Text>
            <View style={styles.rowRight}>
              <Text style={[styles.rowVal, { color: theme.textSecondary }]}>{activeThemeName}</Text>
              <Ionicons name="chevron-forward" size={15} color={theme.textMuted} style={{ opacity: 0.6 }} />
            </View>
          </Pressable>

          <View style={[styles.row, { borderBottomColor: theme.cardBorder }]}>
            <Text style={[styles.rowTitle, { color: theme.text }]}>24-Hour Clock</Text>
            <GlowSwitch
              value={settings.use24Hour}
              onValueChange={() => updateSettings({ use24Hour: !settings.use24Hour })}
              theme={theme}
            />
          </View>

          <View style={[styles.row, { borderBottomColor: theme.cardBorder }]}>
            <Text style={[styles.rowTitle, { color: theme.text }]}>3-Min Snooze on Stop</Text>
            <GlowSwitch
              value={settings.snoozeOnStop !== false}
              onValueChange={() =>
                updateSettings({ snoozeOnStop: !(settings.snoozeOnStop !== false) })
              }
              theme={theme}
            />
          </View>

          <View style={[styles.row, { borderBottomColor: theme.cardBorder }]}>
            <Text style={[styles.rowTitle, { color: theme.text }]}>Haptic Feedback</Text>
            <GlowSwitch
              value={settings.hapticsEnabled}
              onValueChange={() => updateSettings({ hapticsEnabled: !settings.hapticsEnabled })}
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

        {/* Group 3: History & Privacy */}
        <Text style={[styles.groupLabel, { color: theme.textMuted }]}>INFO & LOGS</Text>
        <View style={[styles.groupCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          <Pressable
            onPress={() => setHistoryModalOpen(true)}
            style={({ pressed }) => [
              styles.row,
              { borderBottomColor: theme.cardBorder, opacity: pressed ? 0.6 : 1 },
            ]}
          >
            <Text style={[styles.rowTitle, { color: theme.text }]}>Wake-Up History</Text>
            <View style={styles.rowRight}>
              <Text style={[styles.rowVal, { color: theme.textMuted }]}>{history.length}</Text>
              <Ionicons name="chevron-forward" size={15} color={theme.textMuted} style={{ opacity: 0.6 }} />
            </View>
          </Pressable>

          <View style={[styles.row, { borderBottomWidth: 0 }]}>
            <View style={styles.rowTextWrap}>
              <Text style={[styles.rowTitle, { color: theme.text }]}>100% Offline & Private</Text>
              <Text style={[styles.rowSub, { color: theme.textMuted }]}>
                Local-first, opt-in diagnostics, v2.0.0
              </Text>
            </View>
            <Ionicons name="lock-closed-outline" size={16} color={theme.textMuted} style={{ opacity: 0.6 }} />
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
            <View style={styles.rowTextWrap}>
              <Text style={[styles.rowTitle, { color: theme.text }]}>Export All Data</Text>
              <Text style={[styles.rowSub, { color: theme.textMuted }]}>
                Backup alarms, settings & timers to JSON
              </Text>
            </View>
            <Ionicons name="download-outline" size={17} color={theme.textSecondary} />
          </Pressable>

          <Pressable
            onPress={handleImportData}
            style={({ pressed }) => [
              styles.row,
              { borderBottomWidth: 0, opacity: pressed ? 0.6 : 1 },
            ]}
          >
            <View style={styles.rowTextWrap}>
              <Text style={[styles.rowTitle, { color: theme.text }]}>Import Data</Text>
              <Text style={[styles.rowSub, { color: theme.textMuted }]}>
                Restore from a previous backup file
              </Text>
            </View>
            <Ionicons name="push-outline" size={17} color={theme.textSecondary} />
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
            <Text style={[styles.rowTitle, { color: theme.text }]}>Privacy Policy</Text>
            <Ionicons name="chevron-forward" size={15} color={theme.textMuted} style={{ opacity: 0.6 }} />
          </Pressable>

          <Pressable
            onPress={() => router.push('/terms-of-service')}
            style={({ pressed }) => [
              styles.row,
              { borderBottomWidth: 0, opacity: pressed ? 0.6 : 1 },
            ]}
          >
            <Text style={[styles.rowTitle, { color: theme.text }]}>Terms of Service</Text>
            <Ionicons name="chevron-forward" size={15} color={theme.textMuted} style={{ opacity: 0.6 }} />
          </Pressable>
        </View>
      </ScrollView>

      {/* Theme Picker Modal */}
      <Modal
        visible={themeModalOpen}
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

      {/* Wake History Modal */}
      <Modal
        visible={historyModalOpen}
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
              <Pressable
                onPress={() => setHistoryModalOpen(false)}
                hitSlop={10}
                style={({ pressed }) => ({ opacity: pressed ? 0.45 : 0.7 })}
              >
                <Ionicons name="close" size={20} color={theme.textSecondary} />
              </Pressable>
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
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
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
});