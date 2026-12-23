import React, { createContext, useContext } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useAlarmStore } from '../context/AlarmContext';

export const PRIVACY_CONTACT_EMAIL = 'arnavkhari.77@gmail.com';
export const LEGAL_CONTACT_EMAIL = 'arnavkhari.77@gmail.com';

const LAST_UPDATED = 'December 2026';
const LegalThemeContext = createContext(null);

function LegalScreenLayout({ title, children }) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { theme } = useAlarmStore();

  const handleBack = () => {
    if (router.canGoBack?.()) {
      router.back();
    } else {
      router.replace('/');
    }
  };

  return (
    <LegalThemeContext.Provider value={theme}>
      <View style={[styles.container, { backgroundColor: theme.bg }]}>
        <LinearGradient
          pointerEvents="none"
          colors={[`${theme.accent}12`, 'transparent']}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 160 }}
        />
        <View
          style={[
            styles.header,
            {
              paddingTop: Math.max(insets.top, 12) + 10,
              borderBottomColor: theme.cardBorder,
            },
          ]}
        >
          <Pressable
            onPress={handleBack}
            hitSlop={12}
            style={({ pressed }) => [styles.backBtn, { opacity: pressed ? 0.45 : 1 }]}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Ionicons name="chevron-back" size={22} color={theme.text} />
          </Pressable>

          <Text
            style={[styles.headerTitle, { color: theme.text }]}
            accessibilityRole="header"
          >
            {title}
          </Text>

          <View style={styles.backBtn} />
        </View>

        <ScrollView
          contentContainerStyle={[
            styles.content,
            { paddingBottom: Math.max(insets.bottom, 20) + 36 },
          ]}
          showsVerticalScrollIndicator={false}
        >
          <Text style={[styles.lastUpdated, { color: theme.textMuted }]}>
            Last updated: {LAST_UPDATED}
          </Text>
          {children}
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
    <LegalScreenLayout title="Privacy Policy">
      <LegalSection title="1. Data We Collect">
        <LegalParagraph>
          Mornix is designed with privacy as a core principle. We collect minimal data, and
          all data stays on your device.
        </LegalParagraph>
        <LegalParagraph>
          <BoldText>Data stored locally on your device:</BoldText>
        </LegalParagraph>
        <LegalList>
          <LegalListItem>Alarm configurations (times, labels, sounds, repeat patterns)</LegalListItem>
          <LegalListItem>Alarm history (dismissal times, snooze counts)</LegalListItem>
          <LegalListItem>Timer and stopwatch data</LegalListItem>
          <LegalListItem>Focus session statistics</LegalListItem>
          <LegalListItem>Sleep routine configurations</LegalListItem>
          <LegalListItem>World clock city selections</LegalListItem>
          <LegalListItem>App settings (theme, preferences, 24-hour format)</LegalListItem>
          <LegalListItem>Custom imported sounds</LegalListItem>
        </LegalList>
        <LegalParagraph>
          <BoldText>Data we do NOT collect:</BoldText>
        </LegalParagraph>
        <LegalList>
          <LegalListItem>Personal identification information</LegalListItem>
          <LegalListItem>Location data</LegalListItem>
          <LegalListItem>Advertising identifiers</LegalListItem>
          <LegalListItem>Contact lists or messages</LegalListItem>
        </LegalList>
        <LegalParagraph>
          <BoldText>Optional diagnostics:</BoldText> Crash reports and anonymous usage events are
          sent only if you explicitly enable them in Settings. They contain no alarm labels,
          contacts, precise location, or account identifiers, and can be turned off at any time.
        </LegalParagraph>
      </LegalSection>

      <LegalSection title="2. How We Use Your Data">
        <LegalParagraph>
          All data is used solely to provide alarm functionality:
        </LegalParagraph>
        <LegalList>
          <LegalListItem>Trigger alarms at scheduled times</LegalListItem>
          <LegalListItem>Display alarm history and statistics</LegalListItem>
          <LegalListItem>Persist your preferences across app launches</LegalListItem>
          <LegalListItem>Enable wake-up challenges (math, memory, shake, QR, NFC, barcode)</LegalListItem>
          <LegalListItem>Provide sleep tracking and focus timer statistics</LegalListItem>
        </LegalList>
      </LegalSection>

      <LegalSection title="3. Data Storage & Security">
        <LegalParagraph>
          All data is stored locally on your device using Android's SharedPreferences / iOS's
          UserDefaults (via AsyncStorage). No data is transmitted to any server. The app works
          100% offline.
        </LegalParagraph>
        <LegalParagraph>
          On Android, data is stored in the app's private sandbox. On iOS, data is stored in the
          app's sandbox with Data Protection enabled.
        </LegalParagraph>
      </LegalSection>

      <LegalSection title="4. Permissions">
        <LegalParagraph>
          The app requests the following permissions:
        </LegalParagraph>
        <LegalList>
          <LegalListItem>
            <BoldText>Notifications:</BoldText> Required for alarm triggers when the app is closed
          </LegalListItem>
          <LegalListItem>
            <BoldText>Exact Alarms (Android):</BoldText> Required for precise alarm timing
          </LegalListItem>
          <LegalListItem>
            <BoldText>Camera:</BoldText> Used only for QR code and barcode scanning challenges, and
            requested only when you start one
          </LegalListItem>
          <LegalListItem>
            <BoldText>Motion/Accelerometer:</BoldText> Used for shake-to-dismiss challenges
          </LegalListItem>
          <LegalListItem>
            <BoldText>NFC:</BoldText> Used only for NFC tag dismiss challenges, and requested only
            when you start one
          </LegalListItem>
          <LegalListItem>
            <BoldText>Files/Media:</BoldText> Used only when importing custom alarm sounds or
            exporting a backup
          </LegalListItem>
        </LegalList>
        <LegalParagraph>
          You can revoke any permission at any time in your device settings. Core alarm
          functionality will still work with system notifications.
        </LegalParagraph>
      </LegalSection>

      <LegalSection title="5. Third-Party Services">
        <LegalParagraph>
          The app does not include advertising or third-party tracking SDKs. If you opt in to
          optional diagnostics, Sentry may process crash reports under its privacy policy. Weather
          data, when you choose to load it, is fetched from Open-Meteo (or OpenWeatherMap if
          configured). No data is shared with any other third party.
        </LegalParagraph>
      </LegalSection>

      <LegalSection title="6. Data Export & Deletion">
        <LegalParagraph>
          You have full control over your data:
        </LegalParagraph>
        <LegalList>
          <LegalListItem>Export all data as JSON from Settings → Export Data</LegalListItem>
          <LegalListItem>Import data from a backup file</LegalListItem>
          <LegalListItem>Delete individual alarms, timers, or history entries</LegalListItem>
          <LegalListItem>Uninstalling the app removes all local data</LegalListItem>
        </LegalList>
      </LegalSection>

      <LegalSection title="7. Children's Privacy">
        <LegalParagraph>
          Mornix is not directed at children under 13. We do not knowingly collect personal
          information from children. If you believe a child has provided personal information,
          please contact us.
        </LegalParagraph>
      </LegalSection>

      <LegalSection title="8. Changes to This Policy">
        <LegalParagraph>
          We may update this privacy policy from time to time. Changes will be posted in the app
          with the updated date. Continued use of the app constitutes acceptance of the updated
          policy.
        </LegalParagraph>
      </LegalSection>

      <LegalSection title="9. Contact Us" isLast>
        <LegalParagraph>
          If you have questions about this privacy policy or the app's data practices, contact us
          at:
        </LegalParagraph>
        <LegalParagraph>
          <LinkText href={`mailto:${PRIVACY_CONTACT_EMAIL}`}>
            {PRIVACY_CONTACT_EMAIL}
          </LinkText>
        </LegalParagraph>
      </LegalSection>
    </LegalScreenLayout>
  );
}

