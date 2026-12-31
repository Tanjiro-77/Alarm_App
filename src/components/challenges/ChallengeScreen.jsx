import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import MathChallenge from './MathChallenge';
import MemoryChallenge from './MemoryChallenge';
import ShakeChallenge from './ShakeChallenge';
import QRCodeChallenge from './QRCodeChallenge';
import NFCChallenge from './NFCChallenge';
import BarcodeChallenge from './BarcodeChallenge';
import TypingChallenge from './TypingChallenge';
import StepsChallenge from './StepsChallenge';
import PhotoChallenge from './PhotoChallenge';
import { ErrorBoundary } from '../ErrorBoundary';
import { getChallengeType } from '../../constants/challenges';
import { isLightSurface, withAlpha } from '../LiquidGlass';

const CHALLENGE_COMPONENTS = {
  math: MathChallenge,
  memory: MemoryChallenge,
  shake: ShakeChallenge,
  qr_code: QRCodeChallenge,
  nfc: NFCChallenge,
  barcode: BarcodeChallenge,
  typing: TypingChallenge,
  steps: StepsChallenge,
  photo: PhotoChallenge,
};

function resolvePalette(theme) {
  const isLight =
    typeof theme?.isDark === 'boolean'
      ? !theme.isDark
      : isLightSurface(theme?.bg || theme?.card);
  const accent = theme?.accent || '#FF5A1F';
  return {
    isLight,
    accent,
    accentGradEnd: theme?.accentGradEnd || accent,
    accentSoft: theme?.accentSoft || withAlpha(accent, isLight ? 0.12 : 0.16),
    textOnAccent: theme?.textOnAccent || '#FFFFFF',
    frameBg: theme?.bgSecondary || (isLight ? '#EAE6DD' : '#0C0C0E'),
    cardBg: theme?.card || (isLight ? '#FFFFFF' : '#1C1C1E'),
    cardElevated: theme?.cardElevated || (isLight ? '#FAF9F6' : '#1A1A22'),
    surfaceSunken: theme?.surfaceSunken || (isLight ? '#EBE7DF' : '#0C0C0E'),
    border:
      theme?.cardBorder ||
      (isLight ? 'rgba(60, 60, 67, 0.10)' : 'rgba(255,255,255,0.10)'),
    text: theme?.text || (isLight ? '#000000' : '#F6F4EF'),
    textSecondary: theme?.textSecondary || (isLight ? '#52525B' : '#A1A1AA'),
    textMuted: theme?.textMuted || '#71717A',
    success: theme?.success || '#10B981',
    danger: theme?.danger || '#EF4444',
  };
}

function padTwo(value) {
  return String(value).padStart(2, '0');
}

