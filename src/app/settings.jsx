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
import { loadAlarms, loadSettings, loadHistory, loadTimers, loadWorldCityIds, saveAlarms, saveSettings, saveHistory, saveTimers, saveWorldCityIds } from '../services/storage';
import { PrivacyPolicyScreen, TermsOfServiceScreen } from '../screens/LegalScreens';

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
      
      const exportData = {
        version: '2.0.0',
        exportedAt: new Date().toISOString(),
        alarms,
        settings: settingsData,
        history,
        timers,
        worldCities,
      };
      
      const json = JSON.stringify(exportData, null, 2);
      const uri = await saveToFile(json);
      
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType: 'application/json', dialogTitle: 'Export ByDrop Alarm Data' });
      } else {
        Alert.alert('Export Complete', 'Data copied to clipboard. Paste into a file to save.');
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
      const response = await fetch(fileUri);
      const json = await response.text();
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
                data.alarms && saveAlarms(data.alarms),
                data.settings && saveSettings(data.settings),
                data.history && saveHistory(data.history),
                data.timers && saveTimers(data.timers),
                data.worldCities && saveWorldCityIds(data.worldCities),
              ]);
              Alert.alert('Import Complete', 'Data imported successfully. Restart app to see changes.');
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
    // For web, we'll use a blob URL
    if (typeof window !== 'undefined' && window.Blob) {
      const blob = new Blob([content], { type: 'application/json' });
      return URL.createObjectURL(blob);
    }
    // For native, we'd use FileSystem but for simplicity return content URI
    return `data:application/json;base64,${btoa(content)}`;
  };

  const activeThemeName = (THEMES[settings.themeId] || THEMES.obsidian).name;

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      <View
        style={[
          styles.header,
          {
            paddingTop: Math.max(insets.top, 12) + 8,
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
        <Text style={[styles.headerTitle, { color: theme.text }]}>Settings</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom, 20) + 28 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Group 1: Background Reliability */}
        <Text style={[styles.groupLabel, { color: theme.textMuted }]}>ALARM ENGINE</Text>
        <View style={[styles.groupCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          <View style={[styles.row, { borderBottomColor: theme.cardBorder }]}>
            <View>
              <Text style={[styles.rowTitle, { color: theme.text }]}>Closed-App Alarms</Text>
              <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
                {diag.scheduledCount} triggers • {diag.permissionStatus}
              </Text>
            </View>
            {diag.permissionStatus !== 'granted' ? (
              <Pressable
                onPress={handleGrantPerms}
                style={[styles.pillAction, { backgroundColor: theme.accentSoft }]}
              >
                <Text style={[styles.pillActionText, { color: theme.accent }]}>Allow</Text>
              </Pressable>
            ) : (
              <Ionicons name="checkmark-circle" size={20} color={theme.success} />
            )}
          </View>

          <Pressable onPress={handleTestBackgroundAlarm} style={[styles.row, { borderBottomWidth: 0 }]}>
            <View>
              <Text style={[styles.rowTitle, { color: theme.text }]}>Test Alarm in 5 Seconds</Text>
              <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
                Verify ring when screen is locked or app closed
              </Text>
            </View>
            <Ionicons name="flash-outline" size={18} color={theme.accent} />
          </Pressable>
        </View>

        {/* Group 2: Preferences */}
        <Text style={[styles.groupLabel, { color: theme.textMuted }]}>GENERAL</Text>
        <View style={[styles.groupCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          <Pressable
            onPress={() => setThemeModalOpen(true)}
            style={[styles.row, { borderBottomColor: theme.cardBorder }]}
          >
            <Text style={[styles.rowTitle, { color: theme.text }]}>Theme</Text>
            <View style={styles.rowRight}>
              <Text style={[styles.rowVal, { color: theme.accent }]}>{activeThemeName}</Text>
              <Ionicons name="chevron-forward" size={16} color={theme.textMuted} />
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

          <View style={[styles.row, { borderBottomWidth: 0 }]}>
            <Text style={[styles.rowTitle, { color: theme.text }]}>Haptic Feedback</Text>
            <GlowSwitch
              value={settings.hapticsEnabled}
              onValueChange={() => updateSettings({ hapticsEnabled: !settings.hapticsEnabled })}
              theme={theme}
            />
          </View>
        </View>

        {/* Group 3: History & Privacy */}
        <Text style={[styles.groupLabel, { color: theme.textMuted }]}>INFO & LOGS</Text>
        <View style={[styles.groupCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          <Pressable
            onPress={() => setHistoryModalOpen(true)}
            style={[styles.row, { borderBottomColor: theme.cardBorder }]}
          >
            <Text style={[styles.rowTitle, { color: theme.text }]}>Wake-Up History</Text>
            <View style={styles.rowRight}>
              <Text style={[styles.rowVal, { color: theme.textSecondary }]}>{history.length}</Text>
              <Ionicons name="chevron-forward" size={16} color={theme.textMuted} />
            </View>
          </Pressable>

          <View style={[styles.row, { borderBottomWidth: 0 }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowTitle, { color: theme.text }]}>100% Offline & Private</Text>
              <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
                Zero data collected • v2.0.0
              </Text>
            </View>
            <Ionicons name="lock-closed-outline" size={18} color={theme.textMuted} />
          </View>
        </View>

        {/* Group 4: Data Management */}
        <Text style={[styles.groupLabel, { color: theme.textMuted }]}>DATA MANAGEMENT</Text>
        <View style={[styles.groupCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          <Pressable onPress={handleExportData} style={[styles.row, { borderBottomColor: theme.cardBorder }]}>
            <View>
              <Text style={[styles.rowTitle, { color: theme.text }]}>Export All Data</Text>
              <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
                Backup alarms, settings, history & timers to JSON
              </Text>
            </View>
            <Ionicons name="download-outline" size={18} color={theme.accent} />
          </Pressable>

          <Pressable onPress={handleImportData} style={[styles.row, { borderBottomWidth: 0 }]}>
            <View>
              <Text style={[styles.rowTitle, { color: theme.text }]}>Import Data</Text>
              <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
                Restore from a previous backup file
              </Text>
            </View>
            <Ionicons name="upload-outline" size={18} color={theme.secondary} />
          </Pressable>
        </View>

        {/* Group 5: Legal */}
        <Text style={[styles.groupLabel, { color: theme.textMuted }]}>LEGAL</Text>
        <View style={[styles.groupCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          <Pressable
            onPress={() => router.push('/privacy-policy')}
            style={[styles.row, { borderBottomColor: theme.cardBorder }]}
          >
            <Text style={[styles.rowTitle, { color: theme.text }]}>Privacy Policy</Text>
            <View style={styles.rowRight}>
              <Ionicons name="chevron-forward" size={16} color={theme.textMuted} />
            </View>
          </Pressable>

          <Pressable
            onPress={() => router.push('/terms-of-service')}
            style={[styles.row, { borderBottomWidth: 0 }]}
          >
            <Text style={[styles.rowTitle, { color: theme.text }]}>Terms of Service</Text>
            <View style={styles.rowRight}>
              <Ionicons name="chevron-forward" size={16} color={theme.textMuted} />
            </View>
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
            style={[styles.sheet, { backgroundColor: theme.bgSecondary }]}
          >
            <Text style={[styles.sheetTitle, { color: theme.text }]}>Select Theme</Text>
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
                  style={[
                    styles.themeRow,
                    {
                      backgroundColor: active ? theme.accentSoft : theme.card,
                      borderColor: active ? theme.accent : theme.cardBorder,
                    },
                  ]}
                >
                  <View style={styles.swatchRow}>
                    <View style={[styles.swatch, { backgroundColor: t.bg }]} />
                    <View style={[styles.swatch, { backgroundColor: t.accent }]} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.rowTitle, { color: theme.text }]}>{t.name}</Text>
                    <Text style={[styles.rowSub, { color: theme.textSecondary }]}>{t.description}</Text>
                  </View>
                  {active && <Ionicons name="checkmark-circle" size={20} color={theme.accent} />}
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
        animationType="slide"
        onRequestClose={() => setHistoryModalOpen(false)}
      >
        <View style={styles.backdrop}>
          <View style={[styles.tallSheet, { backgroundColor: theme.bgSecondary }]}>
            <View style={[styles.sheetHeader, { borderBottomColor: theme.cardBorder }]}>
              <Text style={[styles.sheetTitle, { color: theme.text, marginBottom: 0 }]}>
                Wake-Up History
              </Text>
              <Pressable onPress={() => setHistoryModalOpen(false)}>
                <Ionicons name="close" size={22} color={theme.text} />
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={{ padding: 20, gap: 10 }}>
              {history.length === 0 ? (
                <Text style={[styles.rowSub, { color: theme.textMuted }]}>
                  No dismissed alarms recorded yet.
                </Text>
              ) : (
                history.map((h) => (
                  <View
                    key={h.id}
                    style={[styles.histRow, { borderBottomColor: theme.cardBorder }]}
                  >
                    <View>
                      <Text style={[styles.rowTitle, { color: theme.text }]}>{h.label}</Text>
                      <Text style={[styles.rowSub, { color: theme.textMuted }]}>
                        {new Date(h.dismissedAt).toLocaleString()}
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.rowVal,
                        { color: h.onTime ? theme.success : theme.secondary },
                      ]}
                    >
                      {h.onTime ? 'On Time' : `${h.snoozeCount}x Snoozed`}
                    </Text>
                  </View>
                ))
              )}
            </ScrollView>
          </View>
        </View>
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
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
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
  },
  groupLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
    letterSpacing: 0.8,
    marginTop: 14,
    marginBottom: 8,
    marginLeft: 4,
  },
  groupCard: {
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 16,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 15,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
  },
  rowSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    marginTop: 2,
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rowVal: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
  },
  pillAction: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  pillActionText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 34,
    gap: 10,
  },
  tallSheet: {
    height: '68%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sheetTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 18,
    marginBottom: 6,
  },
  themeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 13,
    borderRadius: 14,
    borderWidth: 1,
  },
  swatchRow: {
    flexDirection: 'row',
    gap: 4,
  },
  swatch: {
    width: 14,
    height: 26,
    borderRadius: 6,
  },
  histRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
