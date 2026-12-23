import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import {
  CHALLENGE_TYPES,
  MATH_DIFFICULTY,
  MEMORY_DIFFICULTY,
  SHAKE_DIFFICULTY,
} from '../../constants/challenges';

const DIFFICULTY_OPTIONS = {
  math: Object.keys(MATH_DIFFICULTY),
  memory: Object.keys(MEMORY_DIFFICULTY),
  shake: Object.keys(SHAKE_DIFFICULTY),
  qr_code: null,
  nfc: null,
  barcode: null,
  none: null,
};

const MISSION_META = {
  none: { badge: 'CLASSIC', power: 0, grad: ['#64748B', '#475569'], tagline: 'Gentle slide to turn off' },
  math: { badge: 'BRAIN', power: 2, grad: ['#3B82F6', '#6366F1'], tagline: 'Arithmetic wakes your cortex' },
  memory: { badge: 'FOCUS', power: 2, grad: ['#8B5CF6', '#EC4899'], tagline: 'Recall the glowing sequence' },
  shake: { badge: 'MOTION', power: 2, grad: ['#F59E0B', '#EF4444'], tagline: 'High-energy physical burst' },
  qr_code: { badge: 'CAMERA', power: 3, grad: ['#10B981', '#06B6D4'], tagline: 'Forces you out of bed' },
  nfc: { badge: 'TAP TAG', power: 3, grad: ['#06B6D4', '#3B82F6'], tagline: 'Instant tap across the room' },
  barcode: { badge: 'SCAN', power: 3, grad: ['#EC4899', '#F43F5E'], tagline: 'Scan toothpaste or coffee' },
};

const DIFFICULTY_STATS = {
  math: {
    Easy: { stat: '3 eq', detail: 'Simple + and − up to 10' },
    Medium: { stat: '5 eq', detail: 'Includes × up to 50' },
    Hard: { stat: '7 eq', detail: 'All ops + ÷ up to 100' },
  },
  memory: {
    Easy: { stat: '4 steps', detail: '4 colors · 1.0s flash' },
    Medium: { stat: '6 steps', detail: '5 colors · 0.8s flash' },
    Hard: { stat: '8 steps', detail: '6 colors · 0.6s flash' },
  },
  shake: {
    Light: { stat: '3s', detail: '~15 gentle shakes' },
    Medium: { stat: '5s', detail: '~25 brisk shakes' },
    Intense: { stat: '8s', detail: '~40 vigorous shakes' },
  },
};

const withAlpha = (color, hexAlpha) =>
  typeof color === 'string' && /^#[0-9A-Fa-f]{6}$/.test(color)
    ? `${color}${hexAlpha}`
    : color;

function PowerBars({ count = 0, color }) {
  return (
    <View style={styles.powerWrap}>
      {[1, 2, 3].map((lvl) => (
        <View
          key={lvl}
          style={[
            styles.powerBar,
            {
              height: 4 + lvl * 2.5,
              backgroundColor: lvl <= count ? color : 'rgba(148,163,184,0.22)',
            },
          ]}
        />
      ))}
    </View>
  );
}

function getChallengeInfo(challengeId) {
  const infos = {
    qr_code:
      'Print or display a QR code in your bathroom or kitchen. Scan it with your camera when the alarm rings to prove you are up.',
    nfc:
      'Register a blank NFC sticker or card and stick it where you start your morning. Tap your phone to the tag to silence the alarm.',
    barcode:
      'Pick a morning product (toothpaste, face wash, coffee). Keep it away from bed and scan its barcode to dismiss.',
    none: 'Standard slide-to-dismiss without an extra wake-up task.',
  };
  return infos[challengeId] || '';
}

