import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import {
  CHALLENGE_TYPES,
  MATH_DIFFICULTY,
  MEMORY_DIFFICULTY,
  SHAKE_DIFFICULTY,
  STEPS_DIFFICULTY,
} from '../../constants/challenges';
import { isLightSurface, withAlpha } from '../LiquidGlass';

const DIFFICULTY_OPTIONS = {
  math: Object.keys(MATH_DIFFICULTY),
  memory: Object.keys(MEMORY_DIFFICULTY),
  shake: Object.keys(SHAKE_DIFFICULTY),
  typing: ['Easy', 'Medium', 'Hard'],
  steps: Object.keys(STEPS_DIFFICULTY),
  qr_code: null,
  nfc: null,
  barcode: null,
  photo: null,
  none: null,
};

const MISSION_META = {
  none: { badge: 'CLASSIC', power: 0, tagline: 'Gentle slide to turn off' },
  math: { badge: 'BRAIN', power: 2, tagline: 'Arithmetic wakes your cortex' },
  memory: { badge: 'FOCUS', power: 2, tagline: 'Recall the glowing sequence' },
  shake: { badge: 'MOTION', power: 2, tagline: 'High-energy physical burst' },
  typing: { badge: 'FOCUS', power: 2, tagline: 'Type a phrase to wake your brain' },
  steps: { badge: 'WALK', power: 3, tagline: 'Walk out of bed to silence' },
  photo: { badge: 'PHOTO', power: 3, tagline: 'Snap your sink, desk, or window' },
  qr_code: { badge: 'CAMERA', power: 3, tagline: 'Forces you out of bed' },
  nfc: { badge: 'TAP TAG', power: 3, tagline: 'Instant tap across the room' },
  barcode: { badge: 'SCAN', power: 3, tagline: 'Scan toothpaste or coffee' },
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
  typing: {
    Easy: { stat: 'Short', detail: '4-word morning phrase' },
    Medium: { stat: 'Medium', detail: 'Full sentence affirmation' },
    Hard: { stat: 'Long', detail: 'High-focus quote' },
  },
  steps: {
    Easy: { stat: '15 steps', detail: 'Quick walk to the door' },
    Medium: { stat: '30 steps', detail: 'Full walk to kitchen/bath' },
    Hard: { stat: '50 steps', detail: 'Heavy sleeper walk-off' },
  },
};

function resolvePalette(theme) {
  const isLight =
    typeof theme?.isDark === 'boolean'
      ? !theme.isDark
      : isLightSurface(theme?.card || theme?.bg);
  const accent = theme?.accent || '#FF5A1F';
  return {
    isLight,
    accent,
    accentGradEnd: theme?.accentGradEnd || accent,
    accentSoft: theme?.accentSoft || withAlpha(accent, isLight ? 0.1 : 0.15),
    textOnAccent: theme?.textOnAccent || '#FFFFFF',
    cardBg: theme?.card || (isLight ? '#FFFFFF' : '#1C1C1E'),
    cardElevated: theme?.cardElevated || (isLight ? '#FAF9F6' : '#1A1A22'),
    sheetBg: theme?.bgSecondary || (isLight ? '#F2F2F7' : '#0E0E13'),
    surfaceSunken: theme?.surfaceSunken || (isLight ? '#EBE7DF' : '#0A0A0E'),
    border:
      theme?.cardBorder ||
      (isLight ? 'rgba(60, 60, 67, 0.10)' : 'rgba(255,255,255,0.10)'),
    divider: isLight ? 'rgba(60, 60, 67, 0.08)' : 'rgba(255,255,255,0.07)',
    text: theme?.text || (isLight ? '#000000' : '#F6F4EF'),
    textSecondary: theme?.textSecondary || (isLight ? '#52525B' : '#A1A1AA'),
    textMuted: theme?.textMuted || '#71717A',
    inactiveBar: isLight ? 'rgba(60, 60, 67, 0.14)' : 'rgba(255,255,255,0.14)',
  };
}

