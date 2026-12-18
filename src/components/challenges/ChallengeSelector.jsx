import React, { useState } from 'react';
import { View, Text, Pressable, StyleSheet, Modal, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CHALLENGE_TYPES, MATH_DIFFICULTY, MEMORY_DIFFICULTY, SHAKE_DIFFICULTY } from '../../constants/challenges';

const DIFFICULTY_OPTIONS = {
  math: Object.keys(MATH_DIFFICULTY),
  memory: Object.keys(MEMORY_DIFFICULTY),
  shake: Object.keys(SHAKE_DIFFICULTY),
  qr_code: null,
  nfc: null,
  barcode: null,
  none: null,
};

export default function ChallengeSelector({ 
  challengeId, 
  difficulty, 
  onChange, 
  onDifficultyChange,
  theme 
}) {
  const [showModal, setShowModal] = useState(false);
  
  const selectedChallenge = CHALLENGE_TYPES.find((c) => c.id === challengeId) || CHALLENGE_TYPES[0];
  const hasDifficulty = DIFFICULTY_OPTIONS[challengeId] !== null;
  const difficulties = DIFFICULTY_OPTIONS[challengeId] || [];

  return (
    <View>
      {/* Current Selection Display */}
      <Pressable
        onPress={() => setShowModal(true)}
        style={[
          styles.selectorCard,
          { backgroundColor: theme.card, borderColor: theme.cardBorder },
        ]}
      >
        <View style={styles.selectorMain}>
          <View style={[
            styles.challengeIcon,
            { backgroundColor: selectedChallenge.color + '20' },
          ]}>
            <Ionicons name={selectedChallenge.icon} size={22} color={selectedChallenge.color} />
          </View>
          <View style={styles.selectorInfo}>
            <Text style={[styles.selectorTitle, { color: theme.text }]}>
              {selectedChallenge.name}
            </Text>
            <Text style={[styles.selectorDesc, { color: theme.textSecondary }]}>
              {selectedChallenge.description}
            </Text>
          </View>
        </View>
        
        {hasDifficulty && difficulty && (
          <View style={[
            styles.difficultyBadge,
            { backgroundColor: selectedChallenge.color + '30' },
          ]}>
            <Text style={[styles.difficultyText, { color: selectedChallenge.color }]}>
              {difficulty}
            </Text>
          </View>
        )}
        
        <Ionicons name="chevron-forward" size={18} color={theme.textMuted} />
      </Pressable>

      {/* Modal */}
      <Modal visible={showModal} animationType="slide" transparent onRequestClose={() => setShowModal(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setShowModal(false)}>
          <Pressable onPress={() => {}} style={[
            styles.modalSheet,
            { backgroundColor: theme.bgSecondary, borderColor: theme.cardBorder },
          ]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>Wake-Up Challenge</Text>
              <Pressable onPress={() => setShowModal(false)}>
                <Ionicons name="close" size={24} color={theme.text} />
              </Pressable>
            </View>

            <ScrollView contentContainerStyle={styles.modalContent} showsVerticalScrollIndicator={false}>
              {CHALLENGE_TYPES.map((challenge) => (
                <Pressable
                  key={challenge.id}
                  onPress={() => {
                    onChange(challenge.id);
                    if (!DIFFICULTY_OPTIONS[challenge.id]) {
                      onDifficultyChange?.(null);
                      setShowModal(false);
                    }
                  }}
                  style={[
                    styles.challengeOption,
                    { 
                      backgroundColor: challengeId === challenge.id ? challenge.color + '20' : theme.card,
                      borderColor: challengeId === challenge.id ? challenge.color : theme.cardBorder,
                    },
                  ]}
                >
                  <View style={styles.optionLeft}>
                    <View style={[
                      styles.optionIcon,
                      { backgroundColor: challenge.color + '20' },
                    ]}>
                      <Ionicons name={challenge.icon} size={22} color={challenge.color} />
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
                  
                  {challengeId === challenge.id && (
                    <Ionicons name="checkmark-circle" size={22} color={challenge.color} />
                  )}
                </Pressable>
              ))}

              {/* Difficulty Selector (shown when challenge has difficulty) */}
              {hasDifficulty && (
                <View style={styles.difficultySection}>
                  <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>Difficulty</Text>
                  <View style={styles.difficultyRow}>
                    {difficulties.map((diff) => (
                      <Pressable
                        key={diff}
                        onPress={() => onDifficultyChange(diff)}
                        style={[
                          styles.difficultyChip,
                          { 
                            backgroundColor: difficulty === diff ? selectedChallenge.color : theme.cardElevated,
                            borderColor: difficulty === diff ? selectedChallenge.color : theme.cardBorder,
                          },
                        ]}
                      >
                        <Text style={[
                          styles.difficultyChipText,
                          { color: difficulty === diff ? '#FFFFFF' : theme.textSecondary },
                        ]}>
                          {diff}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                  
                  {/* Difficulty descriptions */}
                  <View style={styles.difficultyDesc}>
                    {difficulties.map((diff) => (
                      <Text key={diff} style={[
                        styles.difficultyDescText,
                        { color: difficulty === diff ? selectedChallenge.color : theme.textMuted },
                      ]}>
                        {diff}: {getDifficultyDescription(challengeId, diff)}
                      </Text>
                    ))}
                  </View>
                </View>
              )}

              {/* Info for challenges without difficulty */}
              {!hasDifficulty && challengeId !== 'none' && (
                <View style={styles.infoSection}>
                  <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>How it works</Text>
                  <Text style={[styles.infoText, { color: theme.textMuted }]}>
                    {getChallengeInfo(challengeId)}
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
      Intense: '~35 shakes, 8 seconds',
    },
  };
  return descriptions[challengeId]?.[difficulty] || '';
}

function getChallengeInfo(challengeId) {
  const infos = {
    qr_code: 'Print a QR code and place it in your bathroom or kitchen. When the alarm rings, scan it with your camera to prove you\'re up.',
    nfc: 'Buy blank NFC tags (stickers/cards). Register them in the app, then stick them where you wake up. Tap your phone to the tag to dismiss.',
    barcode: 'Scan the barcode on your toothpaste, shampoo, vitamins, or any product you use each morning. Keep that product where you start your day.',
    none: 'Standard slide-to-dismiss. No extra challenge required.',
  };
  return infos[challengeId] || '';
}

const styles = StyleSheet.create({
  selectorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
  },
  selectorMain: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  challengeIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectorInfo: { flex: 1 },
  selectorTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
  },
  selectorDesc: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    marginTop: 2,
  },
  difficultyBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  difficultyText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255,255,255,0.08)',
  },
  modalTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 18,
  },
  modalContent: {
    padding: 20,
    gap: 12,
  },
  challengeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
  },
  optionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  optionIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionTexts: { flex: 1 },
  optionTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
  },
  optionDesc: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    marginTop: 2,
  },
  difficultySection: {
    marginTop: 8,
    paddingTop: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.08)',
    gap: 12,
  },
  sectionTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
    letterSpacing: 0.5,
  },
  difficultyRow: {
    flexDirection: 'row',
    gap: 8,
  },
  difficultyChip: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  difficultyChipText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
  },
  difficultyDesc: {
    gap: 6,
  },
  difficultyDescText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    lineHeight: 18,
  },
  infoSection: {
    marginTop: 8,
    paddingTop: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.08)',
    gap: 8,
  },
  infoText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    lineHeight: 20,
  },
});