/**
 * Terms of Service Screen
 */
export function TermsOfServiceScreen() {
  return (
    <LegalScreenLayout title="Terms of Service">
      <LegalSection title="1. Acceptance of Terms">
        <LegalParagraph>
          By downloading and using Mornix ("the App"), you agree to these Terms of Service
          ("Terms"). If you do not agree, do not use the App.
        </LegalParagraph>
      </LegalSection>

      <LegalSection title="2. License">
        <LegalParagraph>
          Subject to these Terms, we grant you a limited, non-exclusive, non-transferable,
          revocable license to use the App on devices you own or control for personal,
          non-commercial purposes.
        </LegalParagraph>
      </LegalSection>

      <LegalSection title="3. Restrictions">
        <LegalParagraph>
          You agree not to:
        </LegalParagraph>
        <LegalList>
          <LegalListItem>Reverse engineer, decompile, or disassemble the App</LegalListItem>
          <LegalListItem>Modify, adapt, or create derivative works based on the App</LegalListItem>
          <LegalListItem>Distribute, sublicense, lease, or sell the App</LegalListItem>
          <LegalListItem>Use the App for any illegal or unauthorized purpose</LegalListItem>
          <LegalListItem>Remove any proprietary notices from the App</LegalListItem>
        </LegalList>
      </LegalSection>

      <LegalSection title="4. Alarm Reliability Disclaimer">
        <LegalParagraph>
          <BoldText>IMPORTANT:</BoldText> Mornix is a software application that relies on
          the operating system's alarm and notification systems. While we strive for reliability,
          we cannot guarantee 100% alarm delivery due to factors including but not limited to:
        </LegalParagraph>
        <LegalList>
          <LegalListItem>Operating system restrictions (Doze mode, battery optimization)</LegalListItem>
          <LegalListItem>Device power state (powered off, dead battery)</LegalListItem>
          <LegalListItem>System updates or crashes</LegalListItem>
          <LegalListItem>Notification permission changes</LegalListItem>
          <LegalListItem>Time zone or daylight saving changes</LegalListItem>
        </LegalList>
        <LegalParagraph>
          <BoldText>Do not rely solely on this app for critical wake-up needs</BoldText> (medical,
          safety, transportation, etc.). Always have a backup alarm method.
        </LegalParagraph>
      </LegalSection>

      <LegalSection title="5. Health & Safety">
        <LegalParagraph>
          Motion sensors are used only for optional shake-to-dismiss alarm challenges. Mornix
          Alarm is not a medical device and should not be used for diagnosis or treatment. Consult
          a healthcare professional for sleep disorders.
        </LegalParagraph>
      </LegalSection>

      <LegalSection title="6. Intellectual Property">
        <LegalParagraph>
          The App, including all code, design, text, graphics, and sounds, is owned by or licensed
          to Mornix and protected by copyright, trademark, and other intellectual property
          laws. The built-in alarm sounds are licensed from their respective creators. Custom
          sounds you import remain your property.
        </LegalParagraph>
      </LegalSection>

      <LegalSection title="7. No Warranty">
        <LegalParagraph>
          THE APP IS PROVIDED "AS IS" AND "AS AVAILABLE" WITHOUT WARRANTIES OF ANY KIND, EITHER
          EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO IMPLIED WARRANTIES OF MERCHANTABILITY,
          FITNESS FOR A PARTICULAR PURPOSE, AND NON-INFRINGEMENT.
        </LegalParagraph>
      </LegalSection>

      <LegalSection title="8. Limitation of Liability">
        <LegalParagraph>
          TO THE MAXIMUM EXTENT PERMITTED BY LAW, IN NO EVENT SHALL MORNIX BE LIABLE FOR ANY
          INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, INCLUDING WITHOUT
          LIMITATION, LOSS OF PROFITS, DATA, OR USE, ARISING OUT OF OR RELATED TO YOUR USE OF THE
          APP.
        </LegalParagraph>
      </LegalSection>

      <LegalSection title="9. Indemnification">
        <LegalParagraph>
          You agree to indemnify and hold harmless Mornix from any claims, damages, or
          expenses arising from your use of the App in violation of these Terms or applicable law.
        </LegalParagraph>
      </LegalSection>

      <LegalSection title="10. Governing Law">
        <LegalParagraph>
          These Terms shall be governed by the laws of the jurisdiction where the developer is
          based, without regard to conflict of law principles.
        </LegalParagraph>
      </LegalSection>

      <LegalSection title="11. Changes to Terms">
        <LegalParagraph>
          We may modify these Terms at any time. Updated Terms will be posted in the App. Your
          continued use constitutes acceptance of the new Terms.
        </LegalParagraph>
      </LegalSection>

      <LegalSection title="12. Contact" isLast>
        <LegalParagraph>
          For questions about these Terms, contact:
        </LegalParagraph>
        <LegalParagraph>
          <LinkText href={`mailto:${LEGAL_CONTACT_EMAIL}`}>
            {LEGAL_CONTACT_EMAIL}
          </LinkText>
        </LegalParagraph>
      </LegalSection>
    </LegalScreenLayout>
  );
}