function getChallengeInfo(challengeId) {
  const infos = {
    qr_code:
      'Print or display a QR code in your bathroom or kitchen. Scan it with your camera when the alarm rings to prove you are up.',
    nfc:
      'Register a blank NFC sticker or card and stick it where you start your morning. Tap your phone to the tag to silence the alarm.',
    barcode:
      'Pick a morning product (toothpaste, face wash, coffee). Keep it away from bed and scan its barcode to dismiss.',
    photo:
      'Snap a reference spot like your bathroom sink, desk, or window once. Each morning, take a photo of that same spot to prove you are up.',
    none: 'Standard slide-to-dismiss without an extra wake-up task.',
  };
  return infos[challengeId] || '';
}

function PowerBars({ count = 0, color, inactiveColor }) {
  return (
    <View style={styles.powerWrap}>
      {[1, 2, 3].map((lvl) => (
        <View
          key={lvl}
          style={[
            styles.powerBar,
            {
              height: 4 + lvl * 3,
              backgroundColor: lvl <= count ? color : inactiveColor,
            },
          ]}
        />
      ))}
    </View>
  );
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
  const palette = resolvePalette(theme);
  const activeMeta = MISSION_META[activeId] || MISSION_META.none;
  const activeStats = activeDifficulty
    ? DIFFICULTY_STATS[activeId]?.[activeDifficulty]
    : null;
  const activeColor = selectedChallenge.color || palette.accent;

  return (
    <View style={styles.deck}>
      {/* Active Mission Status Panel */}
      <View
        style={[
          styles.heroPanel,
          {
            backgroundColor: palette.cardBg,
            borderColor: palette.border,
          },
        ]}
      >
        <LinearGradient
          pointerEvents="none"
          colors={[activeColor, withAlpha(activeColor, 0.55)]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.topAccentStrip}
        />

        <View
          style={[
            styles.heroIconTile,
            {
              backgroundColor: withAlpha(activeColor, palette.isLight ? 0.12 : 0.16),
              borderColor: withAlpha(activeColor, 0.36),
            },
          ]}
        >
          <Ionicons name={selectedChallenge.icon} size={22} color={activeColor} />
        </View>

        <View style={styles.heroInfo}>
          <View style={styles.eyebrowRow}>
            <View style={[styles.ledDot, { backgroundColor: activeColor }]} />
            <Text style={[styles.microEyebrow, { color: activeColor }]}>
              {activeMeta.badge}
            </Text>
          </View>
          <Text style={[styles.heroTitle, { color: palette.text }]} numberOfLines={1}>
            {selectedChallenge.name}
          </Text>
          <Text
            style={[styles.heroSub, { color: palette.textSecondary }]}
            numberOfLines={1}
          >
            {activeStats
              ? `${activeDifficulty} · ${activeStats.detail}`
              : activeMeta.tagline}
          </Text>
        </View>

        {activeMeta.power > 0 && (
          <View style={styles.heroPowerCol}>
            <PowerBars
              count={activeMeta.power}
              color={activeColor}
              inactiveColor={palette.inactiveBar}
            />
            <Text style={[styles.heroPowerLabel, { color: palette.textMuted }]}>
              {activeMeta.power === 3 ? 'MAX' : 'MED'}
            </Text>
          </View>
        )}
      </View>

      {/* Rectangular Difficulty Rocker */}
      {hasDifficulty && (
        <View
          style={[
            styles.diffRack,
            {
              backgroundColor: palette.cardBg,
              borderColor: palette.border,
            },
          ]}
        >
          <View style={styles.diffHeader}>
            <Text style={[styles.sectionEyebrow, { color: palette.textMuted }]}>
              INTENSITY
            </Text>
            {activeStats && (
              <Text
                style={[styles.diffHeaderHint, { color: activeColor }]}
                numberOfLines={1}
              >
                {activeStats.detail}
              </Text>
            )}
          </View>

          <View
            style={[
              styles.rockerTrack,
              {
                backgroundColor: palette.surfaceSunken,
                borderColor: palette.border,
              },
            ]}
          >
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
                    styles.rockerKey,
                    {
                      backgroundColor: isSelected
                        ? activeColor
                        : 'transparent',
                      borderColor: isSelected
                        ? withAlpha(activeColor, 0.85)
                        : 'transparent',
                      transform: [{ scale: pressed ? 0.97 : 1 }],
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.rockerTitle,
                      { color: isSelected ? '#FFFFFF' : palette.text },
                    ]}
                  >
                    {diff}
                  </Text>
                  {stat && (
                    <Text
                      style={[
                        styles.rockerStat,
                        {
                          color: isSelected
                            ? 'rgba(255,255,255,0.88)'
                            : palette.textMuted,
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

      {/* Physical Mission Calibration Note */}
      {!hasDifficulty && activeId !== 'none' && (
        <View
          style={[
            styles.infoCard,
            {
              backgroundColor: palette.cardBg,
              borderColor: palette.border,
            },
          ]}
        >
          <View style={[styles.infoRail, { backgroundColor: activeColor }]} />
          <Ionicons
            name="information-circle-outline"
            size={18}
            color={activeColor}
            style={{ marginTop: 1 }}
          />
          <Text style={[styles.infoText, { color: palette.textSecondary }]}>
            {getChallengeInfo(activeId)}
          </Text>
        </View>
      )}

      {/* Mission Instrument Rack */}
      <View style={styles.rackSection}>
        <View style={styles.rackSectionHeader}>
          <Text style={[styles.sectionEyebrow, { color: palette.textMuted }]}>
            {hasDifficulty ? 'SELECT MISSION' : 'SELECT MISSION'}
          </Text>
          <Text style={[styles.rackCountText, { color: palette.textMuted }]}>
            {String(CHALLENGE_TYPES.length).padStart(2, '0')} MODES
          </Text>
        </View>

        <View
          style={[
            styles.missionRack,
            {
              backgroundColor: palette.cardBg,
              borderColor: palette.border,
            },
          ]}
        >
          {CHALLENGE_TYPES.map((challenge, index) => {
            const isSelected = activeId === challenge.id;
            const meta = MISSION_META[challenge.id] || MISSION_META.none;
            const itemColor = challenge.color || palette.accent;
            const isLast = index === CHALLENGE_TYPES.length - 1;

            return (
              <Pressable
                key={challenge.id}
                testID={`challenge-option-${challenge.id}`}
                accessibilityRole="button"
                accessibilityLabel={challenge.name}
                accessibilityState={{ selected: isSelected }}
                onPress={() => onSelectChallenge(challenge)}
                style={({ pressed }) => [
                  styles.rackRow,
                  {
                    backgroundColor: isSelected
                      ? withAlpha(itemColor, palette.isLight ? 0.08 : 0.12)
                      : pressed
                      ? palette.cardElevated
                      : 'transparent',
                    borderBottomWidth: isLast ? 0 : StyleSheet.hairlineWidth,
                    borderBottomColor: palette.divider,
                  },
                ]}
              >
                {/* Left Armed LED Rail */}
                <View
                  style={[
                    styles.rowRail,
                    {
                      backgroundColor: isSelected ? itemColor : 'transparent',
                    },
                  ]}
                />

                <Text style={[styles.rowIndex, { color: palette.textMuted }]}>
                  {String(index + 1).padStart(2, '0')}
                </Text>

                <View
                  style={[
                    styles.optionIconTile,
                    {
                      backgroundColor: isSelected
                        ? itemColor
                        : withAlpha(itemColor, palette.isLight ? 0.11 : 0.15),
                      borderColor: isSelected
                        ? itemColor
                        : withAlpha(itemColor, 0.34),
                    },
                  ]}
                >
                  <Ionicons
                    name={challenge.icon}
                    size={18}
                    color={isSelected ? '#FFFFFF' : itemColor}
                  />
                </View>

                <View style={styles.optionTexts}>
                  <View style={styles.optionTitleRow}>
                    <Text
                      style={[styles.optionTitle, { color: palette.text }]}
                      numberOfLines={1}
                    >
                      {challenge.name}
                    </Text>
                    <View
                      style={[
                        styles.miniBadge,
                        {
                          backgroundColor: withAlpha(
                            itemColor,
                            palette.isLight ? 0.1 : 0.14
                          ),
                          borderColor: withAlpha(itemColor, 0.32),
                        },
                      ]}
                    >
                      <Text style={[styles.miniBadgeText, { color: itemColor }]}>
                        {meta.badge}
                      </Text>
                    </View>
                  </View>
                  <Text
                    style={[styles.optionDesc, { color: palette.textSecondary }]}
                    numberOfLines={1}
                  >
                    {challenge.description}
                  </Text>
                </View>

                <View style={styles.optionRight}>
                  {meta.power > 0 && (
                    <PowerBars
                      count={meta.power}
                      color={itemColor}
                      inactiveColor={palette.inactiveBar}
                    />
                  )}
                  <View
                    style={[
                      styles.checkSquare,
                      isSelected
                        ? { backgroundColor: itemColor, borderColor: itemColor }
                        : {
                            backgroundColor: palette.surfaceSunken,
                            borderColor: palette.border,
                          },
                    ]}
                  >
                    {isSelected && (
                      <Ionicons name="checkmark" size={12} color="#FFFFFF" />
                    )}
                  </View>
                </View>
              </Pressable>
            );
          })}
        </View>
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

  const palette = resolvePalette(theme);
  const triggerColor =
    activeId === 'none'
      ? palette.textMuted
      : selectedChallenge.color || palette.accent;

  return (
    <View>
      {/* Trigger Card — Crisp Matte 14px Hardware Tile */}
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
            backgroundColor: palette.cardBg,
            borderColor: palette.border,
            transform: [{ scale: pressed ? 0.985 : 1 }],
          },
        ]}
      >
        <View
          style={[
            styles.selectorRail,
            { backgroundColor: triggerColor },
          ]}
        />

        <View
          style={[
            styles.challengeIconTile,
            {
              backgroundColor: withAlpha(
                triggerColor,
                palette.isLight ? 0.11 : 0.16
              ),
              borderColor: withAlpha(triggerColor, 0.36),
            },
          ]}
        >
          <Ionicons
            name={selectedChallenge.icon}
            size={20}
            color={triggerColor}
          />
        </View>

        <View style={styles.selectorInfo}>
          <View style={styles.eyebrowRow}>
            <View style={[styles.ledDot, { backgroundColor: triggerColor }]} />
            <Text style={[styles.microEyebrow, { color: palette.textMuted }]}>
              {activeId === 'none' ? 'DISMISS MODE' : 'WAKE-UP MISSION'}
            </Text>
          </View>
          <Text
            style={[styles.selectorTitle, { color: palette.text }]}
            numberOfLines={1}
          >
            {selectedChallenge.name}
          </Text>
        </View>

        {hasDifficulty && !!activeDifficulty && (
          <View
            style={[
              styles.difficultyBadge,
              {
                backgroundColor: withAlpha(
                  triggerColor,
                  palette.isLight ? 0.11 : 0.16
                ),
                borderColor: withAlpha(triggerColor, 0.38),
              },
            ]}
          >
            <Text style={[styles.difficultyText, { color: triggerColor }]}>
              {activeDifficulty}
            </Text>
          </View>
        )}

        <Ionicons
          name="chevron-forward"
          size={16}
          color={palette.textMuted}
        />
      </Pressable>

      {/* Revamped Mission Control Modal Sheet */}
      <Modal
        visible={showModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowModal(false)}
      >
        <Pressable
          style={[
            styles.modalBackdrop,
            {
              backgroundColor: palette.isLight
                ? 'rgba(60, 60, 67, 0.42)'
                : 'rgba(0,0,0,0.72)',
            },
          ]}
          onPress={() => setShowModal(false)}
        >
          <Pressable
            onPress={() => {}}
            style={[
              styles.modalSheet,
              {
                backgroundColor: palette.sheetBg,
                borderColor: palette.border,
              },
            ]}
          >
            <LinearGradient
              pointerEvents="none"
              colors={[palette.accent, palette.accentGradEnd]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.topAccentStrip}
            />

            <View
              style={[
                styles.dragHandle,
                {
                  backgroundColor: palette.isLight
                    ? 'rgba(60, 60, 67, 0.20)'
                    : 'rgba(255,255,255,0.22)',
                },
              ]}
            />

            <View
              style={[
                styles.modalHeader,
                { borderBottomColor: palette.divider },
              ]}
            >
              <View style={styles.modalHeaderText}>
                <View style={styles.eyebrowRow}>
                  <View
                    style={[styles.ledDot, { backgroundColor: palette.accent }]}
                  />
                  <Text style={[styles.microEyebrow, { color: palette.accent }]}>
                    MISSION CONTROL
                  </Text>
                </View>
                <Text style={[styles.modalTitle, { color: palette.text }]}>
                  Wake-Up Mission
                </Text>
              </View>

              <Pressable
                onPress={() => setShowModal(false)}
                hitSlop={8}
                testID="challenge-modal-close"
                accessibilityRole="button"
                accessibilityLabel="Close challenge picker"
                style={({ pressed }) => [
                  styles.modalCloseBtn,
                  {
                    backgroundColor: palette.cardBg,
                    borderColor: palette.border,
                    transform: [{ scale: pressed ? 0.94 : 1 }],
                  },
                ]}
              >
                <Ionicons name="close" size={18} color={palette.text} />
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
    gap: 14,
  },
  topAccentStrip: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 2.5,
  },
  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  ledDot: {
    width: 6,
    height: 6,
    borderRadius: 999,
  },
  microEyebrow: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10,
    letterSpacing: 1.4,
  },
  heroPanel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 15,
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    position: 'relative',
  },
  heroIconTile: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroInfo: {
    flex: 1,
    gap: 2,
  },
  heroTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 17,
    letterSpacing: -0.4,
  },
  heroSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
  },
  heroPowerCol: {
    alignItems: 'center',
    gap: 4,
  },
  heroPowerLabel: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9,
    letterSpacing: 0.9,
  },
  powerWrap: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 2.5,
    height: 14,
  },
  powerBar: {
    width: 3.5,
    borderRadius: 1.5,
  },
  diffRack: {
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 12,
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
    fontSize: 11,
    flexShrink: 1,
  },
  rockerTrack: {
    flexDirection: 'row',
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 3,
    gap: 3,
  },
  rockerKey: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  rockerTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13,
    letterSpacing: -0.1,
  },
  rockerStat: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    position: 'relative',
  },
  infoRail: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    width: 3,
  },
  infoText: {
    flex: 1,
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12.5,
    lineHeight: 18,
  },
  rackSection: {
    gap: 8,
  },
  rackSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  sectionEyebrow: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10.5,
    letterSpacing: 1.5,
  },
  rackCountText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.1,
    fontVariant: ['tabular-nums'],
  },
  missionRack: {
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  rackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingLeft: 12,
    paddingRight: 12,
    gap: 9,
    position: 'relative',
  },
  rowRail: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    width: 3,
  },
  rowIndex: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10,
    width: 17,
    fontVariant: ['tabular-nums'],
  },
  optionIconTile: {
    width: 36,
    height: 36,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  optionTexts: {
    flex: 1,
    gap: 2,
  },
  optionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  optionTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 14,
    letterSpacing: -0.2,
    flexShrink: 1,
  },
  miniBadge: {
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  miniBadgeText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 8.5,
    letterSpacing: 0.7,
  },
  optionDesc: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11.5,
  },
  optionRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  checkSquare: {
    width: 20,
    height: 20,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingLeft: 14,
    paddingRight: 13,
    paddingVertical: 12,
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    position: 'relative',
  },
  selectorRail: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    width: 3,
  },
  challengeIconTile: {
    width: 40,
    height: 40,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectorInfo: {
    flex: 1,
    gap: 2,
  },
  selectorTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 14.5,
    letterSpacing: -0.2,
  },
  difficultyBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  difficultyText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 11,
    letterSpacing: 0.3,
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalSheet: {
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    maxHeight: '88%',
    paddingTop: 12,
    overflow: 'hidden',
    position: 'relative',
  },
  dragHandle: {
    width: 36,
    height: 3.5,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  modalHeaderText: {
    gap: 2,
  },
  modalTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 20,
    letterSpacing: -0.6,
  },
  modalCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 34,
  },
});