function ChallengePickerDeck({
  activeId,
  selectedChallenge,
  hasDifficulty,
  difficulties,
  activeDifficulty,
  onSelectChallenge,
  onDifficultyChange,
  theme,
}) {
  const activeMeta = MISSION_META[activeId] || MISSION_META.none;
  const activeStats = activeDifficulty
    ? DIFFICULTY_STATS[activeId]?.[activeDifficulty]
    : null;

  return (
    <View style={styles.deck}>
      {/* Active Mission Hero Banner */}
      <View
        style={[
          styles.heroBanner,
          {
            backgroundColor: theme.card,
            borderColor: withAlpha(selectedChallenge.color, '4D'),
          },
        ]}
      >
        <LinearGradient
          pointerEvents="none"
          colors={[
            withAlpha(activeMeta.grad[0], '30'),
            withAlpha(activeMeta.grad[1], '12'),
            'transparent',
          ]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <LinearGradient
          colors={activeMeta.grad}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[
            styles.heroIconWrap,
            { shadowColor: activeMeta.grad[0] },
          ]}
        >
          <Ionicons name={selectedChallenge.icon} size={24} color="#FFFFFF" />
        </LinearGradient>
        <View style={styles.heroInfo}>
          <View style={styles.heroTitleRow}>
            <Text style={[styles.heroTitle, { color: theme.text }]} numberOfLines={1}>
              {selectedChallenge.name}
            </Text>
            <View
              style={[
                styles.heroBadge,
                { backgroundColor: withAlpha(selectedChallenge.color, '28') },
              ]}
            >
              <Text style={[styles.heroBadgeText, { color: selectedChallenge.color }]}>
                {activeMeta.badge}
              </Text>
            </View>
          </View>
          <Text style={[styles.heroSub, { color: theme.textSecondary }]} numberOfLines={1}>
            {activeStats
              ? `${activeDifficulty} · ${activeStats.detail}`
              : activeMeta.tagline}
          </Text>
        </View>
        {activeMeta.power > 0 && (
          <View style={styles.heroPowerCol}>
            <PowerBars count={activeMeta.power} color={selectedChallenge.color} />
            <Text style={[styles.heroPowerLabel, { color: theme.textMuted }]}>
              {activeMeta.power === 3 ? 'MAX' : 'MED'}
            </Text>
          </View>
        )}
      </View>

      {/* Difficulty Selector directly under Hero */}
      {hasDifficulty && (
        <View
          style={[
            styles.diffCard,
            { backgroundColor: theme.card, borderColor: theme.cardBorder },
          ]}
        >
          <View style={styles.diffHeader}>
            <Text style={[styles.sectionTitle, { color: theme.textMuted }]}>
              DIFFICULTY
            </Text>
            {activeStats && (
              <Text style={[styles.diffHeaderHint, { color: selectedChallenge.color }]}>
                {activeStats.detail}
              </Text>
            )}
          </View>
          <View style={styles.difficultyRow}>
            {difficulties.map((diff) => {
              const isSelected = activeDifficulty === diff;
              const stat = DIFFICULTY_STATS[activeId]?.[diff]?.stat;
              return (
                <Pressable
                  key={diff}
                  testID={`challenge-difficulty-${diff}`}
                  accessibilityRole="button"
                  accessibilityLabel={`${diff} difficulty`}
                  accessibilityState={{ selected: isSelected }}
                  onPress={() => onDifficultyChange?.(diff)}
                  style={({ pressed }) => [
                    styles.difficultyChipWrap,
                    {
                      borderColor: isSelected
                        ? selectedChallenge.color
                        : theme.cardBorder,
                      backgroundColor: isSelected
                        ? selectedChallenge.color
                        : theme.bgSecondary || theme.bg,
                      transform: [{ scale: pressed ? 0.96 : 1 }],
                    },
                  ]}
                >
                  {isSelected && (
                    <LinearGradient
                      pointerEvents="none"
                      colors={activeMeta.grad}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={StyleSheet.absoluteFill}
                    />
                  )}
                  <Text
                    style={[
                      styles.difficultyChipText,
                      { color: isSelected ? '#FFFFFF' : theme.text },
                    ]}
                  >
                    {diff}
                  </Text>
                  {stat && (
                    <Text
                      style={[
                        styles.difficultyStatText,
                        {
                          color: isSelected
                            ? 'rgba(255,255,255,0.85)'
                            : theme.textMuted,
                        },
                      ]}
                    >
                      {stat}
                    </Text>
                  )}
                </Pressable>
              );
            })}
          </View>
        </View>
      )}

      {/* Info Banner for Physical Challenges */}
      {!hasDifficulty && activeId !== 'none' && (
        <View
          style={[
            styles.infoCard,
            {
              backgroundColor: withAlpha(selectedChallenge.color, '14'),
              borderColor: withAlpha(selectedChallenge.color, '3A'),
            },
          ]}
        >
          <Ionicons
            name="information-circle"
            size={18}
            color={selectedChallenge.color}
            style={{ marginTop: 1 }}
          />
          <Text style={[styles.infoText, { color: theme.textSecondary }]}>
            {getChallengeInfo(activeId)}
          </Text>
        </View>
      )}

      {/* Mission Cards */}
      <Text style={[styles.sectionTitle, { color: theme.textMuted, marginTop: 4 }]}>
        CHOOSE MISSION
      </Text>
      <View style={styles.optionList}>
        {CHALLENGE_TYPES.map((challenge) => {
          const isSelected = activeId === challenge.id;
          const meta = MISSION_META[challenge.id] || MISSION_META.none;
          return (
            <Pressable
              key={challenge.id}
              testID={`challenge-option-${challenge.id}`}
              accessibilityRole="button"
              accessibilityLabel={challenge.name}
              accessibilityState={{ selected: isSelected }}
              onPress={() => onSelectChallenge(challenge)}
              style={({ pressed }) => [
                styles.challengeOption,
                {
                  backgroundColor: theme.card,
                  borderColor: isSelected ? challenge.color : theme.cardBorder,
                  borderWidth: isSelected ? 1.5 : 1,
                  transform: [{ scale: pressed ? 0.98 : 1 }],
                },
              ]}
            >
              {isSelected && (
                <LinearGradient
                  pointerEvents="none"
                  colors={[withAlpha(meta.grad[0], '24'), withAlpha(meta.grad[1], '08')]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={StyleSheet.absoluteFill}
                />
              )}

              <View
                style={[
                  styles.optionIcon,
                  {
                    backgroundColor: isSelected
                      ? challenge.color
                      : withAlpha(challenge.color, '1F'),
                    borderColor: isSelected
                      ? challenge.color
                      : withAlpha(challenge.color, '3E'),
                  },
                ]}
              >
                <Ionicons
                  name={challenge.icon}
                  size={20}
                  color={isSelected ? '#FFFFFF' : challenge.color}
                />
              </View>

              <View style={styles.optionTexts}>
                <View style={styles.optionTitleRow}>
                  <Text style={[styles.optionTitle, { color: theme.text }]}>
                    {challenge.name}
                  </Text>
                  <View
                    style={[
                      styles.miniBadge,
                      { backgroundColor: withAlpha(challenge.color, '1F') },
                    ]}
                  >
                    <Text style={[styles.miniBadgeText, { color: challenge.color }]}>
                      {meta.badge}
                    </Text>
                  </View>
                </View>
                <Text
                  style={[styles.optionDesc, { color: theme.textSecondary }]}
                  numberOfLines={1}
                >
                  {challenge.description}
                </Text>
              </View>

              <View style={styles.optionRight}>
                {meta.power > 0 && (
                  <PowerBars count={meta.power} color={challenge.color} />
                )}
                <View
                  style={[
                    styles.checkCircle,
                    isSelected
                      ? { backgroundColor: challenge.color, borderColor: challenge.color }
                      : { backgroundColor: 'transparent', borderColor: theme.cardBorder },
                  ]}
                >
                  {isSelected && <Ionicons name="checkmark" size={13} color="#FFFFFF" />}
                </View>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function ChallengeSelector({
  challengeId,
  difficulty,
  onChange,
  onDifficultyChange,
  theme,
  inline = false,
}) {
  const [showModal, setShowModal] = useState(false);

  const selectedChallenge =
    CHALLENGE_TYPES.find((c) => c.id === challengeId) || CHALLENGE_TYPES[0];
  const activeId = selectedChallenge.id;
  const activeMeta = MISSION_META[activeId] || MISSION_META.none;
  const difficulties = DIFFICULTY_OPTIONS[activeId] || [];
  const hasDifficulty =
    Array.isArray(DIFFICULTY_OPTIONS[activeId]) && difficulties.length > 0;

  const activeDifficulty =
    hasDifficulty && difficulties.includes(difficulty)
      ? difficulty
      : hasDifficulty
      ? selectedChallenge.defaultDifficulty || difficulties[0]
      : null;

  const handleSelectChallenge = (challenge) => {
    const nextDifficulties = DIFFICULTY_OPTIONS[challenge.id];
    onChange?.(challenge.id);

    if (!Array.isArray(nextDifficulties) || nextDifficulties.length === 0) {
      onDifficultyChange?.(null);
      if (!inline) setShowModal(false);
    } else if (!nextDifficulties.includes(difficulty)) {
      onDifficultyChange?.(challenge.defaultDifficulty || nextDifficulties[0]);
    }
  };

  if (inline) {
    return (
      <ChallengePickerDeck
        activeId={activeId}
        selectedChallenge={selectedChallenge}
        hasDifficulty={hasDifficulty}
        difficulties={difficulties}
        activeDifficulty={activeDifficulty}
        onSelectChallenge={handleSelectChallenge}
        onDifficultyChange={onDifficultyChange}
        theme={theme}
      />
    );
  }

  return (
    <View>
      {/* Current Selection Display Card */}
      <Pressable
        onPress={() => setShowModal(true)}
        testID="challenge-selector-card"
        accessibilityRole="button"
        accessibilityLabel={`Select wake-up challenge. Current: ${selectedChallenge.name}${
          activeDifficulty ? `, ${activeDifficulty}` : ''
        }`}
        style={({ pressed }) => [
          styles.selectorCard,
          {
            backgroundColor: theme.card,
            borderColor: withAlpha(selectedChallenge.color, '4D'),
            opacity: pressed ? 0.85 : 1,
            transform: [{ scale: pressed ? 0.985 : 1 }],
          },
        ]}
      >
        <LinearGradient
          pointerEvents="none"
          colors={[withAlpha(activeMeta.grad[0], '28'), 'transparent']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={StyleSheet.absoluteFill}
        />

        <View style={styles.selectorMain}>
          <LinearGradient
            colors={activeId === 'none' ? ['#334155', '#1E293B'] : activeMeta.grad}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.challengeIcon}
          >
            <Ionicons name={selectedChallenge.icon} size={20} color="#FFFFFF" />
          </LinearGradient>
          <View style={styles.selectorInfo}>
            <Text style={[styles.selectorTitle, { color: theme.text }]} numberOfLines={1}>
              {selectedChallenge.name}
            </Text>
            <Text
              style={[styles.selectorDesc, { color: theme.textSecondary }]}
              numberOfLines={1}
            >
              {selectedChallenge.description}
            </Text>
          </View>
        </View>

        {hasDifficulty && !!activeDifficulty && (
          <View
            style={[
              styles.difficultyBadge,
              { backgroundColor: withAlpha(selectedChallenge.color, '26') },
            ]}
          >
            <Text style={[styles.difficultyText, { color: selectedChallenge.color }]}>
              {activeDifficulty}
            </Text>
          </View>
        )}

        <Ionicons
          name="chevron-forward"
          size={16}
          color={theme.textMuted}
          style={{ opacity: 0.7 }}
        />
      </Pressable>

      {/* Challenge Picker Modal */}
      <Modal
        visible={showModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowModal(false)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setShowModal(false)}>
          <Pressable
            onPress={() => {}}
            style={[
              styles.modalSheet,
              { backgroundColor: theme.bgSecondary, borderColor: theme.cardBorder },
            ]}
          >
            <View style={[styles.dragHandle, { backgroundColor: theme.cardBorder }]} />

            <View style={[styles.modalHeader, { borderBottomColor: theme.cardBorder }]}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>Wake-Up Mission</Text>
              <Pressable
                onPress={() => setShowModal(false)}
                hitSlop={10}
                testID="challenge-modal-close"
                accessibilityRole="button"
                accessibilityLabel="Close challenge picker"
                style={({ pressed }) => ({ opacity: pressed ? 0.45 : 0.75 })}
              >
                <Ionicons name="close" size={22} color={theme.textSecondary} />
              </Pressable>
            </View>

            <ScrollView
              contentContainerStyle={styles.modalContent}
              showsVerticalScrollIndicator={false}
            >
              <ChallengePickerDeck
                activeId={activeId}
                selectedChallenge={selectedChallenge}
                hasDifficulty={hasDifficulty}
                difficulties={difficulties}
                activeDifficulty={activeDifficulty}
                onSelectChallenge={handleSelectChallenge}
                onDifficultyChange={onDifficultyChange}
                theme={theme}
              />
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  deck: {
    gap: 12,
  },
  heroBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    padding: 15,
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
  },
  heroIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOpacity: 0.45,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  heroInfo: {
    flex: 1,
    gap: 3,
  },
  heroTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  heroTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 16,
  },
  heroBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  heroBadgeText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 0.6,
  },
  heroSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12.5,
  },
  heroPowerCol: {
    alignItems: 'center',
    gap: 3,
  },
  heroPowerLabel: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9,
    letterSpacing: 0.5,
  },
  powerWrap: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 2.5,
    height: 13,
  },
  powerBar: {
    width: 3.5,
    borderRadius: 2,
  },
  diffCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  diffHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  diffHeaderHint: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11.5,
  },
  difficultyRow: {
    flexDirection: 'row',
    gap: 8,
  },
  difficultyChipWrap: {
    flex: 1,
    paddingVertical: 11,
    paddingHorizontal: 8,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    gap: 2,
    overflow: 'hidden',
  },
  difficultyChipText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13.5,
  },
  difficultyStatText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 13,
    borderRadius: 16,
    borderWidth: 1,
  },
  infoText: {
    flex: 1,
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12.5,
    lineHeight: 18.5,
  },
  sectionTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10.5,
    letterSpacing: 1,
  },
  optionList: {
    gap: 9,
  },
  challengeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 13,
    borderRadius: 18,
    gap: 12,
    overflow: 'hidden',
  },
  optionIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  optionTexts: {
    flex: 1,
    gap: 3,
  },
  optionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  optionTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 14.5,
  },
  miniBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 5,
  },
  miniBadgeText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 8.5,
    letterSpacing: 0.5,
  },
  optionDesc: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
  },
  optionRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  checkCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  selectorMain: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  challengeIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectorInfo: {
    flex: 1,
  },
  selectorTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 14.5,
  },
  selectorDesc: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    marginTop: 2,
  },
  difficultyBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  difficultyText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 11,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    maxHeight: '88%',
    paddingTop: 12,
  },
  dragHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 10,
    opacity: 0.6,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  modalTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 18,
  },
  modalContent: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 34,
  },
});
