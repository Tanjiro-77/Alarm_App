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

export default function ChallengeScreen({
  challengeId = 'none',
  difficulty,
  comboMissions,
  onComplete,
  theme,
  onTick,
}) {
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
              backgroundColor: 'rgba(18,24,40,0.76)',
              borderColor: `${theme?.danger || '#EF4444'}55`,
            },
          ]}
        >
          <LinearGradient
            pointerEvents="none"
            colors={['rgba(255,255,255,0.14)', 'rgba(255,255,255,0.02)', 'transparent']}
            start={{ x: 0.08, y: 0 }}
            end={{ x: 0.92, y: 1 }}
            style={[StyleSheet.absoluteFill, { borderRadius: 24 }]}
          />
          <LinearGradient
            pointerEvents="none"
            colors={[`${theme?.danger || '#EF4444'}26`, 'transparent', 'rgba(182,204,255,0.08)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[StyleSheet.absoluteFill, { borderRadius: 24 }]}
          />
          <View pointerEvents="none" style={styles.cardInnerBevel} />
          <LinearGradient
            pointerEvents="none"
            colors={['transparent', 'rgba(255,255,255,0.48)', 'transparent']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={styles.cardSpecularTop}
          />

          <View
            style={[
              styles.fallbackIcon,
              {
                backgroundColor: `${theme?.danger || '#EF4444'}22`,
                borderColor: `${theme?.danger || '#EF4444'}55`,
              },
            ]}
          >
            <LinearGradient
              pointerEvents="none"
              colors={['rgba(255,255,255,0.22)', 'transparent']}
              start={{ x: 0.1, y: 0 }}
              end={{ x: 0.9, y: 1 }}
              style={[StyleSheet.absoluteFill, { borderRadius: 18 }]}
            />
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
                  borderColor: 'rgba(255,255,255,0.20)',
                  backgroundColor: 'rgba(255,255,255,0.08)',
                  opacity: pressed ? 0.65 : 1,
                },
              ]}
            >
              <LinearGradient
                pointerEvents="none"
                colors={['transparent', 'rgba(255,255,255,0.34)', 'transparent']}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={styles.pillSpecularTop}
              />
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
                  borderColor: 'rgba(255,255,255,0.28)',
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <LinearGradient
                pointerEvents="none"
                colors={['rgba(255,255,255,0.24)', 'transparent']}
                start={{ x: 0.1, y: 0 }}
                end={{ x: 0.9, y: 0.9 }}
                style={[StyleSheet.absoluteFill, { borderRadius: 999 }]}
              />
              <LinearGradient
                pointerEvents="none"
                colors={['transparent', 'rgba(255,255,255,0.58)', 'transparent']}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={styles.pillSpecularTop}
              />
              <Text style={styles.primaryText}>Dismiss Alarm</Text>
            </Pressable>
          </View>
        </View>
      )}
    >
      <View style={styles.wrapper}>
        {isCombo && (
          <View
            style={[
              styles.comboPill,
              {
                borderColor: `${theme?.accent || '#5B8DEF'}52`,
              },
            ]}
          >
            <LinearGradient
              pointerEvents="none"
              colors={['rgba(255,255,255,0.18)', 'rgba(255,255,255,0.04)', 'rgba(255,255,255,0.01)']}
              start={{ x: 0.08, y: 0 }}
              end={{ x: 0.92, y: 1 }}
              style={[StyleSheet.absoluteFill, { borderRadius: 999 }]}
            />
            <LinearGradient
              pointerEvents="none"
              colors={[`${theme?.accent || '#5B8DEF'}26`, 'transparent', 'rgba(139,126,248,0.16)']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[StyleSheet.absoluteFill, { borderRadius: 999 }]}
            />
            <LinearGradient
              pointerEvents="none"
              colors={['transparent', 'rgba(255,255,255,0.54)', 'transparent']}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={styles.pillSpecularTop}
            />
            <Ionicons name="layers-outline" size={13} color={theme?.accent || '#5B8DEF'} />
            <Text style={styles.comboText}>
              Mission {safeIndex + 1} of {queue.length} · {challengeType?.name || current.id}
            </Text>
            <View style={styles.comboDots}>
              {queue.map((_, idx) => (
                <View
                  key={idx}
                  style={[
                    styles.comboDot,
                    {
                      backgroundColor:
                        idx < safeIndex
                          ? theme?.success || '#10B981'
                          : idx === safeIndex
                          ? theme?.accent || '#5B8DEF'
                          : 'rgba(255,255,255,0.22)',
                    },
                  ]}
                />
              ))}
            </View>
          </View>
        )}
        <ChallengeComponent
          key={`${current.id}_${safeIndex}`}
          difficulty={resolvedDifficulty}
          onComplete={handleStepComplete}
          theme={theme}
          onTick={onTick}
        />
      </View>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    gap: 10,
  },
  comboPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    alignSelf: 'center',
    backgroundColor: 'rgba(255,255,255,0.10)',
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  comboText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 11.5,
    color: '#FFFFFF',
    letterSpacing: 0.4,
  },
  comboDots: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginLeft: 2,
  },
  comboDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  fallbackCard: {
    width: '100%',
    borderRadius: 24,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
    gap: 10,
    overflow: 'hidden',
    position: 'relative',
  },
  cardInnerBevel: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 23,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  cardSpecularTop: {
    position: 'absolute',
    top: 0,
    left: 20,
    right: 20,
    height: 1.2,
  },
  pillSpecularTop: {
    position: 'absolute',
    top: 0,
    left: 16,
    right: 16,
    height: 1,
  },
  fallbackIcon: {
    width: 56,
    height: 56,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
    overflow: 'hidden',
    position: 'relative',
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
    borderWidth: 1,
    alignItems: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  secondaryText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13.5,
  },
  primaryBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  primaryText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13.5,
    color: '#FFFFFF',
  },
});