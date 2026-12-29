import React, { createContext, useContext, useMemo } from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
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
  const isLight = typeof t.isDark === 'boolean' ? !t.isDark : isLightSurface(t.bg || '#060811');
  const accent = t.accent || '#6394FF';
  const accentEnd = t.accentGradEnd || t.secondary || '#9A82FF';
  const success = t.success || '#4CC39B';

  return {
    theme: t,
    isLight,
    accent,
    accentEnd,
    success,
    glassTint: isLight ? 'light' : t.id === 'obsidian' ? 'dark' : t.card || 'dark',
    headerFill: isLight ? 'rgba(255,255,255,0.88)' : withAlpha(t.card || '#111728', 0.84),
    headerBorder: isLight ? 'rgba(15,23,42,0.09)' : withAlpha(accent, 0.2, 'rgba(218,232,255,0.18)'),
    headerRim: isLight ? 'rgba(255,255,255,0.96)' : 'rgba(232,242,255,0.38)',
    pillFill: isLight ? 'rgba(15,23,42,0.045)' : 'rgba(255,255,255,0.065)',
    pillBorder: isLight ? 'rgba(15,23,42,0.09)' : 'rgba(196,218,255,0.15)',
    cardBorder: isLight ? 'rgba(15,23,42,0.08)' : 'rgba(186,208,255,0.16)',
    divider: isLight ? 'rgba(15,23,42,0.07)' : 'rgba(196,218,255,0.11)',
    subBlockFill: isLight ? 'rgba(15,23,42,0.032)' : 'rgba(255,255,255,0.038)',
    subBlockBorder: isLight ? 'rgba(15,23,42,0.07)' : 'rgba(196,218,255,0.1)',
  };
}

