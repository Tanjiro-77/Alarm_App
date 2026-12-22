import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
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

const withAlpha = (color, hexAlpha) =>
  typeof color === 'string' && /^#[0-9A-Fa-f]{6}$/.test(color)
    ? `${color}${hexAlpha}`
    : color;

export default function ChallengeSelector({
  challengeId,
  difficulty,
  onChange,
  onDifficultyChange,
  theme,
}) {
  const [showModal, setShowModal] = useState(false);

  const selectedChallenge =
    CHALLENGE_TYPES.find((c) => c.id === challengeId) || CHALLENGE_TYPES[0];
  const activeId = selectedChallenge.id;
  const difficulties = DIFFICULTY_OPTIONS[activeId] || [];
  const hasDifficulty = Array.isArray(DIFFICULTY_OPTIONS[activeId]) && difficulties.length > 0;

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
      setShowModal(false);
    } else if (!nextDifficulties.includes(difficulty)) {
      onDifficultyChange?.(challenge.defaultDifficulty || nextDifficulties[0]);
    }
  };

  return (
    <View>
      {/* Current Selection Display */}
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
            borderColor: withAlpha(selectedChallenge.color, '40'),
            borderWidth: 1,
            borderRadius: 18,
            opacity: pressed ? 0.78 : 1,
            transform: [{ scale: pressed ? 0.985 : 1 }],
          },
        ]}
      >
        <View style={styles.selectorMain}>
          <View
            style={[
              styles.challengeIcon,
              {
                backgroundColor: withAlpha(selectedChallenge.color, '24'),
                borderWidth: 1,
                borderColor: withAlpha(selectedChallenge.color, '4A'),
              },
            ]}
          >
            <Ionicons
              name={selectedChallenge.icon}
              size={20}
              color={selectedChallenge.color}
            />
          </View>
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
              { backgroundColor: withAlpha(selectedChallenge.color, '24') },
            ]}
          >
            <Text style={[styles.difficultyText, { color: selectedChallenge.color }]}>
              {activeDifficulty}
            </Text>
          </View>
        )}

        <Ionicons name="chevron-forward" size={16} color={theme.textMuted} style={{ opacity: 0.65 }} />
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
              <Text style={[styles.modalTitle, { color: theme.text }]}>Wake-Up Challenge</Text>
              <Pressable
                onPress={() => setShowModal(false)}
                hitSlop={10}
                testID="challenge-modal-close"
                accessibilityRole="button"
                accessibilityLabel="Close challenge picker"
                style={({ pressed }) => ({ opacity: pressed ? 0.45 : 0.75 })}
              >
                <Ionicons name="close" size={20} color={theme.textSecondary} />
              </Pressable>
            </View>

            <ScrollView
              contentContainerStyle={styles.modalContent}
              showsVerticalScrollIndicator={false}
            >
              {CHALLENGE_TYPES.map((challenge) => {
                const isSelected = activeId === challenge.id;
                return (
                  <Pressable
                    key={challenge.id}
                    testID={`challenge-option-${challenge.id}`}
                    accessibilityRole="button"
                    accessibilityLabel={challenge.name}
                    accessibilityState={{ selected: isSelected }}
                    onPress={() => handleSelectChallenge(challenge)}
                    style={({ pressed }) => [
                      styles.challengeOption,
                      {
                        backgroundColor: isSelected
                          ? withAlpha(challenge.color, '1A')
                          : theme.card,
                        borderColor: isSelected ? challenge.color : theme.cardBorder,
                        opacity: pressed ? 0.72 : 1,
                      },
                    ]}
                  >
                    <View style={styles.optionLeft}>
                      <View
                        style={[
                          styles.optionIcon,
                          { backgroundColor: withAlpha(challenge.color, '1F') },
                        ]}
                      >
                        <Ionicons name={challenge.icon} size={20} color={challenge.color} />
                      </View>
                      <View style={styles.optionTexts}>
                        <Text style={[styles.optionTitle, { color: theme.text }]}>
                          {challenge.name}
                        </Text>
                        <Text style={[styles.optionDesc, { color: theme.textSecondary }]}>
                          {challenge.description}
                        </Text>
                      </View>
                    </View>

                    {isSelected && (
                      <Ionicons name="checkmark-circle" size={20} color={challenge.color} />
                    )}
                  </Pressable>
                );
              })}

              {/* Difficulty Selector */}
              {hasDifficulty && (
                <View style={[styles.difficultySection, { borderTopColor: theme.cardBorder }]}>
                  <Text style={[styles.sectionTitle, { color: theme.textMuted }]}>DIFFICULTY</Text>
                  <View style={styles.difficultyRow}>
                    {difficulties.map((diff) => {
                      const isSelected = activeDifficulty === diff;
                      return (
                        <Pressable
                          key={diff}
                          testID={`challenge-difficulty-${diff}`}
                          accessibilityRole="button"
                          accessibilityLabel={`${diff} difficulty`}
                          accessibilityState={{ selected: isSelected }}
                          onPress={() => onDifficultyChange?.(diff)}
                          style={({ pressed }) => [
                            styles.difficultyChip,
                            {
                              backgroundColor: isSelected
                                ? selectedChallenge.color
                                : theme.cardElevated || theme.card,
                              borderColor: isSelected
                                ? selectedChallenge.color
                                : theme.cardBorder,
                              opacity: pressed ? 0.72 : 1,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.difficultyChipText,
                              { color: isSelected ? '#FFFFFF' : theme.textSecondary },
                            ]}
                          >
                            {diff}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>

                  <View style={styles.difficultyDesc}>
                    {difficulties.map((diff) => (
                      <Text
                        key={diff}
                        style={[
                          styles.difficultyDescText,
                          {
                            color:
                              activeDifficulty === diff
                                ? selectedChallenge.color
                                : theme.textMuted,
                          },
                        ]}
                      >
                        {diff}: {getDifficultyDescription(activeId, diff)}
                      </Text>
                    ))}
                  </View>
                </View>
              )}

              {/* Info for challenges without difficulty */}
              {!hasDifficulty && activeId !== 'none' && (
                <View style={[styles.infoSection, { borderTopColor: theme.cardBorder }]}>
                  <Text style={[styles.sectionTitle, { color: theme.textMuted }]}>HOW IT WORKS</Text>
                  <Text style={[styles.infoText, { color: theme.textSecondary }]}>
                    {getChallengeInfo(activeId)}
                  </Text>
                </View>
              )}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

function getDifficultyDescription(challengeId, difficulty) {
  const descriptions = {
    math: {
      Easy: 'Single-digit addition/subtraction (3 problems)',
      Medium: 'Multi-digit with multiplication (5 problems)',
      Hard: 'All operations up to 100 (7 problems)',
    },
    memory: {
      Easy: '4 colors, 4 steps, 1s display',
      Medium: '5 colors, 6 steps, 0.8s display',
      Hard: '6 colors, 8 steps, 0.6s display',
    },
    shake: {
      Light: '~15 shakes, 3 seconds',
      Medium: '~25 shakes, 5 seconds',
      Intense: '~40 shakes, 8 seconds',
    },
  };
  return descriptions[challengeId]?.[difficulty] || '';
}

function getChallengeInfo(challengeId) {
  const infos = {
    qr_code:
      "Print a QR code and place it in your bathroom or kitchen. When the alarm rings, scan it with your camera to prove you're up.",
    nfc: 'Register blank NFC tags (stickers/cards) in the app, then stick them where you wake up. Tap your phone to the tag to dismiss.',
    barcode:
      'Scan the barcode on your toothpaste, shampoo, or vitamins. Keep that product where you start your day.',
    none: 'Standard slide-to-dismiss. No extra challenge required.',
  };
  return infos[challengeId] || '';
}

const styles = StyleSheet.create({
  selectorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
  },
  selectorMain: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  challengeIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectorInfo: {
    flex: 1,
  },
  selectorTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14.5,
  },
  selectorDesc: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    marginTop: 2,
    opacity: 0.8,
  },
  difficultyBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  difficultyText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: StyleSheet.hairlineWidth,
    maxHeight: '85%',
    paddingTop: 12,
  },
  dragHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 10,
    opacity: 0.55,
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
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 17,
  },
  modalContent: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 34,
    gap: 10,
  },
  challengeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  optionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  optionIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionTexts: {
    flex: 1,
  },
  optionTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14.5,
  },
  optionDesc: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    marginTop: 2,
    opacity: 0.8,
  },
  difficultySection: {
    marginTop: 6,
    paddingTop: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  sectionTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
    letterSpacing: 0.8,
    opacity: 0.75,
  },
  difficultyRow: {
    flexDirection: 'row',
    gap: 8,
  },
  difficultyChip: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
  },
  difficultyChipText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
  },
  difficultyDesc: {
    gap: 5,
  },
  difficultyDescText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11.5,
    lineHeight: 17,
  },
  infoSection: {
    marginTop: 6,
    paddingTop: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  infoText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    lineHeight: 20,
  },
});