// ============================================
// Helper Components
// ============================================

function useLegalTheme(propTheme) {
  const ctxTheme = useContext(LegalThemeContext);
  return propTheme || ctxTheme;
}

function LegalSection({ title, children, theme, isLast = false }) {
  const t = useLegalTheme(theme);
  return (
    <View
      style={[
        styles.section,
        !isLast && {
          paddingBottom: 22,
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: t.cardBorder,
        },
      ]}
    >
      <Text style={[styles.sectionTitle, { color: t.text }]} accessibilityRole="header">
        {title}
      </Text>
      {children}
    </View>
  );
}

function LegalParagraph({ children, theme }) {
  const t = useLegalTheme(theme);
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
  const t = useLegalTheme(theme);
  return (
    <View style={styles.listItem}>
      <View style={[styles.bullet, { backgroundColor: t.textMuted }]} />
      <Text style={[styles.listItemText, { color: t.textSecondary }]}>
        {children}
      </Text>
    </View>
  );
}

function BoldText({ children, theme }) {
  const t = useLegalTheme(theme);
  return (
    <Text style={{ fontFamily: 'Ubuntu_500Medium', color: t.text }}>
      {children}
    </Text>
  );
}

function LinkText({ children, href, theme }) {
  const t = useLegalTheme(theme);
  const handlePress = () => {
    if (!href) return;
    Linking.openURL(href).catch(() => {});
  };

  return (
    <Text
      onPress={href ? handlePress : undefined}
      accessibilityRole={href ? 'link' : undefined}
      style={{ fontFamily: 'Ubuntu_500Medium', color: t.accent }}
    >
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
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
    paddingHorizontal: 20,
    paddingTop: 14,
    gap: 22,
  },
  lastUpdated: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    opacity: 0.65,
    marginBottom: -6,
  },
  section: {
    gap: 10,
  },
  sectionTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
    letterSpacing: -0.2,
  },
  paragraph: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13.5,
    lineHeight: 22,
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
    width: 4,
    height: 4,
    borderRadius: 2,
    marginTop: 9,
    opacity: 0.55,
    flexShrink: 0,
  },
  listItemText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13.5,
    lineHeight: 21,
    flex: 1,
  },
});