function LegalScreenLayout({
  title,
  subtitle,
  heroIcon,
  heroSummary,
  highlights,
  children,
}) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { theme } = useAlarmStore();

  const ctx = useMemo(() => resolveLegalColors(theme), [theme]);
  const { isLight, accent, accentEnd, headerFill, headerBorder, headerRim, pillFill, pillBorder } =
    ctx;

  const handleBack = () => {
    if (router.canGoBack?.()) {
      router.back();
    } else {
      router.replace('/');
    }
  };

  return (
    <LegalThemeContext.Provider value={ctx}>
      <View style={[styles.container, { backgroundColor: theme.bg }]}>
        {/* Ambient caustic light wash — zero BlurViews */}
        <LinearGradient
          pointerEvents="none"
          colors={[
            withAlpha(accent, isLight ? 0.12 : 0.2),
            withAlpha(accentEnd, isLight ? 0.07 : 0.11),
            'transparent',
          ]}
          start={{ x: 0.1, y: 0 }}
          end={{ x: 0.9, y: 0.85 }}
          style={styles.topCaustic}
        />
        <View
          pointerEvents="none"
          style={[
            styles.ambientOrbLeft,
            { backgroundColor: accent, opacity: isLight ? 0.08 : 0.13 },
          ]}
        />
        <View
          pointerEvents="none"
          style={[
            styles.ambientOrbRight,
            { backgroundColor: accentEnd, opacity: isLight ? 0.06 : 0.11 },
          ]}
        />

        {/* Floating Frosted Liquid Glass Header */}
        <View
          style={[
            styles.floatingHeaderOuter,
            { paddingTop: Math.max(insets.top, 10) + 6 },
          ]}
        >
          <View
            style={[
              styles.floatingHeaderPill,
              {
                backgroundColor: headerFill,
                borderColor: headerBorder,
              },
              Platform.OS === 'web'
                ? {
                    boxShadow: `0px 8px 20px rgba(0,0,0,${isLight ? 0.08 : 0.34})`,
                  }
                : {
                    shadowColor: isLight ? '#1E293B' : '#000000',
                    shadowOpacity: isLight ? 0.09 : 0.34,
                    shadowRadius: 16,
                    shadowOffset: { width: 0, height: 6 },
                    elevation: 6,
                  },
            ]}
          >
            <LinearGradient
              pointerEvents="none"
              colors={
                isLight
                  ? ['rgba(255,255,255,0.85)', 'rgba(255,255,255,0.2)', 'rgba(220,232,255,0.08)']
                  : ['rgba(224,238,255,0.12)', 'rgba(180,204,255,0.03)', 'rgba(6,10,20,0.04)']
              }
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[StyleSheet.absoluteFill, { borderRadius: 999 }]}
            />
            <LinearGradient
              pointerEvents="none"
              colors={['transparent', headerRim, 'transparent']}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={styles.headerTopRim}
            />

            <Pressable
              onPress={handleBack}
              hitSlop={10}
              style={({ pressed }) => [
                styles.headerCircleBtn,
                {
                  backgroundColor: pillFill,
                  borderColor: pillBorder,
                  opacity: pressed ? 0.65 : 1,
                  transform: [{ scale: pressed ? 0.93 : 1 }],
                },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Go back"
            >
              <Ionicons name="chevron-back" size={19} color={theme.text} />
            </Pressable>

            <View style={styles.headerCenter}>
              <Text
                style={[styles.headerTitle, { color: theme.text }]}
                accessibilityRole="header"
                numberOfLines={1}
              >
                {title}
              </Text>
              {subtitle ? (
                <Text style={[styles.headerSubtitle, { color: theme.textMuted }]} numberOfLines={1}>
                  {subtitle}
                </Text>
              ) : null}
            </View>

            <View
              style={[
                styles.headerBadgeCircle,
                {
                  backgroundColor: withAlpha(accent, isLight ? 0.12 : 0.18),
                  borderColor: withAlpha(accent, isLight ? 0.22 : 0.34),
                },
              ]}
              accessible={false}
            >
              <Ionicons name={heroIcon} size={16} color={accent} />
            </View>
          </View>
        </View>

        <ScrollView
          contentContainerStyle={[
            styles.content,
            {
              paddingTop: Math.max(insets.top, 10) + 76,
              paddingBottom: Math.max(insets.bottom, 20) + 38,
            },
          ]}
          showsVerticalScrollIndicator={false}
        >
          {/* Hero Summary Liquid Glass Card */}
          <LiquidGlass
            tint={ctx.glassTint}
            intensity="elevated"
            radius={26}
            accentColor={accent}
            borderColor={isLight ? withAlpha(accent, 0.2) : withAlpha(accent, 0.26)}
            contentStyle={styles.heroCardBody}
          >
            <LinearGradient
              pointerEvents="none"
              colors={[
                withAlpha(accent, isLight ? 0.08 : 0.14),
                'transparent',
                withAlpha(accentEnd, isLight ? 0.05 : 0.09),
              ]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />

            <View style={styles.heroTopRow}>
              <View
                style={[
                  styles.heroIconWrap,
                  {
                    backgroundColor: withAlpha(accent, isLight ? 0.12 : 0.2),
                    borderColor: withAlpha(accent, isLight ? 0.24 : 0.38),
                  },
                ]}
              >
                <Ionicons name={heroIcon} size={22} color={accent} />
              </View>

              <View
                style={[
                  styles.updatedPill,
                  {
                    backgroundColor: pillFill,
                    borderColor: pillBorder,
                  },
                ]}
              >
                <Ionicons name="time-outline" size={12} color={theme.textMuted} />
                <Text style={[styles.updatedText, { color: theme.textSecondary }]}>
                  Updated {LAST_UPDATED}
                </Text>
              </View>
            </View>

            <Text style={[styles.heroTitle, { color: theme.text }]}>{title}</Text>
            <Text style={[styles.heroSummary, { color: theme.textSecondary }]}>
              {heroSummary}
            </Text>

            {Array.isArray(highlights) && highlights.length > 0 && (
              <View style={styles.highlightGrid}>
                {highlights.map((item) => (
                  <View
                    key={item.label}
                    style={[
                      styles.highlightChip,
                      {
                        backgroundColor: isLight
                          ? 'rgba(255,255,255,0.68)'
                          : 'rgba(255,255,255,0.055)',
                        borderColor: isLight
                          ? withAlpha(item.color || accent, 0.2)
                          : withAlpha(item.color || accent, 0.26),
                      },
                    ]}
                  >
                    <Ionicons
                      name={item.icon}
                      size={13}
                      color={item.color || accent}
                    />
                    <Text
                      style={[styles.highlightChipText, { color: theme.text }]}
                      numberOfLines={1}
                    >
                      {item.label}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </LiquidGlass>

          {children}

          <Text style={[styles.footerNote, { color: theme.textMuted }]}>
            Mornix · Zero Ads · Offline-First
          </Text>
        </ScrollView>
      </View>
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
      heroIcon="shield-checkmark-outline"
      heroSummary="Mornix is built to keep your mornings private: zero ads, offline-first local storage, keyless Open-Meteo weather with optional GPS, and strictly opt-in diagnostics."
      highlights={[
        { label: 'Zero Ads', icon: 'ban-outline', color: '#4CC39B' },
        { label: 'Offline-First', icon: 'cloud-offline-outline', color: '#6394FF' },
        { label: 'Keyless Weather', icon: 'partly-sunny-outline', color: '#F59E0B' },
        { label: 'Opt-in Diagnostics', icon: 'analytics-outline', color: '#9A82FF' },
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
      heroIcon="document-text-outline"
      heroSummary={`Simple, honest terms for using Mornix — zero ads, offline-first alarms, ${WAKE_MISSION_COUNT} wake-up missions, keyless Open-Meteo weather, and optional diagnostics.`}
      highlights={[
        { label: 'Zero Ads', icon: 'ban-outline', color: '#4CC39B' },
        { label: `${WAKE_MISSION_COUNT} Wake Missions`, icon: 'flash-outline', color: '#F59E0B' },
        { label: 'Offline-First', icon: 'cloud-offline-outline', color: '#6394FF' },
        { label: 'Opt-in Telemetry', icon: 'analytics-outline', color: '#9A82FF' },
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
  const { theme: t, isLight, accent, glassTint, cardBorder, divider } = ctx;

  return (
    <LiquidGlass
      tint={glassTint}
      intensity="regular"
      radius={22}
      accentColor={isLast ? accent : undefined}
      borderColor={isLast ? withAlpha(accent, isLight ? 0.22 : 0.28) : cardBorder}
      contentStyle={styles.sectionBody}
    >
      <View
        style={[
          styles.sectionHeaderRow,
          { borderBottomColor: divider },
        ]}
      >
        {number ? (
          <View
            style={[
              styles.numberBadge,
              {
                backgroundColor: withAlpha(accent, isLight ? 0.11 : 0.16),
                borderColor: withAlpha(accent, isLight ? 0.22 : 0.3),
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
      </View>

      <View style={styles.sectionContent}>{children}</View>
    </LiquidGlass>
  );
}

function LegalSubBlock({ title, children, theme }) {
  const { theme: t, subBlockFill, subBlockBorder } = useLegalContext(theme);
  return (
    <View
      style={[
        styles.subBlock,
        {
          backgroundColor: subBlockFill,
          borderColor: subBlockBorder,
        },
      ]}
    >
      {title ? (
        <Text style={[styles.subBlockTitle, { color: t.text }]}>{title}</Text>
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
          { backgroundColor: withAlpha(accent, 0.78) },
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
    <Text style={{ fontFamily: 'Ubuntu_500Medium', color: t.text }}>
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
          backgroundColor: withAlpha(accent, isLight ? 0.09 : 0.14),
          borderColor: withAlpha(accent, isLight ? 0.24 : 0.34),
          opacity: pressed ? 0.72 : 1,
          transform: [{ scale: pressed ? 0.985 : 1 }],
        },
      ]}
    >
      <View
        style={[
          styles.contactIconWrap,
          { backgroundColor: withAlpha(accent, isLight ? 0.14 : 0.22) },
        ]}
      >
        <Ionicons name="mail-outline" size={17} color={accent} />
      </View>
      <View style={styles.contactTextWrap}>
        <Text style={[styles.contactLabel, { color: t.textMuted }]}>{label}</Text>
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
  topCaustic: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 280,
  },
  ambientOrbLeft: {
    position: 'absolute',
    top: -40,
    left: -70,
    width: 210,
    height: 210,
    borderRadius: 105,
  },
  ambientOrbRight: {
    position: 'absolute',
    top: 120,
    right: -80,
    width: 190,
    height: 190,
    borderRadius: 95,
  },
  floatingHeaderOuter: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    paddingHorizontal: 14,
  },
  floatingHeaderPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 54,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    overflow: 'hidden',
  },
  headerTopRim: {
    position: 'absolute',
    top: 0,
    left: 22,
    right: 22,
    height: 1.2,
  },
  headerCircleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  headerTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15.5,
    letterSpacing: -0.2,
  },
  headerSubtitle: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    marginTop: 1,
  },
  headerBadgeCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    paddingHorizontal: 16,
    gap: 14,
  },
  heroCardBody: {
    padding: 18,
    gap: 12,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  heroIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 15,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  updatedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  updatedText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11.5,
  },
  heroTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 22,
    letterSpacing: -0.35,
  },
  heroSummary: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13.5,
    lineHeight: 21,
  },
  highlightGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingTop: 2,
  },
  highlightChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  highlightChipText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11.5,
  },
  sectionBody: {
    padding: 16,
    gap: 12,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  numberBadge: {
    minWidth: 28,
    height: 24,
    paddingHorizontal: 6,
    borderRadius: 8,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numberBadgeText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
    letterSpacing: 0.3,
  },
  sectionTitle: {
    flex: 1,
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
    letterSpacing: -0.2,
  },
  sectionContent: {
    gap: 10,
  },
  subBlock: {
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 12,
    gap: 8,
  },
  subBlockTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12.5,
    letterSpacing: 0.1,
  },
  paragraph: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13.5,
    lineHeight: 21.5,
  },
  list: {
    gap: 8,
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
    borderRadius: 2.5,
    marginTop: 8.5,
    flexShrink: 0,
  },
  listItemText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13.25,
    lineHeight: 20.5,
    flex: 1,
  },
  contactPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
    marginTop: 2,
  },
  contactIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactTextWrap: {
    flex: 1,
    gap: 1,
  },
  contactLabel: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
  },
  contactEmail: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13.5,
  },
  footerNote: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11.5,
    textAlign: 'center',
    marginTop: 6,
    opacity: 0.8,
  },
});
