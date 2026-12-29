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
import { useTranslation } from '../hooks/useTranslation';
import { showAlert } from '../components/AppAlert';
import { showToast } from '../components/Toast';
import GlowSwitch from '../components/GlowSwitch';
import ReliabilityWizard from '../components/ReliabilityWizard';
import OnboardingFlow from '../components/OnboardingFlow';
import AsyncStorage from '@react-native-async-storage/async-storage';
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

const ONBOARDING_KEY = '@mornix_onboarding_complete_v1';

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
  const { t, lang, setLanguage, languages } = useTranslation();

  const [diag, setDiag] = useState({
    permissionStatus: 'checking',
    scheduledCount: 0,
    isExpoGo: false,
  });
  const [themeModalOpen, setThemeModalOpen] = useState(false);
  const [languageModalOpen, setLanguageModalOpen] = useState(false);
  const [soundModalOpen, setSoundModalOpen] = useState(false);
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);

  const clearOnboardingFlag = useCallback(async () => {
    try {
      await AsyncStorage.removeItem(ONBOARDING_KEY);
    } catch {
      await setItem(ONBOARDING_KEY, '');
    }
  }, []);

  const handleReplayOnboarding = useCallback(() => {
    haptic('medium');
    setShowOnboarding(true);
  }, [haptic]);

  const refreshDiagnostics = useCallback(async () => {
    const info = await getSchedulerDiagnostics();
    setDiag(info);
  }, []);

  const handleResetAllData = useCallback(() => {
    haptic('warning');
    showAlert(
      t('settings.resetAllData', 'Reset All Data'),
      'Delete all alarms, timers, wake history, and reset settings to defaults? This cannot be undone.',
      [
        { text: t('common.cancel', 'Cancel'), style: 'cancel' },
        {
          text: t('settings.resetAllData', 'Reset All Data'),
          style: 'destructive',
          onPress: async () => {
            await resetAllData();
            await clearOnboardingFlag();
            await refreshDiagnostics();
            showToast('All data cleared — fresh start ready', 'success', 2600);
          },
        },
      ]
    );
  }, [haptic, resetAllData, clearOnboardingFlag, refreshDiagnostics, t]);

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
        version: '1.0.2',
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
        t('settings.importData', 'Import Data'),
        `Import ${data.alarms.length} alarms and overwrite current data?`,
        [
          { text: t('common.cancel', 'Cancel'), style: 'cancel' },
          { 
            text: t('settings.importData', 'Import Data'), 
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
  const activeLanguage = languages.find((l) => l.code === lang) || languages[0];
  const isDark = theme.isDark !== false;
  const rimColors = isDark
    ? ['transparent', 'rgba(255,255,255,0.34)', 'rgba(255,255,255,0.12)', 'transparent']
    : ['transparent', 'rgba(255,255,255,0.96)', 'rgba(255,255,255,0.58)', 'transparent'];
  const frostSheen = isDark
    ? ['rgba(255,255,255,0.08)', 'rgba(255,255,255,0.02)', 'rgba(255,255,255,0.00)']
    : ['rgba(255,255,255,0.78)', 'rgba(255,255,255,0.28)', 'rgba(255,255,255,0.04)'];
  const groupBorder = isDark ? 'rgba(196,216,255,0.16)' : 'rgba(15,23,42,0.08)';
  const rowDivider = isDark ? 'rgba(255,255,255,0.09)' : 'rgba(15,23,42,0.07)';
  const pillTrackBg = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.05)';
  const pillTrackBorder = isDark ? 'rgba(210,226,255,0.16)' : 'rgba(255,255,255,0.88)';
  const sheetBg = theme.bgSecondary || theme.card;
  const sheetRimColors = isDark
    ? ['transparent', 'rgba(255,255,255,0.38)', 'rgba(255,255,255,0.12)', 'transparent']
    : ['transparent', 'rgba(255,255,255,0.98)', 'rgba(255,255,255,0.6)', 'transparent'];

  const renderGroupShell = () => (
    <>
      <LinearGradient
        pointerEvents="none"
        colors={frostSheen}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient
        pointerEvents="none"
        colors={rimColors}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={styles.groupTopRim}
      />
    </>
  );

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      <LinearGradient
        pointerEvents="none"
        colors={[`${theme.accent}22`, `${theme.secondary}0D`, 'transparent']}
        start={{ x: 0.15, y: 0 }}
        end={{ x: 0.85, y: 1 }}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 280 }}
      />
      <View
        pointerEvents="none"
        style={[
          styles.ambientOrb,
          {
            top: -80,
            right: -65,
            width: 240,
            height: 240,
            borderRadius: 120,
            backgroundColor: theme.accentGradEnd || theme.accent,
            opacity: isDark ? 0.11 : 0.07,
          },
        ]}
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
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={({ pressed }) => [
            styles.backBtn,
            {
              backgroundColor: isDark ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.72)',
              borderColor: isDark ? 'rgba(255,255,255,0.16)' : 'rgba(15,23,42,0.08)',
              opacity: pressed ? 0.55 : 1,
            },
          ]}
        >
          <Ionicons name="chevron-back" size={20} color={theme.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: theme.text }]}>
          {t('settings.title', 'Settings')}
        </Text>
        <View style={styles.headerSpacer} />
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
          style={[
            styles.heroBanner,
            {
              borderColor: isDark ? `${theme.accent}4D` : `${theme.accent}35`,
              backgroundColor: theme.card,
              shadowColor: theme.accent,
              shadowOpacity: isDark ? 0.24 : 0.12,
              shadowRadius: 20,
              shadowOffset: { width: 0, height: 8 },
              elevation: 5,
            },
          ]}
        >
          <LinearGradient
            pointerEvents="none"
            colors={
              isDark
                ? [`${theme.accent}2C`, `${theme.secondary}12`, 'rgba(255,255,255,0.02)']
                : [`${theme.accent}18`, `${theme.secondary}0C`, 'rgba(255,255,255,0.68)']
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <LinearGradient
            pointerEvents="none"
            colors={rimColors}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={styles.heroTopRim}
          />
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: -46,
              right: -34,
              width: 132,
              height: 132,
              borderRadius: 66,
              backgroundColor: theme.accentGradEnd || theme.accent,
              opacity: isDark ? 0.16 : 0.09,
            }}
          />
          <View
            style={{
              width: 50,
              height: 50,
              borderRadius: 16,
              backgroundColor: '#0B0E17',
              borderWidth: 1,
              borderColor: isDark ? `${theme.accent}60` : `${theme.accent}45`,
              overflow: 'hidden',
              alignItems: 'center',
              justifyContent: 'center',
              shadowColor: theme.accent,
              shadowOpacity: isDark ? 0.34 : 0.16,
              shadowRadius: 10,
              shadowOffset: { width: 0, height: 4 },
            }}
          >
            <Image
              source={require('../../assets/icon.png')}
              style={{ width: '100%', height: '100%' }}
              resizeMode="cover"
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: 'Ubuntu_700Bold', fontSize: 16.5, color: theme.text }}>
              Mornix <Text style={{ color: theme.accent }}>v1.0.2</Text>
            </Text>
            <Text style={{ fontFamily: 'Ubuntu_400Regular', fontSize: 12.5, color: theme.textSecondary, marginTop: 2 }}>
              {diag.scheduledCount} armed · {activeThemeName}
            </Text>
          </View>
          <Pressable
            onPress={handleReplayOnboarding}
            testID="settings-view-onboarding-top-btn"
            accessibilityRole="button"
            accessibilityLabel="View onboarding again"
            style={({ pressed }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              gap: 5,
              paddingHorizontal: 11,
              paddingVertical: 7,
              borderRadius: 999,
              backgroundColor: isDark ? `${theme.accent}24` : `${theme.accent}18`,
              borderWidth: 1,
              borderColor: isDark ? `${theme.accent}60` : `${theme.accent}45`,
              opacity: pressed ? 0.68 : 1,
            })}
          >
            <Ionicons name="sparkles-outline" size={13} color={theme.accent} />
            <Text
              style={{
                fontFamily: 'Ubuntu_700Bold',
                fontSize: 10.5,
                color: theme.accent,
              }}
            >
              Tour
            </Text>
          </Pressable>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 5,
              paddingHorizontal: 11,
              paddingVertical: 6,
              borderRadius: 999,
              backgroundColor:
                diag.permissionStatus === 'granted' ? `${theme.success}22` : `${theme.secondary}22`,
              borderWidth: 1,
              borderColor:
                diag.permissionStatus === 'granted' ? `${theme.success}52` : `${theme.secondary}52`,
            }}
          >
            <View
              style={{
                width: 6,
                height: 6,
                borderRadius: 3,
                backgroundColor: diag.permissionStatus === 'granted' ? theme.success : theme.secondary,
              }}
            />
            <Text
              style={{
                fontFamily: 'Ubuntu_700Bold',
                fontSize: 10,
                letterSpacing: 0.7,
                color: diag.permissionStatus === 'granted' ? theme.success : theme.secondary,
              }}
            >
              {diag.permissionStatus === 'granted' ? 'READY' : 'SETUP'}
            </Text>
          </View>
        </View>

        {/* Group 1: Background Reliability */}
        <Text style={[styles.groupLabel, { color: theme.textMuted, marginTop: 4 }]}>
          {t('settings.alarmEngine', 'ALARM ENGINE')}
        </Text>
        <View style={{ marginBottom: 16 }}>
          <ReliabilityWizard
            diag={diag}
            theme={theme}
            onGrantPermissions={handleGrantPerms}
            onTestAlarm={handleTestBackgroundAlarm}
            haptic={haptic}
          />
        </View>

        <View style={[styles.groupCard, { backgroundColor: theme.card, borderColor: groupBorder }]}>
          {renderGroupShell()}
          <View style={[styles.row, { borderBottomColor: rowDivider }]}>
            <View style={[styles.rowIconBadge, { backgroundColor: `${theme.success}1F`, borderColor: `${theme.success}46` }]}>
              <Ionicons name="shield-checkmark-outline" size={16} color={theme.success} />
            </View>
            <View style={styles.rowTextWrap}>
              <Text style={[styles.rowTitle, { color: theme.text }]}>
                {t('settings.closedAppAlarms', 'Closed-App Alarms')}
              </Text>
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
                  {
                    backgroundColor: `${theme.accent}1A`,
                    borderColor: `${theme.accent}52`,
                    opacity: pressed ? 0.6 : 1,
                  },
                ]}
              >
                <Text style={[styles.pillActionText, { color: theme.accent }]}>
                  {t('onboarding.allowBtn', 'Allow')}
                </Text>
              </Pressable>
            ) : (
              <Ionicons name="checkmark" size={18} color={theme.success} />
            )}
          </View>

          <Pressable
            onPress={handleTestBackgroundAlarm}
            style={({ pressed }) => [
              styles.row,
              { borderBottomWidth: 0, opacity: pressed ? 0.62 : 1 },
            ]}
          >
            <View style={[styles.rowIconBadge, { backgroundColor: `${theme.accent}1F`, borderColor: `${theme.accent}46` }]}>
              <Ionicons name="flash-outline" size={16} color={theme.accent} />
            </View>
            <View style={styles.rowTextWrap}>
              <Text style={[styles.rowTitle, { color: theme.text }]}>
                {t('settings.testAlarm', 'Test Alarm')}
              </Text>
              <Text style={[styles.rowSub, { color: theme.textMuted }]}>
                Verify ring when locked or closed
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={15} color={theme.textMuted} style={{ opacity: 0.6 }} />
          </Pressable>
        </View>

        {/* Group 2: Preferences */}
        <Text style={[styles.groupLabel, { color: theme.textMuted }]}>
          {t('settings.general', 'GENERAL')}
        </Text>
        <View style={[styles.groupCard, { backgroundColor: theme.card, borderColor: groupBorder }]}>
          {renderGroupShell()}
          <Pressable
            onPress={() => setThemeModalOpen(true)}
            style={({ pressed }) => [
              styles.row,
              { borderBottomColor: rowDivider, opacity: pressed ? 0.62 : 1 },
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={[styles.toolBadge, { backgroundColor: `${theme.accent}1F`, borderColor: `${theme.accent}46` }]}>
                <Ionicons name="color-palette-outline" size={16} color={theme.accent} />
              </View>
              <Text style={[styles.rowTitle, { color: theme.text }]}>
                {t('settings.theme', 'Theme')}
              </Text>
            </View>
            <View style={styles.rowRight}>
              <View
                style={{
                  width: 11,
                  height: 11,
                  borderRadius: 5.5,
                  backgroundColor: theme.accent,
                  borderWidth: 1,
                  borderColor: `${theme.text}38`,
                }}
              />
              <Text style={[styles.rowVal, { color: theme.textSecondary }]}>{activeThemeName}</Text>
              <Ionicons name="chevron-forward" size={15} color={theme.textMuted} style={{ opacity: 0.6 }} />
            </View>
          </Pressable>

          <Pressable
            onPress={() => {
              haptic('light');
              setLanguageModalOpen(true);
            }}
            testID="settings-language-row"
            accessibilityRole="button"
            accessibilityLabel={t('settings.language', 'Language')}
            style={({ pressed }) => [
              styles.row,
              { borderBottomColor: rowDivider, opacity: pressed ? 0.62 : 1 },
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={[styles.toolBadge, { backgroundColor: '#0EA5E91F', borderColor: '#0EA5E946' }]}>
                <Ionicons name="globe-outline" size={16} color="#0EA5E9" />
              </View>
              <Text style={[styles.rowTitle, { color: theme.text }]}>
                {t('settings.language', 'Language')}
              </Text>
            </View>
            <View style={styles.rowRight}>
              <Text style={styles.langRowFlag}>{activeLanguage.flag}</Text>
              <Text style={[styles.rowVal, { color: theme.textSecondary }]}>
                {activeLanguage.nativeName}
              </Text>
              <Ionicons name="chevron-forward" size={15} color={theme.textMuted} style={{ opacity: 0.6 }} />
            </View>
          </Pressable>

          <View style={[styles.row, { borderBottomColor: rowDivider }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={[styles.toolBadge, { backgroundColor: '#3B82F61F', borderColor: '#3B82F646' }]}>
                <Ionicons name="time-outline" size={16} color="#3B82F6" />
              </View>
              <Text style={[styles.rowTitle, { color: theme.text }]}>
                {t('settings.time24h', '24-Hour Clock')}
              </Text>
            </View>
            <GlowSwitch
              value={settings.use24Hour}
              onValueChange={() => updateSettings({ use24Hour: !settings.use24Hour })}
              theme={theme}
            />
          </View>

          <View style={[styles.row, { borderBottomColor: rowDivider }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={[styles.toolBadge, { backgroundColor: `${theme.secondary}1F`, borderColor: `${theme.secondary}46` }]}>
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

          <View style={[styles.row, { borderBottomColor: rowDivider }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={[styles.toolBadge, { backgroundColor: '#8B5CF61F', borderColor: '#8B5CF646' }]}>
                <Ionicons name="phone-portrait-outline" size={16} color="#8B5CF6" />
              </View>
              <Text style={[styles.rowTitle, { color: theme.text }]}>
                {t('settings.haptics', 'Haptic Feedback')}
              </Text>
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
              { borderBottomColor: rowDivider, opacity: pressed ? 0.62 : 1 },
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={[styles.toolBadge, { backgroundColor: '#10B9811F', borderColor: '#10B98146' }]}>
                <Ionicons name="musical-notes-outline" size={16} color="#10B981" />
              </View>
              <Text style={[styles.rowTitle, { color: theme.text }]}>
                {t('settings.sound', 'Default Ringtone')}
              </Text>
            </View>
            <View style={styles.rowRight}>
              <Text style={[styles.rowVal, { color: theme.textSecondary }]}>
                {getAlarmSound(settings.defaultSound).name}
              </Text>
              <Ionicons name="chevron-forward" size={15} color={theme.textMuted} style={{ opacity: 0.6 }} />
            </View>
          </Pressable>

          <View style={[styles.row, { borderBottomColor: rowDivider }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={[styles.toolBadge, { backgroundColor: `${theme.accent}1F`, borderColor: `${theme.accent}46` }]}>
                <Ionicons name="hourglass-outline" size={16} color={theme.accent} />
              </View>
              <Text style={[styles.rowTitle, { color: theme.text }]}>
                {t('settings.defaultSnooze', 'Default Snooze')}
              </Text>
            </View>
            <View
              style={[
                styles.segTrack,
                { backgroundColor: pillTrackBg, borderColor: pillTrackBorder },
              ]}
            >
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
                      active && {
                        borderColor: isDark ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.5)',
                        shadowColor: theme.accent,
                        shadowOpacity: isDark ? 0.35 : 0.2,
                        shadowRadius: 8,
                        shadowOffset: { width: 0, height: 2 },
                      },
                      { opacity: pressed ? 0.7 : 1 },
                    ]}
                  >
                    {active && (
                      <LinearGradient
                        colors={[theme.accent, theme.accentGradEnd || theme.accent]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={StyleSheet.absoluteFill}
                      />
                    )}
                    <Text style={[styles.segText, { color: active ? '#FFFFFF' : theme.textSecondary }]}>
                      {m}m
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={[styles.row, { borderBottomColor: rowDivider }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={[styles.toolBadge, { backgroundColor: `${theme.secondary}1F`, borderColor: `${theme.secondary}46` }]}>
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
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
              <View style={[styles.toolBadge, { backgroundColor: `${theme.textMuted}1C`, borderColor: `${theme.textMuted}38` }]}>
                <Ionicons name="pulse-outline" size={16} color={theme.textSecondary} />
              </View>
              <View style={styles.rowTextWrap}>
                <Text style={[styles.rowTitle, { color: theme.text }]}>
                  {t('settings.diagnostics', 'Diagnostics')}
                </Text>
                <Text style={[styles.rowSub, { color: theme.textMuted }]}>
                  {t('settings.diagnosticsSub', 'Inspect scheduling status, permissions, and logs')}
                </Text>
              </View>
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
        <Text style={[styles.groupLabel, { color: theme.textMuted }]}>
          {t('settings.tools', 'TOOLS')}
        </Text>
        <View style={[styles.groupCard, { backgroundColor: theme.card, borderColor: groupBorder }]}>
          {renderGroupShell()}
          <Pressable
            onPress={() => {
              haptic('light');
              router.push('/(tabs)/stopwatch');
            }}
            style={({ pressed }) => [
              styles.row,
              { borderBottomColor: rowDivider, opacity: pressed ? 0.62 : 1 },
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
              <View style={[styles.toolBadge, { backgroundColor: `${theme.accent}1F`, borderColor: `${theme.accent}46` }]}>
                <Ionicons name="stopwatch-outline" size={17} color={theme.accent} />
              </View>
              <View style={styles.rowTextWrap}>
                <Text style={[styles.rowTitle, { color: theme.text }]}>
                  {t('stopwatch.title', 'Stopwatch')}
                </Text>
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
              { borderBottomWidth: 0, opacity: pressed ? 0.62 : 1 },
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
              <View style={[styles.toolBadge, { backgroundColor: `${theme.secondary}1F`, borderColor: `${theme.secondary}46` }]}>
                <Ionicons name="globe-outline" size={17} color={theme.secondary} />
              </View>
              <View style={styles.rowTextWrap}>
                <Text style={[styles.rowTitle, { color: theme.text }]}>
                  {t('world.title', 'World Clock')}
                </Text>
                <Text style={[styles.rowSub, { color: theme.textMuted }]}>
                  Time zones, scrubber & city weather
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={15} color={theme.textMuted} style={{ opacity: 0.6 }} />
          </Pressable>
        </View>

        {/* Group 4: History & Privacy */}
        <Text style={[styles.groupLabel, { color: theme.textMuted }]}>
          {t('settings.infoLogs', 'INFO & LOGS')}
        </Text>
        <View style={[styles.groupCard, { backgroundColor: theme.card, borderColor: groupBorder }]}>
          {renderGroupShell()}
          <Pressable
            onPress={() => {
              haptic('light');
              router.push('/about');
            }}
            style={({ pressed }) => [
              styles.row,
              { borderBottomColor: rowDivider, opacity: pressed ? 0.62 : 1 },
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
              <View style={[styles.toolBadge, { backgroundColor: `${theme.accent}1F`, borderColor: `${theme.accent}48` }]}>
                <Ionicons name="sparkles-outline" size={16} color={theme.accent} />
              </View>
              <View style={styles.rowTextWrap}>
                <Text style={[styles.rowTitle, { color: theme.text }]}>
                  {t('settings.about', 'About Mornix & Developer')}
                </Text>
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
              { borderBottomColor: rowDivider, opacity: pressed ? 0.62 : 1 },
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
              <View style={[styles.toolBadge, { backgroundColor: '#3B82F61F', borderColor: '#3B82F646' }]}>
                <Ionicons name="analytics-outline" size={16} color="#3B82F6" />
              </View>
              <Text style={[styles.rowTitle, { color: theme.text }]}>
                {t('settings.wakeHistory', 'Wake History')}
              </Text>
            </View>
            <View style={styles.rowRight}>
              <Text style={[styles.rowVal, { color: theme.textMuted }]}>{history.length}</Text>
              <Ionicons name="chevron-forward" size={15} color={theme.textMuted} style={{ opacity: 0.6 }} />
            </View>
          </Pressable>

          <View style={[styles.row, { borderBottomWidth: 0 }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
              <View style={[styles.toolBadge, { backgroundColor: `${theme.success}1F`, borderColor: `${theme.success}46` }]}>
                <Ionicons name="lock-closed-outline" size={16} color={theme.success} />
              </View>
              <View style={styles.rowTextWrap}>
                <Text style={[styles.rowTitle, { color: theme.text }]}>
                  {t('settings.offlinePrivate', '100% Offline & Private')}
                </Text>
                <Text style={[styles.rowSub, { color: theme.textMuted }]}>
                  Local-first, opt-in diagnostics, v1.0.2
                </Text>
              </View>
            </View>
            <Ionicons name="checkmark-circle" size={18} color={theme.success} />
          </View>
        </View>

        {/* Group 4: Data Management */}
        <Text style={[styles.groupLabel, { color: theme.textMuted }]}>
          {t('settings.data', 'DATA')}
        </Text>
        <View style={[styles.groupCard, { backgroundColor: theme.card, borderColor: groupBorder }]}>
          {renderGroupShell()}
          <Pressable
            onPress={handleExportData}
            style={({ pressed }) => [
              styles.row,
              { borderBottomColor: rowDivider, opacity: pressed ? 0.62 : 1 },
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
              <View style={[styles.toolBadge, { backgroundColor: `${theme.secondary}1F`, borderColor: `${theme.secondary}46` }]}>
                <Ionicons name="download-outline" size={16} color={theme.secondary} />
              </View>
              <View style={styles.rowTextWrap}>
                <Text style={[styles.rowTitle, { color: theme.text }]}>
                  {t('settings.exportData', 'Export Data')}
                </Text>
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
              { borderBottomWidth: 0, opacity: pressed ? 0.62 : 1 },
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
              <View style={[styles.toolBadge, { backgroundColor: '#8B5CF61F', borderColor: '#8B5CF646' }]}>
                <Ionicons name="push-outline" size={16} color="#8B5CF6" />
              </View>
              <View style={styles.rowTextWrap}>
                <Text style={[styles.rowTitle, { color: theme.text }]}>
                  {t('settings.importData', 'Import Data')}
                </Text>
                <Text style={[styles.rowSub, { color: theme.textMuted }]}>
                  Restore from a previous backup file
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={15} color={theme.textMuted} style={{ opacity: 0.6 }} />
          </Pressable>
        </View>

        {/* Prominent Apple Liquid Glass Action Pair */}
        <View style={styles.freshStartRow}>
          <Pressable
            onPress={handleReplayOnboarding}
            testID="replay-onboarding-button"
            accessibilityRole="button"
            accessibilityLabel="Replay Onboarding"
            style={({ pressed }) => [
              styles.liquidActionBtn,
              {
                backgroundColor: isDark ? `${theme.accent}1E` : `${theme.accent}14`,
                borderColor: isDark ? `${theme.accent}52` : `${theme.accent}3E`,
                shadowColor: theme.accent,
                shadowOpacity: isDark ? 0.24 : 0.12,
                shadowRadius: 12,
                shadowOffset: { width: 0, height: 5 },
                opacity: pressed ? 0.72 : 1,
              },
            ]}
          >
            <LinearGradient
              pointerEvents="none"
              colors={frostSheen}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <LinearGradient
              pointerEvents="none"
              colors={rimColors}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={styles.actionBtnTopRim}
            />
            <View
              style={[
                styles.actionIconCircle,
                { backgroundColor: `${theme.accent}24`, borderColor: `${theme.accent}52` },
              ]}
            >
              <Ionicons name="play-circle-outline" size={18} color={theme.accent} />
            </View>
            <Text style={[styles.liquidActionTitle, { color: theme.text }]}>
              {t('settings.replayOnboarding', 'Replay Onboarding')}
            </Text>
            <Text style={[styles.liquidActionSub, { color: theme.textMuted }]}>
              Tour & permissions
            </Text>
          </Pressable>

          <Pressable
            onPress={handleResetAllData}
            testID="reset-all-data-button"
            accessibilityRole="button"
            accessibilityLabel="Reset All Data"
            style={({ pressed }) => [
              styles.liquidActionBtn,
              {
                backgroundColor: isDark ? `${theme.danger}1C` : `${theme.danger}12`,
                borderColor: isDark ? `${theme.danger}52` : `${theme.danger}3E`,
                shadowColor: theme.danger,
                shadowOpacity: isDark ? 0.22 : 0.1,
                shadowRadius: 12,
                shadowOffset: { width: 0, height: 5 },
                opacity: pressed ? 0.72 : 1,
              },
            ]}
          >
            <LinearGradient
              pointerEvents="none"
              colors={frostSheen}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <LinearGradient
              pointerEvents="none"
              colors={rimColors}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={styles.actionBtnTopRim}
            />
            <View
              style={[
                styles.actionIconCircle,
                { backgroundColor: `${theme.danger}24`, borderColor: `${theme.danger}52` },
              ]}
            >
              <Ionicons name="trash-outline" size={17} color={theme.danger} />
            </View>
            <Text style={[styles.liquidActionTitle, { color: theme.danger }]}>
              {t('settings.resetAllData', 'Reset All Data')}
            </Text>
            <Text style={[styles.liquidActionSub, { color: theme.textMuted }]}>
              Clear & start fresh
            </Text>
          </Pressable>
        </View>

        {/* Group 5: Legal */}
        <Text style={[styles.groupLabel, { color: theme.textMuted }]}>
          {t('settings.legal', 'LEGAL')}
        </Text>
        <View style={[styles.groupCard, { backgroundColor: theme.card, borderColor: groupBorder }]}>
          {renderGroupShell()}
          <Pressable
            onPress={() => router.push('/privacy-policy')}
            style={({ pressed }) => [
              styles.row,
              { borderBottomColor: rowDivider, opacity: pressed ? 0.62 : 1 },
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
              <View style={[styles.toolBadge, { backgroundColor: `${theme.textMuted}1C`, borderColor: `${theme.textMuted}38` }]}>
                <Ionicons name="document-text-outline" size={16} color={theme.textSecondary} />
              </View>
              <Text style={[styles.rowTitle, { color: theme.text }]}>
                {t('settings.privacy', 'Privacy Policy')}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={15} color={theme.textMuted} style={{ opacity: 0.6 }} />
          </Pressable>

          <Pressable
            onPress={() => router.push('/terms-of-service')}
            style={({ pressed }) => [
              styles.row,
              { borderBottomWidth: 0, opacity: pressed ? 0.62 : 1 },
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
              <View style={[styles.toolBadge, { backgroundColor: `${theme.textMuted}1C`, borderColor: `${theme.textMuted}38` }]}>
                <Ionicons name="shield-outline" size={16} color={theme.textSecondary} />
              </View>
              <Text style={[styles.rowTitle, { color: theme.text }]}>
                {t('settings.terms', 'Terms of Service')}
              </Text>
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
              { backgroundColor: sheetBg, borderColor: groupBorder },
            ]}
          >
            <LinearGradient
              pointerEvents="none"
              colors={sheetRimColors}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={styles.sheetTopRim}
            />
            <View style={[styles.dragHandle, { backgroundColor: isDark ? 'rgba(255,255,255,0.22)' : 'rgba(15,23,42,0.18)' }]} />
            <Text style={[styles.sheetTitle, { color: theme.text }]}>
              {t('settings.chooseTheme', 'Choose Theme')}
            </Text>
            {THEME_LIST.map((item) => {
              const active = settings.themeId === item.id;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => {
                    haptic('medium');
                    updateSettings({ themeId: item.id });
                    setThemeModalOpen(false);
                  }}
                  style={({ pressed }) => [
                    styles.themeRow,
                    {
                      backgroundColor: active ? (isDark ? 'rgba(255,255,255,0.08)' : theme.card) : 'transparent',
                      borderColor: active ? `${theme.accent}52` : 'transparent',
                      opacity: pressed ? 0.65 : 1,
                    },
                  ]}
                >
                  <View style={styles.swatchRow}>
                    <View
                      style={[
                        styles.swatch,
                        { backgroundColor: item.bg, borderColor: groupBorder },
                      ]}
                    />
                    <View
                      style={[
                        styles.swatch,
                        styles.swatchOverlap,
                        { backgroundColor: item.accent, borderColor: sheetBg },
                      ]}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.rowTitle, { color: theme.text }]}>{item.name}</Text>
                    <Text style={[styles.rowSub, { color: theme.textMuted }]}>{item.description}</Text>
                  </View>
                  {active && <Ionicons name="checkmark-circle" size={19} color={theme.accent} />}
                </Pressable>
              );
            })}
          </Pressable>
        </Pressable>
      </Modal>
      )}

      {/* Language Picker Modal */}
      {languageModalOpen && (
      <Modal
        visible
        transparent
        animationType="fade"
        onRequestClose={() => setLanguageModalOpen(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setLanguageModalOpen(false)}>
          <Pressable
            onPress={() => {}}
            style={[
              styles.sheet,
              { backgroundColor: sheetBg, borderColor: groupBorder },
            ]}
          >
            <LinearGradient
              pointerEvents="none"
              colors={sheetRimColors}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={styles.sheetTopRim}
            />
            <View style={[styles.dragHandle, { backgroundColor: isDark ? 'rgba(255,255,255,0.22)' : 'rgba(15,23,42,0.18)' }]} />
            <View style={styles.langSheetHeader}>
              <Text style={[styles.sheetTitle, { color: theme.text, marginBottom: 0 }]}>
                {t('settings.chooseLanguage', 'Choose Language')}
              </Text>
              <Pressable
                onPress={() => setLanguageModalOpen(false)}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel={t('common.close', 'Close')}
                style={({ pressed }) => [
                  styles.closePillBtn,
                  {
                    backgroundColor: pillTrackBg,
                    borderColor: groupBorder,
                    opacity: pressed ? 0.55 : 1,
                  },
                ]}
              >
                <Ionicons name="close" size={18} color={theme.textSecondary} />
              </Pressable>
            </View>
            {languages.map((item) => {
              const active = lang === item.code;
              return (
                <Pressable
                  key={item.code}
                  testID={`language-option-${item.code}`}
                  onPress={async () => {
                    haptic('medium');
                    await setLanguage(item.code);
                    setLanguageModalOpen(false);
                  }}
                  style={({ pressed }) => [
                    styles.themeRow,
                    {
                      backgroundColor: active
                        ? (isDark ? 'rgba(255,255,255,0.08)' : theme.card)
                        : 'transparent',
                      borderColor: active ? `${theme.accent}52` : 'transparent',
                      opacity: pressed ? 0.65 : 1,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.langFlagBadge,
                      {
                        backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.04)',
                        borderColor: active ? `${theme.accent}52` : groupBorder,
                      },
                    ]}
                  >
                    <Text style={styles.langFlagText}>{item.flag}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.rowTitle, { color: theme.text }]}>
                      {item.nativeName}
                    </Text>
                    <Text style={[styles.rowSub, { color: theme.textMuted }]}>
                      {item.name} • {item.region}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.langCodePill,
                      {
                        backgroundColor: active ? `${theme.accent}20` : pillTrackBg,
                        borderColor: active ? `${theme.accent}52` : groupBorder,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.langCodeText,
                        { color: active ? theme.accent : theme.textSecondary },
                      ]}
                    >
                      {item.shortCode}
                    </Text>
                  </View>
                  {active && <Ionicons name="checkmark-circle" size={19} color={theme.accent} />}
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
              { backgroundColor: sheetBg, borderColor: groupBorder },
            ]}
          >
            <LinearGradient
              pointerEvents="none"
              colors={sheetRimColors}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={styles.sheetTopRim}
            />
            <View style={[styles.dragHandle, { backgroundColor: isDark ? 'rgba(255,255,255,0.22)' : 'rgba(15,23,42,0.18)' }]} />
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: theme.text, marginBottom: 0 }]}>
                {t('settings.chooseSound', 'Choose Ringtone')}
              </Text>
              <Pressable
                onPress={() => setSoundModalOpen(false)}
                hitSlop={10}
                style={({ pressed }) => [
                  styles.closePillBtn,
                  {
                    backgroundColor: pillTrackBg,
                    borderColor: groupBorder,
                    opacity: pressed ? 0.55 : 1,
                  },
                ]}
              >
                <Ionicons name="close" size={18} color={theme.textSecondary} />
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
                        backgroundColor: active ? (isDark ? 'rgba(255,255,255,0.08)' : theme.card) : 'transparent',
                        borderColor: active ? `${theme.accent}52` : 'transparent',
                        opacity: pressed ? 0.65 : 1,
                      },
                    ]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.rowTitle, { color: theme.text }]}>{s.name}</Text>
                      <Text style={[styles.rowSub, { color: theme.textMuted }]}>
                        {s.tag} • {s.intensity}
                      </Text>
                    </View>
                    {active && <Ionicons name="checkmark-circle" size={19} color={theme.accent} />}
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
              { backgroundColor: sheetBg, borderColor: groupBorder },
            ]}
          >
            <LinearGradient
              pointerEvents="none"
              colors={sheetRimColors}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={styles.sheetTopRim}
            />
            <View style={[styles.dragHandle, { backgroundColor: isDark ? 'rgba(255,255,255,0.22)' : 'rgba(15,23,42,0.18)' }]} />
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: theme.text, marginBottom: 0 }]}>
                {t('settings.wakeHistory', 'Wake History')}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                {history.length > 0 && (
                  <Pressable
                    onPress={() => {
                      showAlert(
                        t('settings.clearHistory', 'Clear History'),
                        'Remove all wake-up history logs?',
                        [
                          { text: t('common.cancel', 'Cancel'), style: 'cancel' },
                          { text: t('settings.clearHistory', 'Clear History'), style: 'destructive', onPress: clearHistory },
                        ]
                      );
                    }}
                    hitSlop={8}
                    style={({ pressed }) => [
                      styles.clearPillBtn,
                      {
                        backgroundColor: `${theme.danger}1A`,
                        borderColor: `${theme.danger}46`,
                        opacity: pressed ? 0.55 : 1,
                      },
                    ]}
                  >
                    <Text style={{ fontFamily: 'Ubuntu_500Medium', fontSize: 12, color: theme.danger }}>
                      {t('settings.clearHistory', 'Clear History')}
                    </Text>
                  </Pressable>
                )}
                <Pressable
                  onPress={() => setHistoryModalOpen(false)}
                  hitSlop={10}
                  style={({ pressed }) => [
                    styles.closePillBtn,
                    {
                      backgroundColor: pillTrackBg,
                      borderColor: groupBorder,
                      opacity: pressed ? 0.55 : 1,
                    },
                  ]}
                >
                  <Ionicons name="close" size={18} color={theme.textSecondary} />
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
                        borderBottomColor: rowDivider,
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

      {/* Replay Onboarding Full-Screen Modal */}
      {showOnboarding && (
      <Modal
        visible={showOnboarding}
        animationType="fade"
        presentationStyle="fullScreen"
        onRequestClose={() => setShowOnboarding(false)}
      >
        <OnboardingFlow
          visible={showOnboarding}
          onComplete={() => {
            setShowOnboarding(false);
            refreshDiagnostics();
          }}
        />
      </Modal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  ambientOrb: {
    position: 'absolute',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 14,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerSpacer: {
    width: 38,
    height: 38,
  },
  headerTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 17,
    letterSpacing: -0.2,
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 4,
  },
  heroBanner: {
    borderRadius: 26,
    borderWidth: 1,
    paddingHorizontal: 18,
    paddingVertical: 16,
    marginBottom: 16,
    overflow: 'hidden',
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  heroTopRim: {
    position: 'absolute',
    top: 0,
    left: 20,
    right: 20,
    height: 1.2,
  },
  groupLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
    letterSpacing: 0.9,
    marginTop: 22,
    marginBottom: 8,
    marginLeft: 6,
    opacity: 0.72,
  },
  groupCard: {
    borderRadius: 22,
    borderWidth: 1,
    paddingHorizontal: 16,
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#000000',
    shadowOpacity: 0.16,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
  },
  groupTopRim: {
    position: 'absolute',
    top: 0,
    left: 18,
    right: 18,
    height: 1,
    zIndex: 2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowIconBadge: {
    width: 34,
    height: 34,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  rowTextWrap: {
    flex: 1,
    paddingRight: 12,
  },
  rowTitle: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 14.5,
  },
  rowSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11.5,
    marginTop: 2,
    opacity: 0.76,
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rowVal: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
  },
  pillAction: {
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  pillActionText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 12,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.48)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 34,
    gap: 6,
    overflow: 'hidden',
    position: 'relative',
  },
  tallSheet: {
    height: '68%',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    paddingTop: 12,
    overflow: 'hidden',
    position: 'relative',
  },
  sheetTopRim: {
    position: 'absolute',
    top: 0,
    left: 28,
    right: 28,
    height: 1.2,
  },
  dragHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 12,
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
    fontSize: 17.5,
    marginBottom: 10,
  },
  closePillBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearPillBtn: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  themeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 13,
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  swatchRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  swatch: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1,
  },
  swatchOverlap: {
    marginLeft: -7,
  },
  histList: {
    paddingHorizontal: 20,
    paddingBottom: 32,
    gap: 4,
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
  segTrack: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: 999,
    borderWidth: 1,
    gap: 2,
  },
  segChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  segText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
  },
  toolBadge: {
    width: 34,
    height: 34,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  freshStartRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  liquidActionBtn: {
    flex: 1,
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 4,
    overflow: 'hidden',
    position: 'relative',
  },
  actionBtnTopRim: {
    position: 'absolute',
    top: 0,
    left: 16,
    right: 16,
    height: 1.1,
  },
  actionIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  liquidActionTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13,
  },
  liquidActionSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    opacity: 0.78,
  },
  langRowFlag: {
    fontSize: 14,
  },
  langSheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  langFlagBadge: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  langFlagText: {
    fontSize: 18,
  },
  langCodePill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  langCodeText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10,
    letterSpacing: 0.6,
  },
});