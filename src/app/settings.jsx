import React, { useCallback, useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAlarmStore } from '../context/AlarmContext';
import { useTranslation } from '../hooks/useTranslation';
import { showAlert } from '../components/AppAlert';
import { showToast } from '../components/Toast';
import GlowSwitch from '../components/GlowSwitch';
import ReliabilityWizard from '../components/ReliabilityWizard';
import OnboardingFlow from '../components/OnboardingFlow';
import MorningRoutineModal from '../components/MorningRoutineModal';
import HolidayCalendarSheet from '../components/HolidayCalendarSheet';
import SoundMixerSheet from '../components/SoundMixerSheet';
import {
  GlassGroupedSection,
  GlassHeaderBar,
  GlassListRow,
  GlassSegmentedControl,
  GlassSeparator,
  GlassSheet,
  GlassStagger,
  LiquidBackdrop,
  LiquidGlass,
  withAlpha,
} from '../components/LiquidGlass';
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
import {
  loadAlarms,
  loadSettings,
  loadHistory,
  loadTimers,
  loadWorldCityIds,
  saveAlarms,
  saveSettings,
  saveHistory,
  saveTimers,
  saveWorldCityIds,
  getItem,
  setItem,
} from '../services/storage';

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
  const {
    alarms,
    settings,
    history,
    theme,
    haptic,
    updateSettings,
    reloadFromStorage,
    clearHistory,
    resetAllData,
  } = useAlarmStore();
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
  const [routineOpen, setRoutineOpen] = useState(false);
  const [holidaySheetOpen, setHolidaySheetOpen] = useState(false);
  const [mixerSheetOpen, setMixerSheetOpen] = useState(false);
  const [reliabilityOpen, setReliabilityOpen] = useState(false);

  const isDark = theme.isDark !== false;
  const groupBg = isDark ? theme.card : '#FFFFFF';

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

  useEffect(() => {
    refreshDiagnostics();
  }, [refreshDiagnostics, alarms.length]);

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

  const handleGrantPerms = async () => {
    haptic('medium');
    const res = await requestAlarmPermissions();
    if (res.granted) await syncAllAlarms(alarms);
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

  const saveToFile = async (content) => {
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
    const fileName = `mornix-backup-${Date.now()}.json`;
    const fileUri = `${FileSystem.cacheDirectory}${fileName}`;
    await FileSystem.writeAsStringAsync(fileUri, content, {
      encoding: FileSystem.EncodingType.UTF8,
    });
    return { downloaded: false, uri: fileUri };
  };

  const handleExportData = async () => {
    haptic('medium');
    try {
      const [alarmsData, settingsData, historyData, timersData, worldCitiesData] =
        await Promise.all([
          loadAlarms(),
          loadSettings(),
          loadHistory(),
          loadTimers(),
          loadWorldCityIds(),
        ]);

      const extras = {};
      await Promise.all(
        EXTRA_DATA_KEYS.map(async (key) => {
          const raw = await getItem(key);
          if (raw) {
            try {
              extras[key] = JSON.parse(raw);
            } catch {
              // ignore
            }
          }
        })
      );

      const json = JSON.stringify(
        {
          version: '1.1.0',
          exportedAt: new Date().toISOString(),
          alarms: alarmsData,
          settings: settingsData,
          history: historyData,
          timers: timersData,
          worldCities: worldCitiesData,
          extras,
        },
        null,
        2
      );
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
      const json = await FileSystem.readAsStringAsync(result.assets[0].uri);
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
              showAlert('Import Complete', 'Data imported and alarms re-synced successfully.');
            },
          },
        ]
      );
    } catch (e) {
      console.error('Import failed:', e);
      showAlert('Import Failed', 'Could not import data. Please check the file and try again.');
    }
  };

  const activeThemeName = (THEMES[settings.themeId] || THEMES.obsidian).name;
  const activeLanguage = languages.find((l) => l.code === lang) || languages[0];
  const isReady = diag.permissionStatus === 'granted';
  const defaultSoundName = getAlarmSound(settings.defaultSound || 'morning_clock').name;

  return (
    <SafeAreaView edges={['top', 'bottom']} style={[styles.root, { backgroundColor: theme.bg }]}>
      <LiquidBackdrop theme={theme} />
      <View style={styles.headerWrap}>
        <GlassHeaderBar
          title={t('settings.title', 'Settings')}
          subtitle="Mornix v1.1.0"
          theme={theme}
          onBack={() => {
            haptic('light');
            if (router.canGoBack()) router.back();
            else router.replace('/(tabs)/alarms');
          }}
        />
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom, 20) + 24 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <GlassStagger index={0}>
          <GlassGroupedSection title="Appearance" theme={theme}>
            <GlassListRow
              icon="contrast"
              iconBg="#5E5CE6"
              title="Follow System Theme"
              subtitle="Auto-switch Dark / Light Liquid Glass"
              showSeparator
              theme={theme}
              right={
                <GlowSwitch
                  value={Boolean(settings.autoTheme)}
                  onValueChange={(v) => {
                    haptic('light');
                    updateSettings({ autoTheme: v });
                  }}
                  theme={theme}
                />
              }
            />
            <GlassListRow
              icon="partly-sunny"
              iconBg="#FF9F0A"
              title="Sunrise / Sunset Auto-Theme"
              subtitle="Switch Light/Dark using local sun times"
              showSeparator
              theme={theme}
              right={
                <GlowSwitch
                  value={Boolean(settings.autoSunTheme)}
                  onValueChange={(v) => {
                    haptic('light');
                    updateSettings({ autoSunTheme: v });
                  }}
                  theme={theme}
                />
              }
            />
            <GlassListRow
              icon="color-palette"
              iconBg="#BF5AF2"
              title="Theme"
              value={settings.autoTheme ? 'Auto' : activeThemeName}
              showChevron
              showSeparator
              theme={theme}
              onPress={() => {
                haptic('light');
                setThemeModalOpen(true);
              }}
            />
            <GlassListRow
              icon="language"
              iconBg="#0A84FF"
              title={t('settings.language', 'Language')}
              value={activeLanguage?.label || 'English'}
              showChevron
              theme={theme}
              testID="settings-language-row"
              onPress={() => {
                haptic('light');
                setLanguageModalOpen(true);
              }}
            />
          </GlassGroupedSection>
        </GlassStagger>

        <GlassStagger index={1}>
          <GlassGroupedSection
            title={t('settings.alarmEngine', 'Alarm Engine')}
            footer={isReady ? `${diag.scheduledCount} alarm notification(s) scheduled` : 'Enable notifications so alarms ring reliably in the background.'}
            theme={theme}
          >
            <GlassListRow
              icon={isReady ? 'checkmark-circle' : 'notifications'}
              iconBg={isReady ? '#30D158' : '#FF9F0A'}
              title="Notifications"
              value={isReady ? 'Ready' : 'Action needed'}
              showChevron={!isReady}
              showSeparator
              theme={theme}
              onPress={handleGrantPerms}
            />
            <GlassListRow
              icon="alarm"
              iconBg="#FF453A"
              title="Test 5-Second Alarm"
              subtitle="Check lock-screen & background audio"
              showChevron
              theme={theme}
              onPress={handleTestBackgroundAlarm}
            />
          </GlassGroupedSection>
        </GlassStagger>

        <GlassStagger index={2}>
          <GlassGroupedSection title="Reliability" theme={theme}>
            <GlassListRow
              icon="shield-checkmark-outline"
              iconBg="#30D158"
              title="OEM Battery & Ring Guide"
              subtitle="Xiaomi, Samsung, OnePlus, Realme & Vivo"
              value={reliabilityOpen ? 'Hide' : 'Open'}
              showChevron={!reliabilityOpen}
              theme={theme}
              onPress={() => {
                haptic('light');
                setReliabilityOpen((prev) => !prev);
              }}
            />
          </GlassGroupedSection>
          {reliabilityOpen && (
            <View style={{ marginTop: 10 }}>
              <ReliabilityWizard
                diag={diag}
                theme={theme}
                haptic={haptic}
                onGrantPermissions={handleGrantPerms}
                onTestAlarm={handleTestBackgroundAlarm}
              />
            </View>
          )}
        </GlassStagger>

        <GlassStagger index={3}>
          <GlassGroupedSection title="Time & Audio" theme={theme}>
            <GlassListRow
              icon="time"
              iconBg="#32ADE6"
              title={t('settings.use24Hour', '24-Hour Format')}
              showSeparator
              theme={theme}
              right={
                <GlowSwitch
                  value={Boolean(settings.use24Hour)}
                  onValueChange={(v) => {
                    haptic('light');
                    updateSettings({ use24Hour: v });
                  }}
                  theme={theme}
                />
              }
            />
            <GlassListRow
              icon="musical-notes"
              iconBg="#FF375F"
              title={t('settings.defaultSound', 'Default Sound')}
              value={defaultSoundName}
              showChevron
              showSeparator
              theme={theme}
              onPress={() => {
                haptic('light');
                setSoundModalOpen(true);
              }}
            />
            <GlassListRow
              icon="phone-portrait"
              iconBg="#5E5CE6"
              title={t('settings.haptics', 'Haptic Feedback')}
              showSeparator
              theme={theme}
              right={
                <GlowSwitch
                  value={settings.hapticsEnabled !== false}
                  onValueChange={(v) => {
                    haptic('light');
                    updateSettings({ hapticsEnabled: v });
                  }}
                  theme={theme}
                />
              }
            />
            <GlassListRow
              icon="bed"
              iconBg="#FF9F0A"
              title={t('settings.snoozeOnStop', 'Snooze on Stop')}
              subtitle="Offer a brief snooze if dismissed early"
              showSeparator
              theme={theme}
              right={
                <GlowSwitch
                  value={settings.snoozeOnStop !== false}
                  onValueChange={(v) => {
                    haptic('light');
                    updateSettings({ snoozeOnStop: v });
                  }}
                  theme={theme}
                />
              }
            />
            <GlassListRow
              icon="trending-up"
              iconBg="#30D158"
              title={t('settings.defaultCrescendo', 'Gentle Fade-In')}
              subtitle="Gradually raise alarm volume by default"
              showSeparator
              theme={theme}
              right={
                <GlowSwitch
                  value={settings.defaultCrescendo !== false}
                  onValueChange={(v) => {
                    haptic('light');
                    updateSettings({ defaultCrescendo: v });
                  }}
                  theme={theme}
                />
              }
            />
            <GlassListRow
              icon="sunny"
              iconBg="#FF9F0A"
              title="Morning Briefing"
              subtitle="Weather, outfit tip & streak after dismiss"
              showSeparator
              theme={theme}
              right={
                <GlowSwitch
                  value={settings.morningBriefingEnabled !== false}
                  onValueChange={(v) => {
                    haptic('light');
                    updateSettings({ morningBriefingEnabled: v });
                  }}
                  theme={theme}
                />
              }
            />
            <GlassListRow
              icon="sync-outline"
              iconBg="#32ADE6"
              title="Flip-to-Snooze"
              subtitle="Flip phone face-down while ringing to snooze"
              showSeparator
              theme={theme}
              right={
                <GlowSwitch
                  value={settings.flipToSnoozeGlobal !== false}
                  onValueChange={(v) => {
                    haptic('light');
                    updateSettings({ flipToSnoozeGlobal: v });
                  }}
                  theme={theme}
                />
              }
            />
            <GlassListRow
              icon="contract-outline"
              iconBg="#BF5AF2"
              title="Smart Snooze Shrinking"
              subtitle="Each snooze shortens automatically (10→5→3m)"
              showSeparator
              theme={theme}
              right={
                <GlowSwitch
                  value={settings.smartSnoozeShrink !== false}
                  onValueChange={(v) => {
                    haptic('light');
                    updateSettings({ smartSnoozeShrink: v });
                  }}
                  theme={theme}
                />
              }
            />
            <GlassListRow
              icon="layers-outline"
              iconBg="#FF375F"
              title="Multi-Stage Alarm Audio"
              subtitle="Soft Zen Bowl first 25s, then full ringtone"
              showSeparator
              theme={theme}
              right={
                <GlowSwitch
                  value={Boolean(settings.multiStageAudio)}
                  onValueChange={(v) => {
                    haptic('light');
                    updateSettings({ multiStageAudio: v });
                  }}
                  theme={theme}
                />
              }
            />
            <GlassListRow
              icon="shield-checkmark-outline"
              iconBg="#FF453A"
              title="Wake-Up Check"
              subtitle="Re-rings if you ignore a follow-up check"
              showSeparator={!settings.wakeUpCheckGlobal}
              theme={theme}
              right={
                <GlowSwitch
                  value={Boolean(settings.wakeUpCheckGlobal)}
                  onValueChange={(v) => {
                    haptic('light');
                    updateSettings({ wakeUpCheckGlobal: v });
                  }}
                  theme={theme}
                />
              }
            />
            {settings.wakeUpCheckGlobal && (
              <View style={{ paddingHorizontal: 16, paddingBottom: 12, gap: 8 }}>
                <GlassSegmentedControl
                  options={[3, 5, 10].map((m) => ({ key: m, label: `${m}m check` }))}
                  value={settings.wakeUpCheckDelayMins || 5}
                  onChange={(m) => {
                    haptic('light');
                    updateSettings({ wakeUpCheckDelayMins: m });
                  }}
                  theme={theme}
                  height={36}
                  accentTint
                />
              </View>
            )}
            <GlassSeparator insetLeft={16} theme={theme} />
            <GlassListRow
              icon="walk-outline"
              iconBg="#30D158"
              title="Auto-Start Morning Routine"
              subtitle="Launch guided checklist after dismissing"
              showSeparator
              theme={theme}
              right={
                <GlowSwitch
                  value={Boolean(settings.morningRoutineAutoStart)}
                  onValueChange={(v) => {
                    haptic('light');
                    updateSettings({ morningRoutineAutoStart: v });
                  }}
                  theme={theme}
                />
              }
            />
            <View style={{ paddingHorizontal: 16, paddingVertical: 13, gap: 10 }}>
              <Text style={{ fontFamily: 'Ubuntu_500Medium', fontSize: 15, color: theme.text }}>
                Volume Buttons While Ringing
              </Text>
              <GlassSegmentedControl
                options={[
                  { key: 'snooze', label: 'Snooze' },
                  { key: 'silence', label: 'Silence' },
                  { key: 'ignore', label: 'Ignore' },
                ]}
                value={settings.volumeButtonAction || 'snooze'}
                onChange={(mode) => {
                  haptic('light');
                  updateSettings({ volumeButtonAction: mode });
                }}
                theme={theme}
                height={38}
                accentTint
              />
            </View>
            <GlassSeparator insetLeft={16} theme={theme} />
            <View style={{ paddingHorizontal: 16, paddingVertical: 13, gap: 10 }}>
              <Text style={{ fontFamily: 'Ubuntu_500Medium', fontSize: 15, color: theme.text }}>
                Default Snooze Length
              </Text>
              <GlassSegmentedControl
                options={[3, 5, 10, 15].map((m) => ({ key: m, label: `${m}m` }))}
                value={settings.defaultSnooze || 5}
                onChange={(m) => {
                  haptic('light');
                  updateSettings({ defaultSnooze: m });
                }}
                theme={theme}
                height={38}
                accentTint
              />
            </View>
          </GlassGroupedSection>
        </GlassStagger>

        <GlassStagger index={4}>
          <GlassGroupedSection title="Tools & Info" theme={theme}>
            <GlassListRow
              icon="grid-outline"
              iconBg="#0A84FF"
              title="Home Screen Widgets"
              subtitle="5 live Liquid Glass widgets · Customize & pin"
              showChevron
              showSeparator
              theme={theme}
              right={
                <View
                  style={{
                    paddingHorizontal: 8,
                    paddingVertical: 3,
                    borderRadius: 999,
                    backgroundColor: withAlpha('#FF9F0A', isDark ? 0.22 : 0.16),
                    borderWidth: 1,
                    borderColor: withAlpha('#FF9F0A', 0.45),
                  }}
                >
                  <Text
                    style={{
                      fontFamily: 'Ubuntu_700Bold',
                      fontSize: 9.5,
                      letterSpacing: 0.6,
                      color: '#FF9F0A',
                    }}
                  >
                    EXPERIMENTAL
                  </Text>
                </View>
              }
              onPress={() => {
                haptic('light');
                router.push('/widgets');
              }}
            />
            <GlassListRow
              icon="calendar-outline"
              iconBg="#FF9F0A"
              title="Holidays & Skip Days"
              subtitle="Auto-skip repeating alarms on dates"
              value={`${(settings.holidayDates || []).length} set`}
              showChevron
              showSeparator
              theme={theme}
              onPress={() => {
                haptic('light');
                setHolidaySheetOpen(true);
              }}
            />
            <GlassListRow
              icon="list-circle-outline"
              iconBg="#30D158"
              title="Morning Routine"
              subtitle="Chained countdown steps & editor"
              showChevron
              showSeparator
              theme={theme}
              onPress={() => {
                haptic('light');
                setRoutineOpen(true);
              }}
            />
            <GlassListRow
              icon="options-outline"
              iconBg="#BF5AF2"
              title="Ambient Sound Mixer"
              subtitle="Layer rain, brown noise & chimes"
              showChevron
              showSeparator
              theme={theme}
              onPress={() => {
                haptic('light');
                setMixerSheetOpen(true);
              }}
            />
            <GlassListRow
              icon="time-outline"
              iconBg="#30D158"
              title="Wake History"
              value={`${history.length} logs`}
              showChevron
              showSeparator
              theme={theme}
              onPress={() => {
                haptic('light');
                setHistoryModalOpen(true);
              }}
            />
            <GlassListRow
              icon="information-circle"
              iconBg="#64D2FF"
              title={t('settings.about', 'About Mornix')}
              showChevron
              theme={theme}
              onPress={() => {
                haptic('light');
                router.push('/about');
              }}
            />
          </GlassGroupedSection>
        </GlassStagger>

        <GlassStagger index={5}>
          <GlassGroupedSection title="Data & Backup" theme={theme}>
            <GlassListRow
              icon="download-outline"
              iconBg="#0A84FF"
              title={t('settings.exportData', 'Export Backup')}
              showChevron
              showSeparator
              theme={theme}
              onPress={handleExportData}
            />
            <GlassListRow
              icon="cloud-upload-outline"
              iconBg="#32ADE6"
              title={t('settings.importData', 'Import Backup')}
              showChevron
              showSeparator
              theme={theme}
              onPress={handleImportData}
            />
            <GlassListRow
              icon="refresh-outline"
              iconBg="#8E8E93"
              title="Replay Welcome Guide"
              showChevron
              showSeparator
              theme={theme}
              testID="replay-onboarding-button"
              onPress={handleReplayOnboarding}
            />
            <GlassListRow
              icon="analytics-outline"
              iconBg="#64D2FF"
              title="Anonymous Diagnostics"
              subtitle="Opt-in crash logging (off by default)"
              showSeparator
              theme={theme}
              right={
                <GlowSwitch
                  value={settings.analyticsEnabled === true}
                  onValueChange={(v) => {
                    haptic('light');
                    updateSettings({ analyticsEnabled: v });
                  }}
                  theme={theme}
                />
              }
            />
            <GlassListRow
              icon="trash"
              iconBg="#FF453A"
              title={t('settings.resetAllData', 'Reset All Data')}
              danger
              theme={theme}
              testID="reset-all-data-button"
              onPress={handleResetAllData}
            />
          </GlassGroupedSection>
        </GlassStagger>

        <GlassStagger index={6}>
          <GlassGroupedSection title="Legal" theme={theme}>
            <GlassListRow
              icon="shield-checkmark"
              iconBg="#30D158"
              title="Privacy Policy"
              showChevron
              showSeparator
              theme={theme}
              onPress={() => router.push('/privacy-policy')}
            />
            <GlassListRow
              icon="document-text"
              iconBg="#8E8E93"
              title="Terms of Service"
              showChevron
              theme={theme}
              onPress={() => router.push('/terms-of-service')}
            />
          </GlassGroupedSection>
        </GlassStagger>
      </ScrollView>

      {/* Theme Picker Sheet */}
      <GlassSheet
        visible={themeModalOpen}
        onClose={() => setThemeModalOpen(false)}
        title="Theme"
        subtitle="Pick a Liquid Glass finish"
        theme={theme}
        bottomInset={insets.bottom}
      >
        <ScrollView style={styles.sheetScroll} showsVerticalScrollIndicator={false}>
          <LiquidGlass tint={groupBg} intensity="subtle" radius={24}>
            {THEME_LIST.map((item, idx) => {
              const selected = settings.themeId === item.id;
              return (
                <View key={item.id}>
                  <Pressable
                    onPress={() => {
                      haptic('medium');
                      updateSettings({ themeId: item.id });
                      setThemeModalOpen(false);
                    }}
                    style={({ pressed }) => [styles.pickerRow, { opacity: pressed ? 0.65 : 1 }]}
                  >
                    <View
                      style={[
                        styles.themeSwatch,
                        { backgroundColor: item.accent, borderColor: withAlpha('#FFFFFF', 0.3) },
                      ]}
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.pickerTitle, { color: theme.text }]}>{item.name}</Text>
                      <Text style={[styles.pickerSub, { color: theme.textMuted }]}>{item.description}</Text>
                    </View>
                    {selected && <Ionicons name="checkmark-circle" size={22} color={theme.accent} />}
                  </Pressable>
                  {idx < THEME_LIST.length - 1 && <GlassSeparator insetLeft={64} theme={theme} />}
                </View>
              );
            })}
          </LiquidGlass>
        </ScrollView>
      </GlassSheet>

      {/* Language Picker Sheet */}
      <GlassSheet
        visible={languageModalOpen}
        onClose={() => setLanguageModalOpen(false)}
        title={t('settings.language', 'Language')}
        theme={theme}
        bottomInset={insets.bottom}
      >
        <ScrollView style={styles.sheetScroll} showsVerticalScrollIndicator={false}>
          <LiquidGlass tint={groupBg} intensity="subtle" radius={24}>
            {languages.map((item, idx) => {
              const selected = lang === item.code;
              return (
                <View key={item.code}>
                  <Pressable
                    testID={`language-option-${item.code}`}
                    onPress={() => {
                      haptic('light');
                      setLanguage(item.code);
                      setLanguageModalOpen(false);
                    }}
                    style={({ pressed }) => [styles.pickerRow, { opacity: pressed ? 0.65 : 1 }]}
                  >
                    <Text style={[styles.pickerTitle, { color: theme.text, flex: 1 }]}>
                      {item.label}
                    </Text>
                    {selected && <Ionicons name="checkmark-circle" size={22} color={theme.accent} />}
                  </Pressable>
                  {idx < languages.length - 1 && <GlassSeparator insetLeft={18} theme={theme} />}
                </View>
              );
            })}
          </LiquidGlass>
        </ScrollView>
      </GlassSheet>

      {/* Default Sound Picker Sheet */}
      <GlassSheet
        visible={soundModalOpen}
        onClose={() => setSoundModalOpen(false)}
        title={t('settings.defaultSound', 'Default Sound')}
        theme={theme}
        bottomInset={insets.bottom}
      >
        <ScrollView style={styles.sheetScroll} showsVerticalScrollIndicator={false}>
          <LiquidGlass tint={groupBg} intensity="subtle" radius={24}>
            {ALARM_SOUNDS.map((sound, idx) => {
              const selected = (settings.defaultSound || 'morning_clock') === sound.id;
              return (
                <View key={sound.id}>
                  <Pressable
                    onPress={() => {
                      haptic('light');
                      updateSettings({ defaultSound: sound.id });
                      setSoundModalOpen(false);
                    }}
                    style={({ pressed }) => [styles.pickerRow, { opacity: pressed ? 0.65 : 1 }]}
                  >
                    <Text style={[styles.pickerTitle, { color: theme.text, flex: 1 }]}>
                      {sound.name}
                    </Text>
                    {selected && <Ionicons name="checkmark-circle" size={22} color={theme.accent} />}
                  </Pressable>
                  {idx < ALARM_SOUNDS.length - 1 && <GlassSeparator insetLeft={18} theme={theme} />}
                </View>
              );
            })}
          </LiquidGlass>
        </ScrollView>
      </GlassSheet>

      {/* Wake History Sheet */}
      <GlassSheet
        visible={historyModalOpen}
        onClose={() => setHistoryModalOpen(false)}
        title="Wake History"
        subtitle={`${history.length} total logs`}
        theme={theme}
        bottomInset={insets.bottom}
      >
        <ScrollView style={styles.sheetScroll} showsVerticalScrollIndicator={false}>
          {history.length === 0 ? (
            <Text style={[styles.emptyHistory, { color: theme.textMuted }]}>
              No wake history yet.
            </Text>
          ) : (
            <>
              <LiquidGlass tint={groupBg} intensity="subtle" radius={24}>
                {history.slice(0, 25).map((entry, idx) => (
                  <View key={entry.id || idx}>
                    <View style={styles.pickerRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.pickerTitle, { color: theme.text }]}>
                          {entry.label || 'Alarm'}
                        </Text>
                        <Text style={[styles.pickerSub, { color: theme.textMuted }]}>
                          {entry.snoozeCount ? `${entry.snoozeCount} snooze` : 'On time'}
                        </Text>
                      </View>
                    </View>
                    {idx < Math.min(24, history.length - 1) && (
                      <GlassSeparator insetLeft={18} theme={theme} />
                    )}
                  </View>
                ))}
              </LiquidGlass>
              <Pressable
                onPress={() => {
                  showAlert('Clear History', 'Remove all wake history logs?', [
                    { text: 'Cancel', style: 'cancel' },
                    {
                      text: 'Clear',
                      style: 'destructive',
                      onPress: () => {
                        clearHistory();
                        setHistoryModalOpen(false);
                      },
                    },
                  ]);
                }}
                style={[
                  styles.clearBtn,
                  { backgroundColor: withAlpha(theme.danger, 0.14) },
                ]}
              >
                <Text style={[styles.clearBtnText, { color: theme.danger }]}>Clear History</Text>
              </Pressable>
            </>
          )}
        </ScrollView>
      </GlassSheet>

      {showOnboarding && (
        <OnboardingFlow
          visible={showOnboarding}
          onComplete={() => setShowOnboarding(false)}
        />
      )}

      <MorningRoutineModal
        visible={routineOpen}
        onClose={() => setRoutineOpen(false)}
        theme={theme}
        steps={settings.morningRoutineSteps}
        onUpdateSteps={(steps) => updateSettings({ morningRoutineSteps: steps })}
        haptic={haptic}
      />

      <HolidayCalendarSheet
        visible={holidaySheetOpen}
        onClose={() => setHolidaySheetOpen(false)}
        theme={theme}
        holidayDates={settings.holidayDates || []}
        onChangeDates={(dates) => updateSettings({ holidayDates: dates })}
        haptic={haptic}
        bottomInset={insets.bottom}
      />

      <SoundMixerSheet
        visible={mixerSheetOpen}
        onClose={() => setMixerSheetOpen(false)}
        theme={theme}
        volumes={settings.mixerVolumes}
        onVolumesChange={(vols) => updateSettings({ mixerVolumes: vols })}
        haptic={haptic}
        bottomInset={insets.bottom}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  headerWrap: {
    paddingHorizontal: 16,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  sheetScroll: {
    paddingHorizontal: 20,
    maxHeight: 420,
  },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  themeSwatch: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
  },
  pickerTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15.5,
  },
  pickerSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12.5,
    marginTop: 2,
  },
  emptyHistory: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 14.5,
    textAlign: 'center',
    paddingVertical: 30,
  },
  clearBtn: {
    marginTop: 14,
    borderRadius: 999,
    paddingVertical: 13,
    alignItems: 'center',
  },
  clearBtnText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 15,
  },
});