export default function ChallengeScreen({
  challengeId = 'none',
  difficulty,
  comboMissions,
  onComplete,
  theme,
  onTick,
}) {
  const palette = resolvePalette(theme);

  const queue = React.useMemo(() => {
    const validCombo = Array.isArray(comboMissions)
      ? comboMissions
          .map((m) => (typeof m === 'string' ? { id: m, difficulty: null } : m))
          .filter((m) => m?.id && m.id !== 'none' && CHALLENGE_COMPONENTS[m.id])
      : [];
    if (validCombo.length > 0) return validCombo;
    const normalized =
      typeof challengeId === 'string' ? challengeId.trim().toLowerCase() : 'none';
    if (!normalized || normalized === 'none' || !CHALLENGE_COMPONENTS[normalized]) return [];
    return [{ id: normalized, difficulty }];
  }, [challengeId, comboMissions, difficulty]);

  const [stepIndex, setStepIndex] = React.useState(0);

  React.useEffect(() => {
    setStepIndex(0);
  }, [challengeId, comboMissions?.length]);

  if (queue.length === 0) {
    return null;
  }

  const safeIndex = Math.min(stepIndex, queue.length - 1);
  const current = queue[safeIndex];
  const ChallengeComponent = CHALLENGE_COMPONENTS[current.id];
  if (!ChallengeComponent) {
    return null;
  }

  const challengeType = getChallengeType?.(current.id);
  const resolvedDifficulty = current.difficulty || challengeType?.defaultDifficulty;
  const isCombo = queue.length > 1;
  const missionTitle = (challengeType?.name || current.id || 'Mission').toUpperCase();
  const signalColor = challengeType?.color || palette.accent;

  const handleStepComplete = () => {
    if (safeIndex + 1 < queue.length) {
      onTick?.();
      setStepIndex(safeIndex + 1);
      return;
    }
    onComplete?.();
  };

  return (
    <ErrorBoundary
      theme={theme}
      fallback={({ reset }) => (
        <View
          style={[
            styles.fallbackCard,
            {
              backgroundColor: palette.cardBg,
              borderColor: withAlpha(palette.danger, 0.42),
            },
          ]}
        >
          <View
            style={[
              styles.topAccentBar,
              { backgroundColor: palette.danger },
            ]}
          />

          <View style={styles.fallbackHeader}>
            <View
              style={[
                styles.ledDot,
                { backgroundColor: palette.danger },
              ]}
            />
            <Text style={[styles.eyebrow, { color: palette.danger }]}>
              FAULT · MODULE OFFLINE
            </Text>
          </View>

          <View
            style={[
              styles.fallbackIcon,
              {
                backgroundColor: withAlpha(palette.danger, palette.isLight ? 0.1 : 0.14),
                borderColor: withAlpha(palette.danger, 0.36),
              },
            ]}
          >
            <Ionicons name="alert-circle-outline" size={28} color={palette.danger} />
          </View>

          <Text style={[styles.fallbackTitle, { color: palette.text }]}>
            Mission unavailable
          </Text>
          <Text style={[styles.fallbackSub, { color: palette.textSecondary }]}>
            Retry loading this wake-up challenge or dismiss the alarm directly.
          </Text>

          <View style={styles.fallbackActions}>
            <Pressable
              onPress={reset}
              accessibilityRole="button"
              accessibilityLabel="Retry mission"
              style={({ pressed }) => [
                styles.secondaryBtn,
                {
                  backgroundColor: palette.cardElevated,
                  borderColor: palette.border,
                  transform: [{ scale: pressed ? 0.97 : 1 }],
                },
              ]}
            >
              <Text style={[styles.secondaryText, { color: palette.text }]}>
                Retry
              </Text>
            </Pressable>

            <Pressable
              onPress={onComplete}
              accessibilityRole="button"
              accessibilityLabel="Dismiss alarm"
              style={({ pressed }) => [
                styles.primaryBtnWrap,
                {
                  borderColor: withAlpha(palette.accent, 0.6),
                  transform: [{ scale: pressed ? 0.97 : 1 }],
                },
              ]}
            >
              <LinearGradient
                colors={[palette.accent, palette.accentGradEnd]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.primaryBtnGrad}
              >
                <Text style={[styles.primaryText, { color: palette.textOnAccent }]}>
                  Dismiss Alarm
                </Text>
              </LinearGradient>
            </Pressable>
          </View>
        </View>
      )}
    >
      <View style={styles.wrapper}>
        {/* Top Mission Control Telemetry Bar */}
        <View
          style={[
            styles.telemetryBar,
            {
              backgroundColor: palette.frameBg,
              borderColor: palette.border,
            },
          ]}
        >
          <View style={styles.telemetryMainRow}>
            <View style={styles.telemetryLeft}>
              <View style={[styles.ledDot, { backgroundColor: signalColor }]} />
              <Text
                style={[styles.eyebrow, { color: palette.text }]}
                numberOfLines={1}
              >
                {missionTitle}
              </Text>
            </View>

            <View style={styles.telemetryRight}>
              {isCombo ? (
                <View
                  style={[
                    styles.telemetryBadge,
                    {
                      backgroundColor: palette.accentSoft,
                      borderColor: withAlpha(palette.accent, 0.4),
                    },
                  ]}
                >
                  <Text style={[styles.telemetryBadgeText, { color: palette.accent }]}>
                    {padTwo(safeIndex + 1)}/{padTwo(queue.length)}
                  </Text>
                </View>
              ) : (
                <View
                  style={[
                    styles.telemetryBadge,
                    {
                      backgroundColor: palette.cardBg,
                      borderColor: palette.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.telemetryBadgeText,
                      { color: resolvedDifficulty ? palette.textSecondary : palette.textMuted },
                    ]}
                  >
                    {resolvedDifficulty ? String(resolvedDifficulty).toUpperCase() : 'ACTIVE'}
                  </Text>
                </View>
              )}
            </View>
          </View>

          {isCombo && (
            <View style={styles.comboProgressRail}>
              {queue.map((item, idx) => {
                const done = idx < safeIndex;
                const active = idx === safeIndex;
                return (
                  <View
                    key={`${item.id}_${idx}`}
                    style={[
                      styles.comboSegment,
                      {
                        flex: active ? 1.5 : 1,
                        backgroundColor: done
                          ? palette.success
                          : active
                          ? palette.accent
                          : palette.surfaceSunken,
                        borderColor:
                          done || active ? 'transparent' : palette.border,
                      },
                    ]}
                  />
                );
              })}
            </View>
          )}
        </View>

        {/* Centered Mission Deck */}
        <View style={styles.missionDeck}>
          <ChallengeComponent
            key={`${current.id}_${safeIndex}`}
            difficulty={resolvedDifficulty}
            onComplete={handleStepComplete}
            theme={theme}
            onTick={onTick}
          />
        </View>
      </View>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    gap: 12,
  },
  telemetryBar: {
    width: '100%',
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
    paddingVertical: 9,
    gap: 8,
  },
  telemetryMainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  telemetryLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  telemetryRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  ledDot: {
    width: 6,
    height: 6,
    borderRadius: 999,
  },
  eyebrow: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10.5,
    letterSpacing: 1.5,
    flexShrink: 1,
  },
  telemetryBadge: {
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  telemetryBadgeText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 0.9,
    fontVariant: ['tabular-nums'],
  },
  comboProgressRail: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  comboSegment: {
    height: 4,
    borderRadius: 2,
    borderWidth: StyleSheet.hairlineWidth,
  },
  missionDeck: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallbackCard: {
    width: '100%',
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 22,
    paddingTop: 22,
    paddingBottom: 20,
    alignItems: 'center',
    gap: 10,
    overflow: 'hidden',
    position: 'relative',
  },
  topAccentBar: {
    width: 0,
    height: 0,
    opacity: 0,
    borderWidth: 0,
  },
  fallbackHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginBottom: 4,
  },
  fallbackIcon: {
    width: 52,
    height: 52,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  fallbackTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 18,
    letterSpacing: -0.4,
  },
  fallbackSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  fallbackActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 8,
    width: '100%',
  },
  secondaryBtn: {
    flex: 1,
    height: 46,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13.5,
  },
  primaryBtnWrap: {
    flex: 1,
    height: 46,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  primaryBtnGrad: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  primaryText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13.5,
  },
});
