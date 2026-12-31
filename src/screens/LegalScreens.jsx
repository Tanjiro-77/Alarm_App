import React, { createContext, useContext, useMemo } from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useAlarmStore } from '../context/AlarmContext';
import { LiquidGlass, isLightSurface, withAlpha } from '../components/LiquidGlass';
import { CHALLENGE_TYPES } from '../constants/challenges';

export const PRIVACY_CONTACT_EMAIL = 'arnavkhari.77@gmail.com';
export const LEGAL_CONTACT_EMAIL = 'arnavkhari.77@gmail.com';

const LAST_UPDATED = 'December 29, 2026';
const APP_VERSION = '1.0.2';
const WAKE_MISSIONS = CHALLENGE_TYPES.filter((c) => c.id !== 'none');
const WAKE_MISSION_COUNT = WAKE_MISSIONS.length;

const LegalThemeContext = createContext(null);

function resolveLegalColors(theme) {
  const t = theme || {};
  const isLight = typeof t.isDark === 'boolean' ? !t.isDark : isLightSurface(t.bg || '#000000');
  const accent = t.accent || (isLight ? '#007AFF' : '#0A84FF');
  const accentEnd = t.accentGradEnd || t.secondary || (isLight ? '#5E5CE6' : '#64D2FF');
  const success = t.success || (isLight ? '#158F61' : '#30D158');
  const warning = t.warning || (isLight ? '#C97B12' : '#F5B041');
  const info = t.info || (isLight ? '#0284C7' : '#64D2FF');
  const secondary = t.secondary || (isLight ? '#B87A14' : '#FF9F0A');
  const bg = t.bg || (isLight ? '#F2F2F7' : '#000000');
  const bgSecondary = t.bgSecondary || (isLight ? '#FAF8F4' : '#141416');
  const card = t.card || (isLight ? '#FFFFFF' : '#1C1C1E');
  const sunken = t.surfaceSunken || (isLight ? 'rgba(118,118,128,0.12)' : '#0C0C0E');
  const border = t.cardBorder || (isLight ? 'rgba(60, 60, 67, 0.10)' : 'rgba(255,255,255,0.095)');
  const text = t.text || (isLight ? '#000000' : '#FAFAF9');
  const textSecondary = t.textSecondary || (isLight ? '#4A4A55' : '#B4B4BF');
  const textMuted = t.textMuted || (isLight ? '#7A7A86' : '#72727F');

  return {
    theme: {
      ...t,
      bg,
      bgSecondary,
      card,
      surfaceSunken: sunken,
      cardBorder: border,
      text,
      textSecondary,
      textMuted,
      accent,
      accentGradEnd: accentEnd,
      success,
      warning,
      info,
      secondary,
      isDark: !isLight,
    },
    isLight,
    accent,
    accentEnd,
    success,
    warning,
    info,
    secondary,
    glassTint: isLight ? 'light' : t.id === 'obsidian' ? 'dark' : card,
    headerBg: bgSecondary,
    border,
    sunken,
  };
}

