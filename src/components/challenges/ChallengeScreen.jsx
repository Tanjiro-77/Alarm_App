import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import MathChallenge from './MathChallenge';
import MemoryChallenge from './MemoryChallenge';
import ShakeChallenge from './ShakeChallenge';
import QRCodeChallenge from './QRCodeChallenge';
import NFCChallenge from './NFCChallenge';
import BarcodeChallenge from './BarcodeChallenge';
import TypingChallenge from './TypingChallenge';
import { ErrorBoundary } from '../ErrorBoundary';
import { getChallengeType } from '../../constants/challenges';

const CHALLENGE_COMPONENTS = {
  math: MathChallenge,
  memory: MemoryChallenge,
  shake: ShakeChallenge,
  qr_code: QRCodeChallenge,
  nfc: NFCChallenge,
  barcode: BarcodeChallenge,
  typing: TypingChallenge,
};

export default function ChallengeScreen({
  challengeId = 'none',
  difficulty,
  onComplete,
  theme,
  onTick,
}) {
  const normalizedId =
    typeof challengeId === 'string' ? challengeId.trim().toLowerCase() : 'none';

  if (!normalizedId || normalizedId === 'none') {
    return null;
  }

  const ChallengeComponent = CHALLENGE_COMPONENTS[normalizedId];
  if (!ChallengeComponent) {
    return null;
  }

  const challengeType = getChallengeType?.(normalizedId);
  const resolvedDifficulty = difficulty || challengeType?.defaultDifficulty;

  return (
    <ErrorBoundary
      theme={theme}
      fallback={({ reset }) => (
        <View
          style={[
            styles.fallbackCard,
            {
              backgroundColor: theme?.card || '#151924',
              borderColor: `${theme?.danger || '#EF4444'}44`,
            },
          ]}
        >
          <View style={[styles.fallbackIcon, { backgroundColor: `${theme?.danger || '#EF4444'}1F` }]}>
            <Ionicons
              name="alert-circle"
              size={30}
              color={theme?.danger || '#EF4444'}
            />
          </View>
          <Text style={[styles.fallbackTitle, { color: theme?.text || '#FFFFFF' }]}>
            Mission unavailable
          </Text>
          <Text style={[styles.fallbackSub, { color: theme?.textSecondary || '#94A3B8' }]}>
            Retry loading this wake-up challenge or dismiss the alarm directly.
          </Text>
          <View style={styles.fallbackActions}>
            <Pressable
              onPress={reset}
              style={({ pressed }) => [
                styles.secondaryBtn,
                {
                  borderColor: theme?.cardBorder || 'rgba(255,255,255,0.12)',
                  opacity: pressed ? 0.65 : 1,
                },
              ]}
            >
              <Text style={[styles.secondaryText, { color: theme?.textSecondary || '#CBD5E1' }]}>
                Retry
              </Text>
            </Pressable>
            <Pressable
              onPress={onComplete}
              style={({ pressed }) => [
                styles.primaryBtn,
                {
                  backgroundColor: theme?.accent || '#5B8DEF',
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <Text style={styles.primaryText}>Dismiss Alarm</Text>
            </Pressable>
          </View>
        </View>
      )}
    >
      <ChallengeComponent
        key={normalizedId}
        difficulty={resolvedDifficulty}
        onComplete={onComplete}
        theme={theme}
        onTick={onTick}
      />
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  fallbackCard: {
    width: '100%',
    borderRadius: 24,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
    gap: 10,
  },
  fallbackIcon: {
    width: 56,
    height: 56,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  fallbackTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 16,
    marginTop: 2,
  },
  fallbackSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12.5,
    textAlign: 'center',
    lineHeight: 18,
  },
  fallbackActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 10,
    width: '100%',
  },
  secondaryBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
  },
  secondaryText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13.5,
  },
  primaryBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 999,
    alignItems: 'center',
  },
  primaryText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13.5,
    color: '#FFFFFF',
  },
});