function LegalScreenLayout({
  title,
  subtitle,
  documentId,
  heroIcon,
  heroSummary,
  highlights,
  sectionCount,
  children,
}) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { theme } = useAlarmStore();

  const ctx = useMemo(() => resolveLegalColors(theme), [theme]);
  const {
    theme: t,
    isLight,
    accent,
    accentEnd,
    headerBg,
    border,
    sunken,
  } = ctx;

  const handleBack = () => {
    if (router.canGoBack?.()) {
      router.back();
    } else {
      router.replace('/');
    }
  };

  return (
    <LegalThemeContext.Provider value={ctx}>
      <SafeAreaView edges={['top', 'bottom']} style={[styles.container, { backgroundColor: t.bg }]}>
        {/* Crisp Sticky Editorial Header */}
        <View
          style={[
            styles.stickyHeader,
            {
              backgroundColor: headerBg,
              borderBottomColor: border,
              paddingTop: 8,
            },
          ]}
        >
          <View style={styles.headerRow}>
            <Pressable
              onPress={handleBack}
              hitSlop={10}
              style={({ pressed }) => [
                styles.headerSquareBtn,
                {
                  backgroundColor: t.card,
                  borderColor: border,
                  opacity: pressed ? 0.72 : 1,
                  transform: [{ scale: pressed ? 0.94 : 1 }],
                },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Go back"
            >
              <Ionicons name="chevron-back" size={19} color={t.text} />
            </Pressable>

            <View style={styles.headerCenter}>
              <View style={styles.headerEyebrowRow}>
                <View style={[styles.headerLed, { backgroundColor: accent }]} />
                <Text style={[styles.headerEyebrow, { color: accent }]} numberOfLines={1}>
                  LEGAL · {documentId}
                </Text>
              </View>
              <Text
                style={[styles.headerTitle, { color: t.text }]}
                accessibilityRole="header"
                numberOfLines={1}
              >
                {title}
              </Text>
            </View>

            <View
              style={[
                styles.headerEmblemBtn,
                {
                  backgroundColor: withAlpha(accent, isLight ? 0.1 : 0.15),
                  borderColor: withAlpha(accent, isLight ? 0.28 : 0.36),
                },
              ]}
              accessible={false}
            >
              <Ionicons name={heroIcon} size={17} color={accent} />
            </View>
          </View>
        </View>

        <ScrollView
          contentContainerStyle={[
            styles.content,
            {
              paddingTop: 14,
              paddingBottom: Math.max(insets.bottom, 20) + 38,
            },
          ]}
          showsVerticalScrollIndicator={false}
        >
          {/* Editorial Document Hero Card */}
          <LiquidGlass
            tint={ctx.glassTint}
            intensity="elevated"
            radius={26}
            accentColor={accent}
            borderColor={border}
            specular={false}
            contentStyle={styles.heroOuter}
          >
            <LinearGradient
              pointerEvents="none"
              colors={[accent, accentEnd]}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={styles.heroTopStrip}
            />

            {/* Classification Metadata Strip */}
            <View
              style={[
                styles.classificationStrip,
                { backgroundColor: sunken, borderBottomColor: border },
              ]}
            >
              <View style={styles.classCell}>
                <Text style={[styles.classLabel, { color: t.textMuted }]}>
                  LAST UPDATED
                </Text>
                <Text
                  style={[styles.classValue, { color: t.text }]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  {LAST_UPDATED}
                </Text>
              </View>
              <View style={[styles.classCell, { borderLeftWidth: 1, borderLeftColor: border }]}>
                <Text style={[styles.classLabel, { color: t.textMuted }]}>
                  DOCUMENT ID
                </Text>
                <Text style={[styles.classValue, { color: accent }]} numberOfLines={1}>
                  {documentId}
                </Text>
              </View>
            </View>

            <View style={styles.heroBody}>
              <View style={styles.heroTitleRow}>
                <View
                  style={[
                    styles.heroIconWrap,
                    {
                      backgroundColor: withAlpha(accent, isLight ? 0.1 : 0.15),
                      borderColor: withAlpha(accent, isLight ? 0.28 : 0.36),
                    },
                  ]}
                >
                  <Ionicons name={heroIcon} size={20} color={accent} />
                </View>
                <View style={styles.flex}>
                  <Text style={[styles.heroTitle, { color: t.text }]}>{title}</Text>
                  {subtitle ? (
                    <Text style={[styles.heroSubtitle, { color: t.textMuted }]} numberOfLines={1}>
                      {subtitle}
                    </Text>
                  ) : null}
                </View>
              </View>

              <Text style={[styles.heroSummary, { color: t.textSecondary }]}>
                {heroSummary}
              </Text>

              {Array.isArray(highlights) && highlights.length > 0 && (
                <View style={styles.highlightGrid}>
                  {highlights.map((item) => {
                    const chipColor = item.tone ? t[item.tone] || accent : item.color || accent;
                    return (
                      <View
                        key={item.label}
                        style={[
                          styles.highlightChip,
                          {
                            backgroundColor: sunken,
                            borderColor: withAlpha(chipColor, isLight ? 0.28 : 0.34),
                          },
                        ]}
                      >
                        <Ionicons name={item.icon} size={12.5} color={chipColor} />
                        <Text
                          style={[styles.highlightChipText, { color: t.text }]}
                          numberOfLines={1}
                        >
                          {item.label}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              )}
            </View>
          </LiquidGlass>

          {/* Document Section Counter Rule */}
          <View style={styles.indexRuleRow}>
            <View style={[styles.indexLed, { backgroundColor: accent }]} />
            <Text style={[styles.indexRuleLabel, { color: t.textMuted }]}>
              STATUTORY & PRODUCT TERMS
            </Text>
            <View style={[styles.indexLine, { backgroundColor: border }]} />
            <Text style={[styles.indexRuleCount, { color: accent }]}>
              {String(sectionCount).padStart(2, '0')} SECTIONS
            </Text>
          </View>

          {children}

          {/* Support Footer Colophon Panel */}
          <LiquidGlass
            tint={ctx.glassTint}
            intensity="regular"
            radius={24}
            borderColor={border}
            specular={false}
            contentStyle={styles.supportFooterCard}
          >
            <View style={styles.supportFooterTop}>
              <View style={styles.supportFooterBadgeRow}>
                <View style={[styles.indexLed, { backgroundColor: ctx.success }]} />
                <Text style={[styles.supportFooterEyebrow, { color: accent }]}>
                  DOCUMENT COLOPHON
                </Text>
              </View>
              <Text style={[styles.supportFooterMeta, { color: t.textMuted }]}>
                {documentId} · v{APP_VERSION} · {Platform.OS.toUpperCase()}
              </Text>
            </View>
            <Text style={[styles.supportFooterDesc, { color: t.textSecondary }]}>
              Mornix operates offline-first with zero ads and zero tracking SDKs. All changes to this document are published directly inside the app.
            </Text>
            <Text style={[styles.footerNote, { color: t.textMuted, borderTopColor: border }]}>
              MORNIX · ZERO ADS · OFFLINE-FIRST
            </Text>
          </LiquidGlass>
        </ScrollView>
      </SafeAreaView>
    </LegalThemeContext.Provider>
  );
}

/**
 * Privacy Policy Screen
 */
export function PrivacyPolicyScreen() {
  return (
    <LegalScreenLayout
      title="Privacy Policy"
      subtitle={`v${APP_VERSION} · Zero Ads · Local-First`}
      documentId="MRX-PRIV-102"
      sectionCount={9}
      heroIcon="shield-checkmark-outline"
      heroSummary="Mornix is built to keep your mornings private: zero ads, offline-first local storage, keyless Open-Meteo weather with optional GPS, and strictly opt-in diagnostics."
      highlights={[
        { label: 'Zero Ads', icon: 'ban-outline', tone: 'success' },
        { label: 'Offline-First', icon: 'cloud-offline-outline', tone: 'accent' },
        { label: 'Keyless Weather', icon: 'partly-sunny-outline', tone: 'warning' },
        { label: 'Opt-in Diagnostics', icon: 'analytics-outline', tone: 'info' },
      ]}
    >
      <LegalSection number="01" title="Data We Collect">
        <LegalParagraph>
          Mornix is designed as an <BoldText>offline-first</BoldText> app with{' '}
          <BoldText>zero ads</BoldText> and no user accounts. Your alarm and routine data stays
          directly on your device.
        </LegalParagraph>
        <LegalSubBlock title="Stored locally on your device">
          <LegalList>
            <LegalListItem>Alarm configurations (times, labels, sounds, repeat patterns, missions)</LegalListItem>
            <LegalListItem>Alarm history (dismissal times, snooze counts, wake stats)</LegalListItem>
            <LegalListItem>Timer, stopwatch, and Focus Studio session data</LegalListItem>
            <LegalListItem>Sleep routine schedules and world clock city selections</LegalListItem>
            <LegalListItem>App preferences (theme, haptics, 24-hour format) and custom imported sounds</LegalListItem>
          </LegalList>
        </LegalSubBlock>
        <LegalSubBlock title="Never collected">
          <LegalList>
            <LegalListItem>Names, emails, accounts, or personal identification information</LegalListItem>
            <LegalListItem>Advertising identifiers or cross-app tracking profiles</LegalListItem>
            <LegalListItem>Contact lists, messages, call logs, or background location history</LegalListItem>
          </LegalList>
        </LegalSubBlock>
        <LegalParagraph>
          <BoldText>Optional diagnostics (off by default):</BoldText> Crash reports and anonymous
          usage events are sent only if you explicitly enable{' '}
          <BoldText>Share Anonymous Diagnostics</BoldText> in Settings. Payloads strip emails,
          phone numbers, and long identifiers, exclude alarm labels, contacts, precise location,
          and accounts, and can be disabled anytime.
        </LegalParagraph>
      </LegalSection>

      <LegalSection number="02" title="How We Use Your Data">
        <LegalParagraph>
          All local data is used solely to power core Mornix features on your device:
        </LegalParagraph>
        <LegalList>
          <LegalListItem>Schedule and trigger alarms reliably, including after device restarts</LegalListItem>
          <LegalListItem>Display alarm history, streaks, and wake consistency analytics</LegalListItem>
          <LegalListItem>Persist your chosen theme, sound library, timers, and sleep routines</LegalListItem>
          <LegalListItem>
            Power all {WAKE_MISSION_COUNT} wake-up missions (Math Problems, Memory Sequence, Shake
            Phone, Scan QR Code, Tap NFC Tag, Scan Barcode, Typing Affirmation, Walk Steps, and
            Photo Spot)
          </LegalListItem>
          <LegalListItem>Fetch optional live local weather and air quality when you request it</LegalListItem>
        </LegalList>
      </LegalSection>

      <LegalSection number="03" title="Offline-First Storage & Security">
        <LegalParagraph>
          Mornix works <BoldText>offline-first</BoldText>. Core alarms, timers, stopwatch, sleep
          sounds, Focus Studio, world clock, and all {WAKE_MISSION_COUNT} wake-up missions operate
          entirely offline without requiring an internet connection.
        </LegalParagraph>
        <LegalParagraph>
          Your data is saved locally in your device&apos;s private app sandbox using{' '}
          <BoldText>AsyncStorage</BoldText> (Android SharedPreferences / iOS UserDefaults with Data
          Protection). Mornix does not maintain cloud accounts or sync your alarms to our servers.
        </LegalParagraph>
        <LegalParagraph>
          Network requests occur only for features you explicitly trigger or enable: optional live
          weather lookups and opt-in diagnostics.
        </LegalParagraph>
      </LegalSection>

      <LegalSection number="04" title="Permissions">
        <LegalParagraph>
          Mornix requests device permissions only when needed for the feature you use:
        </LegalParagraph>
        <LegalList>
          <LegalListItem>
            <BoldText>Notifications:</BoldText> Required to deliver alarm alerts and timers when the
            app is closed
          </LegalListItem>
          <LegalListItem>
            <BoldText>Exact Alarms (Android):</BoldText> Required for precise, on-time alarm
            scheduling
          </LegalListItem>
          <LegalListItem>
            <BoldText>Location (Optional GPS):</BoldText> Requested only if you choose live local
            weather via Open-Meteo; you can skip GPS and search any city manually
          </LegalListItem>
          <LegalListItem>
            <BoldText>Camera:</BoldText> Used only when you start a Scan QR Code, Scan Barcode, or
            Photo Spot mission
          </LegalListItem>
          <LegalListItem>
            <BoldText>Motion / Accelerometer / Pedometer:</BoldText> Used only for Shake Phone and
            Walk Steps wake-up missions
          </LegalListItem>
          <LegalListItem>
            <BoldText>NFC:</BoldText> Used only when you configure or run a Tap NFC Tag mission
          </LegalListItem>
          <LegalListItem>
            <BoldText>Microphone Explicitly Blocked:</BoldText> <BoldText>RECORD_AUDIO</BoldText> is
            blocked in Android manifests — Mornix never records audio or listens in the background
          </LegalListItem>
          <LegalListItem>
            <BoldText>Files / Media:</BoldText> Used only when importing custom alarm sounds or
            exporting/importing a JSON backup
          </LegalListItem>
        </LegalList>
        <LegalParagraph>
          You can revoke any optional permission anytime in your device settings. Core alarm
          functionality continues to operate with system notifications.
        </LegalParagraph>
      </LegalSection>

      <LegalSection number="05" title="Third-Party Services & Weather">
        <LegalParagraph>
          Mornix contains <BoldText>zero ads</BoldText>, zero ad networks, and zero third-party
          tracking SDKs.
        </LegalParagraph>
        <LegalList>
          <LegalListItem>
            <BoldText>Keyless Live Weather (Open-Meteo):</BoldText> When you choose to load weather
            or air quality, Mornix fetches forecasts directly from Open-Meteo with no API key
            required. Optional GPS coordinates (or the city you search) are sent solely to retrieve
            the forecast and are never stored by Mornix on any server. (Custom builds may optionally
            configure OpenWeatherMap instead.)
          </LegalListItem>
          <LegalListItem>
            <BoldText>Opt-in Diagnostics (Sentry / Endpoint):</BoldText> Only when you explicitly
            toggle <BoldText>Share Anonymous Diagnostics</BoldText> on in Settings — and only when a
            transport is configured in the build — crash reports may be processed by Sentry and/or
            anonymous usage events sent to the configured endpoint.
          </LegalListItem>
        </LegalList>
        <LegalParagraph>
          No personal data is sold, rented, or shared with advertisers or data brokers.
        </LegalParagraph>
      </LegalSection>

      <LegalSection number="06" title="Data Export & Deletion">
        <LegalParagraph>
          You stay in complete control of everything stored on your device:
        </LegalParagraph>
        <LegalList>
          <LegalListItem>
            Export a JSON backup anytime via <BoldText>Settings → Export All Data</BoldText>
          </LegalListItem>
          <LegalListItem>
            Restore a previous backup via <BoldText>Settings → Import Data</BoldText>
          </LegalListItem>
          <LegalListItem>
            Delete individual alarms, timers, or history entries directly in the app
          </LegalListItem>
          <LegalListItem>
            Wipe everything locally via <BoldText>Settings → Reset All Data</BoldText> or by
            uninstalling Mornix
          </LegalListItem>
        </LegalList>
      </LegalSection>

      <LegalSection number="07" title="Children's Privacy">
        <LegalParagraph>
          Mornix is not directed at children under 13, and we do not knowingly collect personal
          information from children. If you believe a child has submitted personal information via
          email or another channel, please contact us so we can delete it.
        </LegalParagraph>
      </LegalSection>

      <LegalSection number="08" title="Changes to This Policy">
        <LegalParagraph>
          We may update this Privacy Policy as Mornix evolves. Updates appear directly inside the
          app with a revised &ldquo;Last updated&rdquo; date. Continued use of Mornix after changes
          take effect indicates acceptance of the updated policy.
        </LegalParagraph>
      </LegalSection>

      <LegalSection number="09" title="Contact Us" isLast>
        <LegalParagraph>
          Questions about privacy, permissions, or how Mornix handles your data? Reach out directly:
        </LegalParagraph>
        <ContactPill
          email={PRIVACY_CONTACT_EMAIL}
          label="Email Privacy Support"
        />
      </LegalSection>
    </LegalScreenLayout>
  );
}

/**
 * Terms of Service Screen
 */
export function TermsOfServiceScreen() {
  return (
    <LegalScreenLayout
      title="Terms of Service"
      subtitle={`v${APP_VERSION} · Clear · Ad-Free · Fair`}
      documentId="MRX-TOS-102"
      sectionCount={13}
      heroIcon="document-text-outline"
      heroSummary={`Simple, honest terms for using Mornix — zero ads, offline-first alarms, ${WAKE_MISSION_COUNT} wake-up missions, keyless Open-Meteo weather, and optional diagnostics.`}
      highlights={[
        { label: 'Zero Ads', icon: 'ban-outline', tone: 'success' },
        { label: `${WAKE_MISSION_COUNT} Wake Missions`, icon: 'flash-outline', tone: 'warning' },
        { label: 'Offline-First', icon: 'cloud-offline-outline', tone: 'accent' },
        { label: 'Opt-in Telemetry', icon: 'analytics-outline', tone: 'info' },
      ]}
    >
      <LegalSection number="01" title="Acceptance of Terms">
        <LegalParagraph>
          By downloading and using Mornix (&ldquo;the App&rdquo;), you agree to these Terms of
          Service (&ldquo;Terms&rdquo;). If you do not agree, please uninstall and stop using the
          App.
        </LegalParagraph>
      </LegalSection>

      <LegalSection number="02" title="License & Ad-Free Promise">
        <LegalParagraph>
          Subject to these Terms, we grant you a limited, non-exclusive, non-transferable,
          revocable license to use Mornix on devices you own or control for personal, non-commercial
          purposes.
        </LegalParagraph>
        <LegalParagraph>
          Mornix is provided with <BoldText>zero ads</BoldText> and all {WAKE_MISSION_COUNT}{' '}
          wake-up missions included without pop-up interruptions during wake-up flows.
        </LegalParagraph>
      </LegalSection>

      <LegalSection number="03" title="Restrictions">
        <LegalParagraph>You agree not to:</LegalParagraph>
        <LegalList>
          <LegalListItem>Reverse engineer, decompile, or disassemble the App</LegalListItem>
          <LegalListItem>Modify, adapt, or create derivative works based on the App</LegalListItem>
          <LegalListItem>Distribute, sublicense, lease, or sell the App</LegalListItem>
          <LegalListItem>Use the App for any unlawful or unauthorized purpose</LegalListItem>
          <LegalListItem>Remove or alter any proprietary notices or attributions</LegalListItem>
        </LegalList>
      </LegalSection>

      <LegalSection number="04" title="Alarm Reliability Disclaimer">
        <LegalParagraph>
          <BoldText>IMPORTANT:</BoldText> Mornix is an offline-first software app that depends on
          your operating system&apos;s alarm, audio, and notification services. While engineered
          for reliability, we cannot guarantee 100% alarm delivery due to factors including:
        </LegalParagraph>
        <LegalList>
          <LegalListItem>Operating system restrictions (Doze mode, OEM battery optimization)</LegalListItem>
          <LegalListItem>Device power state (powered off, depleted battery, silent hardware modes)</LegalListItem>
          <LegalListItem>System updates, force-stops, or unexpected OS crashes</LegalListItem>
          <LegalListItem>Revoked notification or exact-alarm permissions</LegalListItem>
          <LegalListItem>Manual clock, time zone, or daylight saving adjustments</LegalListItem>
        </LegalList>
        <LegalSubBlock title="Critical wake-up notice">
          <LegalParagraph>
            <BoldText>Do not rely solely on Mornix for critical wake-up needs</BoldText> (medical,
            safety, exams, flights, or emergency duties). Always keep a backup alarm method.
          </LegalParagraph>
        </LegalSubBlock>
      </LegalSection>

      <LegalSection number="05" title="Wake-Up Missions, Health & Safety">
        <LegalParagraph>
          Motion sensors are used only for optional physical missions such as Shake Phone and Walk
          Steps. Move carefully when completing physical, camera, QR, barcode, or NFC missions
          while groggy, and avoid placing obstacles in dark rooms.
        </LegalParagraph>
        <LegalParagraph>
          Mornix is not a medical device and is not intended to diagnose, treat, cure, or prevent
          any sleep or health condition. Consult a qualified healthcare professional for sleep
          disorders.
        </LegalParagraph>
      </LegalSection>

      <LegalSection number="06" title="Optional Weather & Diagnostics">
        <LegalParagraph>
          Live weather and air quality features are optional and powered by keyless{' '}
          <BoldText>Open-Meteo</BoldText> forecasts using optional GPS or manual city search.
          Forecast accuracy and availability depend on third-party weather providers and network
          connectivity.
        </LegalParagraph>
        <LegalParagraph>
          Anonymous diagnostics and crash reporting are strictly <BoldText>opt-in</BoldText> and
          disabled by default in Settings.
        </LegalParagraph>
      </LegalSection>

      <LegalSection number="07" title="Intellectual Property">
        <LegalParagraph>
          The App — including its code, interface design, text, graphics, and bundled assets — is
          owned by or licensed to Mornix and protected by applicable copyright and intellectual
          property laws. Built-in alarm and sleep sounds remain licensed from their respective
          creators. Custom sounds you import remain your property.
        </LegalParagraph>
      </LegalSection>

      <LegalSection number="08" title="No Warranty">
        <LegalParagraph>
          THE APP IS PROVIDED &ldquo;AS IS&rdquo; AND &ldquo;AS AVAILABLE&rdquo; WITHOUT WARRANTIES
          OF ANY KIND, EITHER EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO IMPLIED WARRANTIES OF
          MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, AND NON-INFRINGEMENT.
        </LegalParagraph>
      </LegalSection>

      <LegalSection number="09" title="Limitation of Liability">
        <LegalParagraph>
          TO THE MAXIMUM EXTENT PERMITTED BY LAW, IN NO EVENT SHALL MORNIX BE LIABLE FOR ANY
          INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, INCLUDING WITHOUT
          LIMITATION, LOSS OF PROFITS, DATA, OR USE, ARISING OUT OF OR RELATED TO YOUR USE OF THE
          APP.
        </LegalParagraph>
      </LegalSection>

      <LegalSection number="10" title="Indemnification">
        <LegalParagraph>
          You agree to indemnify and hold harmless Mornix from any claims, damages, or expenses
          arising from your use of the App in violation of these Terms or applicable law.
        </LegalParagraph>
      </LegalSection>

      <LegalSection number="11" title="Governing Law">
        <LegalParagraph>
          These Terms shall be governed by the laws of the jurisdiction where the developer is
          based, without regard to conflict of law principles.
        </LegalParagraph>
      </LegalSection>

      <LegalSection number="12" title="Changes to Terms">
        <LegalParagraph>
          We may update these Terms as the App evolves. Updated Terms will be posted inside the App
          with a revised date. Your continued use constitutes acceptance of the updated Terms.
        </LegalParagraph>
      </LegalSection>

      <LegalSection number="13" title="Contact" isLast>
        <LegalParagraph>
          For questions about these Terms or Mornix, get in touch directly:
        </LegalParagraph>
        <ContactPill
          email={LEGAL_CONTACT_EMAIL}
          label="Email Developer"
        />
      </LegalSection>
    </LegalScreenLayout>
  );
}

// ============================================
// Helper Components
// ============================================

function useLegalContext(propTheme) {
  const ctx = useContext(LegalThemeContext);
  if (propTheme) {
    return resolveLegalColors(propTheme);
  }
  return ctx || resolveLegalColors(null);
}

function LegalSection({ number, title, children, theme, isLast = false }) {
  const ctx = useLegalContext(theme);
  const { theme: t, isLight, accent, accentEnd, glassTint, border } = ctx;

  return (
    <LiquidGlass
      tint={glassTint}
      intensity="regular"
      radius={24}
      borderColor={isLast ? withAlpha(accent, isLight ? 0.3 : 0.38) : border}
      specular={false}
      contentStyle={styles.sectionOuter}
    >
      {isLast && (
        <LinearGradient
          pointerEvents="none"
          colors={[accent, accentEnd]}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={styles.sectionTopAccent}
        />
      )}
      <View style={styles.sectionBody}>
        <View style={[styles.sectionHeaderRow, { borderBottomColor: border }]}>
          {number ? (
            <View
              style={[
                styles.numberBadge,
                {
                  backgroundColor: withAlpha(accent, isLight ? 0.1 : 0.15),
                  borderColor: withAlpha(accent, isLight ? 0.28 : 0.36),
                },
              ]}
            >
              <Text style={[styles.numberBadgeText, { color: accent }]}>{number}</Text>
            </View>
          ) : null}
          <Text
            style={[styles.sectionTitle, { color: t.text }]}
            accessibilityRole="header"
          >
            {title}
          </Text>
          {isLast ? (
            <View style={[styles.sectionEndLed, { backgroundColor: accent }]} />
          ) : null}
        </View>

        <View style={styles.sectionContent}>{children}</View>
      </View>
    </LiquidGlass>
  );
}

function LegalSubBlock({ title, children, theme }) {
  const { theme: t, sunken, border, accent } = useLegalContext(theme);
  return (
    <View
      style={[
        styles.subBlock,
        {
          backgroundColor: sunken,
          borderColor: border,
          borderLeftColor: accent,
        },
      ]}
    >
      {title ? (
        <Text style={[styles.subBlockTitle, { color: t.text }]}>
          {title.toUpperCase()}
        </Text>
      ) : null}
      {children}
    </View>
  );
}

function LegalParagraph({ children, theme }) {
  const { theme: t } = useLegalContext(theme);
  return (
    <Text style={[styles.paragraph, { color: t.textSecondary }]}>
      {children}
    </Text>
  );
}

function LegalList({ children }) {
  return <View style={styles.list}>{children}</View>;
}

function LegalListItem({ children, theme }) {
  const { theme: t, accent } = useLegalContext(theme);
  return (
    <View style={styles.listItem}>
      <View
        style={[
          styles.bullet,
          { backgroundColor: accent },
        ]}
      />
      <Text style={[styles.listItemText, { color: t.textSecondary }]}>
        {children}
      </Text>
    </View>
  );
}

function BoldText({ children, theme }) {
  const { theme: t } = useLegalContext(theme);
  return (
    <Text style={{ fontFamily: 'Ubuntu_700Bold', color: t.text }}>
      {children}
    </Text>
  );
}

function ContactPill({ email, label, theme }) {
  const { theme: t, accent, isLight } = useLegalContext(theme);

  const handlePress = () => {
    Linking.openURL(`mailto:${email}`).catch(() => {});
  };

  return (
    <Pressable
      onPress={handlePress}
      accessibilityRole="link"
      accessibilityLabel={`${label}: ${email}`}
      style={({ pressed }) => [
        styles.contactPill,
        {
          backgroundColor: withAlpha(accent, isLight ? 0.08 : 0.13),
          borderColor: withAlpha(accent, isLight ? 0.28 : 0.36),
          opacity: pressed ? 0.78 : 1,
          transform: [{ scale: pressed ? 0.985 : 1 }],
        },
      ]}
    >
      <View
        style={[
          styles.contactIconWrap,
          {
            backgroundColor: withAlpha(accent, isLight ? 0.12 : 0.2),
            borderColor: withAlpha(accent, isLight ? 0.28 : 0.36),
          },
        ]}
      >
        <Ionicons name="mail-outline" size={17} color={accent} />
      </View>
      <View style={styles.contactTextWrap}>
        <Text style={[styles.contactLabel, { color: t.textMuted }]}>
          {label.toUpperCase()}
        </Text>
        <Text style={[styles.contactEmail, { color: accent }]} numberOfLines={1}>
          {email}
        </Text>
      </View>
      <Ionicons name="arrow-forward" size={16} color={accent} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },

  // Crisp Sticky Editorial Header
  stickyHeader: {
    borderBottomWidth: 1,
    paddingHorizontal: 16,
    paddingBottom: 12,
    zIndex: 20,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerSquareBtn: {
    width: 38,
    height: 38,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 1,
  },
  headerEyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  headerLed: {
    width: 5.5,
    height: 5.5,
    borderRadius: 3,
  },
  headerEyebrow: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.4,
    fontVariant: ['tabular-nums'],
  },
  headerTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 17.5,
    letterSpacing: -0.45,
  },
  headerEmblemBtn: {
    width: 38,
    height: 38,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },

  content: {
    paddingHorizontal: 16,
    gap: 13,
  },

  // Editorial Document Hero Card
  heroOuter: {
    padding: 0,
  },
  heroTopStrip: {
    height: 2.5,
    width: '100%',
  },
  classificationStrip: {
    flexDirection: 'row',
    borderBottomWidth: 1,
  },
  classCell: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 2,
  },
  classLabel: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 8.8,
    letterSpacing: 1.2,
  },
  classValue: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 11.5,
    letterSpacing: 0.3,
    fontVariant: ['tabular-nums'],
  },
  heroBody: {
    padding: 18,
    gap: 13,
  },
  heroTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  heroIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 22,
    letterSpacing: -0.6,
  },
  heroSubtitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11.5,
    marginTop: 1,
  },
  heroSummary: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13.75,
    lineHeight: 22,
  },
  highlightGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    paddingTop: 2,
  },
  highlightChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5.5,
    paddingHorizontal: 9,
    paddingVertical: 5.5,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  highlightChipText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10.5,
    letterSpacing: 0.25,
  },

  // Index Divider Rule
  indexRuleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
    marginBottom: -2,
  },
  indexLed: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  indexRuleLabel: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10,
    letterSpacing: 1.4,
  },
  indexLine: {
    flex: 1,
    height: 1,
  },
  indexRuleCount: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 0.9,
    fontVariant: ['tabular-nums'],
  },

  // Numbered Legal Sections
  sectionOuter: {
    padding: 0,
  },
  sectionTopAccent: {
    height: 2,
    width: '100%',
  },
  sectionBody: {
    padding: 18,
    gap: 13,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingBottom: 11,
    borderBottomWidth: 1,
  },
  numberBadge: {
    minWidth: 32,
    height: 24,
    paddingHorizontal: 6,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numberBadgeText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 11,
    letterSpacing: 0.6,
    fontVariant: ['tabular-nums'],
  },
  sectionTitle: {
    flex: 1,
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 15.5,
    letterSpacing: -0.25,
  },
  sectionEndLed: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  sectionContent: {
    gap: 11,
  },
  subBlock: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderLeftWidth: 3,
    padding: 13,
    gap: 8,
  },
  subBlockTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10.5,
    letterSpacing: 1.1,
  },
  paragraph: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13.75,
    lineHeight: 22.5,
  },
  list: {
    gap: 9,
    paddingLeft: 2,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  bullet: {
    width: 5,
    height: 5,
    borderRadius: 1,
    marginTop: 8.5,
    flexShrink: 0,
  },
  listItemText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13.4,
    lineHeight: 21.2,
    flex: 1,
  },

  // Contact Key
  contactPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    marginTop: 2,
  },
  contactIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactTextWrap: {
    flex: 1,
    gap: 1,
  },
  contactLabel: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.2,
    letterSpacing: 1.1,
  },
  contactEmail: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13.5,
  },

  // Support Colophon Footer
  supportFooterCard: {
    padding: 16,
    gap: 11,
  },
  supportFooterTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  supportFooterBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  supportFooterEyebrow: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.3,
  },
  supportFooterMeta: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.2,
    letterSpacing: 0.9,
    fontVariant: ['tabular-nums'],
  },
  supportFooterDesc: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12.6,
    lineHeight: 19,
  },
  footerNote: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.3,
    textAlign: 'center',
    paddingTop: 12,
    marginTop: 2,
    borderTopWidth: 1,
  },
});
