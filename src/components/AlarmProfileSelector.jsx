import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAlarmStore } from '../context/AlarmContext';
import { showAlert } from './AppAlert';
import { loadSettings } from '../services/storage';
import { isLightSurface, withAlpha } from './LiquidGlass';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const PROFILE_ICONS = [
  'alarm-outline',
  'briefcase-outline',
  'wine-outline',
  'plane-outline',
  'person-outline',
  'home-outline',
  'school-outline',
  'fitness-outline',
  'musical-notes-outline',
  'book-outline',
  'game-controller-outline',
  'restaurant-outline',
];

const PROFILE_COLORS = [
  '#5B8DEF',
  '#60A5FA',
  '#4CC39B',
  '#F0B262',
  '#8B7EF8',
  '#F06A86',
  '#38BDF8',
  '#F06A7E',
  '#7C84F7',
  '#4CC39B',
];

const DEFAULT_PROFILES = [
  {
    id: 'all',
    name: 'All Alarms',
    icon: 'alarm-outline',
    color: '#5B8DEF',
    days: [],
    description: 'Every alarm',
  },
  {
    id: 'work',
    name: 'Work Week',
    icon: 'briefcase-outline',
    color: '#60A5FA',
    days: [1, 2, 3, 4, 5],
    description: 'Mon–Fri alarms',
  },
  {
    id: 'weekend',
    name: 'Weekend',
    icon: 'wine-outline',
    color: '#4CC39B',
    days: [0, 6],
    description: 'Sat–Sun alarms',
  },
  {
    id: 'travel',
    name: 'Travel',
    icon: 'plane-outline',
    color: '#F0B262',
    days: [],
    description: 'Custom schedule',
  },
  {
    id: 'personal',
    name: 'Personal',
    icon: 'person-outline',
    color: '#8B7EF8',
    days: [],
    description: 'Flexible alarms',
  },
];

const formatDaysDescription = (days) =>
  days.length > 0 ? days.map((d) => WEEKDAYS[d]).join(', ') : 'Flexible schedule';

export default function AlarmProfileSelector({ profile, onProfileChange, theme }) {
  const insets = useSafeAreaInsets();
  const { haptic, updateSettings } = useAlarmStore();

  const [profiles, setProfiles] = useState(DEFAULT_PROFILES);
  const [showManageModal, setShowManageModal] = useState(false);
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [editingProfile, setEditingProfile] = useState(null);

  const [customName, setCustomName] = useState('');
  const [customIcon, setCustomIcon] = useState('alarm-outline');
  const [customColor, setCustomColor] = useState('#5B8DEF');
  const [customDays, setCustomDays] = useState([]);

  const sheetBottomPad = Math.max(insets.bottom, 20) + 12;

  useEffect(() => {
    let mounted = true;
    const loadProfiles = async () => {
      try {
        const stored = await loadSettings();
        if (mounted && Array.isArray(stored?.alarmProfiles) && stored.alarmProfiles.length > 0) {
          setProfiles(stored.alarmProfiles);
        }
      } catch {
        // fallback to DEFAULT_PROFILES
      }
    };
    loadProfiles();
    return () => {
      mounted = false;
    };
  }, []);

  const saveProfiles = async (newProfiles) => {
    // Go through the shared context so profiles stay in sync with the rest of
    // settings and are not clobbered by other settings updates.
    await updateSettings({ alarmProfiles: newProfiles });
    setProfiles(newProfiles);
  };

  const openCreateModal = () => {
    haptic('light');
    setEditingProfile(null);
    setCustomName('');
    setCustomIcon('alarm-outline');
    setCustomColor('#5B8DEF');
    setCustomDays([]);
    setShowManageModal(false);
    setShowCustomModal(true);
  };

  const openEditModal = (target) => {
    haptic('light');
    setEditingProfile(target);
    setCustomName(target.name || '');
    setCustomIcon(target.icon || 'alarm-outline');
    setCustomColor(target.color || '#5B8DEF');
    setCustomDays(Array.isArray(target.days) ? target.days : []);
    setShowManageModal(false);
    setShowCustomModal(true);
  };

  const closeCustomModal = () => {
    setShowCustomModal(false);
    setEditingProfile(null);
  };

  const toggleCustomDay = (dayIdx) => {
    haptic('light');
    setCustomDays((prev) =>
      prev.includes(dayIdx)
        ? prev.filter((d) => d !== dayIdx)
        : [...prev, dayIdx].sort((a, b) => a - b)
    );
  };

  const handleSaveForm = async () => {
    const trimmed = customName.trim();
    if (!trimmed) return;

    haptic('success');
    const description = formatDaysDescription(customDays);

    if (editingProfile) {
      const updated = profiles.map((p) =>
        p.id === editingProfile.id
          ? { ...p, name: trimmed, icon: customIcon, color: customColor, days: customDays, description }
          : p
      );
      await saveProfiles(updated);
    } else {
      const newProfile = {
        id: `custom_${Date.now()}`,
        name: trimmed,
        icon: customIcon,
        color: customColor,
        days: customDays,
        description,
      };
      await saveProfiles([...profiles, newProfile]);
      onProfileChange?.(newProfile);
    }

    closeCustomModal();
  };

  const handleConfirmDelete = (target) => {
    if (profiles.length <= 1) {
      showAlert('Cannot Delete', 'You must keep at least one alarm profile.');
      return;
    }

    showAlert('Delete Profile', `Delete "${target.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          haptic('medium');
          const nextProfiles = profiles.filter((p) => p.id !== target.id);
          await saveProfiles(nextProfiles);
          if (profile === target.id && nextProfiles[0]) {
            onProfileChange?.(nextProfiles[0]);
          }
          closeCustomModal();
        },
      },
    ]);
  };

  const defaultProfiles = profiles.filter((p) => !p.id.startsWith('custom_'));
  const customProfiles = profiles.filter((p) => p.id.startsWith('custom_'));
  const currentProfile = profiles.find((p) => p.id === profile) || profiles[0];
  const activeColor = currentProfile?.color || theme.accent;
  const isLight =
    typeof theme?.isDark === 'boolean' ? !theme.isDark : isLightSurface(theme?.card || theme?.bg);
  const glassCardBg = isLight
    ? 'rgba(255,255,255,0.74)'
    : withAlpha(theme.card, 0.74, 'rgba(18,24,40,0.74)');
  const glassSheetBg = isLight
    ? 'rgba(255,255,255,0.94)'
    : withAlpha(theme.bgSecondary || theme.card, 0.94, 'rgba(16,21,34,0.94)');
  const glassBorder = isLight ? 'rgba(255,255,255,0.88)' : 'rgba(182,204,255,0.20)';
  const specularPeak = isLight ? 'rgba(255,255,255,0.96)' : 'rgba(232,242,255,0.44)';

  return (
    <View>
      {/* Quick Profile Switcher */}
      <Pressable
        onPress={() => {
          haptic('light');
          setShowManageModal(true);
        }}
        accessibilityRole="button"
        accessibilityLabel={`Active profile: ${currentProfile?.name || 'All Alarms'}`}
        style={({ pressed }) => [
          styles.quickSwitcher,
          {
            backgroundColor: glassCardBg,
            borderColor: isLight ? 'rgba(255,255,255,0.88)' : withAlpha(activeColor, 0.28),
            shadowColor: isLight ? '#0F172A' : '#000000',
            shadowOpacity: isLight ? 0.07 : 0.26,
            opacity: pressed ? 0.82 : 1,
            transform: [{ scale: pressed ? 0.985 : 1 }],
          },
        ]}
      >
        <LinearGradient
          pointerEvents="none"
          colors={
            isLight
              ? ['rgba(255,255,255,0.74)', 'rgba(244,248,255,0.20)', withAlpha(activeColor, 0.04)]
              : ['rgba(224,236,255,0.14)', 'rgba(156,184,240,0.03)', withAlpha(activeColor, 0.06)]
          }
          start={{ x: 0.06, y: 0 }}
          end={{ x: 0.94, y: 1 }}
          style={[StyleSheet.absoluteFill, { borderRadius: 20 }]}
        />
        <LinearGradient
          pointerEvents="none"
          colors={['transparent', specularPeak, 'transparent']}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={styles.cardSpecularTop}
        />
        <View
          style={[
            styles.iconBadge,
            {
              width: 32,
              height: 32,
              borderRadius: 10,
              backgroundColor: withAlpha(activeColor, isLight ? 0.14 : 0.2),
              borderWidth: 1,
              borderColor: withAlpha(activeColor, isLight ? 0.28 : 0.36),
            },
          ]}
        >
          <Ionicons
            name={currentProfile?.icon || 'alarm-outline'}
            size={16}
            color={activeColor}
          />
        </View>
        <Text style={[styles.quickSwitcherName, { color: theme.text }]} numberOfLines={1}>
          {currentProfile?.name || 'All Alarms'}
        </Text>
        <View style={{ flex: 1 }} />
        <View
          style={[
            styles.switchPill,
            {
              backgroundColor: isLight ? 'rgba(15,23,42,0.06)' : 'rgba(255,255,255,0.08)',
              borderColor: isLight ? 'rgba(15,23,42,0.10)' : 'rgba(255,255,255,0.14)',
            },
          ]}
        >
          <Text
            style={{
              fontFamily: 'Ubuntu_700Bold',
              fontSize: 9.5,
              letterSpacing: 0.7,
              color: theme.textSecondary,
            }}
          >
            SWITCH
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={15} color={theme.textMuted} style={{ opacity: 0.7 }} />
      </Pressable>

      {/* Manage / Switch Profiles Modal */}
      {showManageModal && (
      <Modal
        visible
        transparent
        animationType="slide"
        onRequestClose={() => setShowManageModal(false)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setShowManageModal(false)}>
          <Pressable
            onPress={() => {}}
            style={[
              styles.modalSheet,
              { backgroundColor: glassSheetBg, borderColor: glassBorder },
            ]}
          >
            <LinearGradient
              pointerEvents="none"
              colors={
                isLight
                  ? ['rgba(255,255,255,0.82)', 'rgba(244,248,255,0.2)', 'transparent']
                  : ['rgba(224,236,255,0.14)', 'rgba(156,184,240,0.03)', 'transparent']
              }
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 0.45 }}
              style={StyleSheet.absoluteFill}
            />
            <LinearGradient
              pointerEvents="none"
              colors={['transparent', specularPeak, 'transparent']}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={styles.sheetSpecularTop}
            />
            <View
              style={[
                styles.dragHandle,
                { backgroundColor: isLight ? 'rgba(15,23,42,0.18)' : 'rgba(255,255,255,0.28)' },
              ]}
            />

            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>Alarm Profiles</Text>
              <Pressable
                onPress={() => setShowManageModal(false)}
                hitSlop={10}
                style={({ pressed }) => ({ opacity: pressed ? 0.45 : 0.7 })}
              >
                <Ionicons name="close" size={20} color={theme.textSecondary} />
              </Pressable>
            </View>

            <ScrollView
              contentContainerStyle={[styles.modalContent, { paddingBottom: sheetBottomPad }]}
              showsVerticalScrollIndicator={false}
            >
              {/* Default Profiles */}
              <View style={styles.section}>
                <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>DEFAULT</Text>
                {defaultProfiles.map((p) => {
                  const isActive = profile === p.id;
                  return (
                    <Pressable
                      key={p.id}
                      onPress={() => {
                        haptic('light');
                        onProfileChange?.(p);
                        setShowManageModal(false);
                      }}
                      style={({ pressed }) => [
                        styles.profileOption,
                        {
                          backgroundColor: isActive ? theme.card : 'transparent',
                          borderColor: isActive ? theme.cardBorder : 'transparent',
                          opacity: pressed ? 0.65 : 1,
                        },
                      ]}
                    >
                      <View style={[styles.iconBadge, { backgroundColor: `${p.color}1F` }]}>
                        <Ionicons name={p.icon} size={16} color={p.color} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.profileOptionName, { color: theme.text }]}>
                          {p.name}
                        </Text>
                        <Text style={[styles.profileOptionDesc, { color: theme.textMuted }]}>
                          {p.description}
                        </Text>
                      </View>
                      {isActive && <Ionicons name="checkmark" size={18} color={p.color} />}
                    </Pressable>
                  );
                })}
              </View>

              {/* Custom Profiles */}
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Text style={[styles.sectionLabel, { color: theme.textMuted, marginBottom: 0 }]}>
                    CUSTOM
                  </Text>
                  <Pressable
                    onPress={openCreateModal}
                    hitSlop={10}
                    style={({ pressed }) => [styles.addInlineBtn, { opacity: pressed ? 0.5 : 1 }]}
                  >
                    <Ionicons name="add" size={16} color={theme.accent} />
                    <Text style={[styles.addInlineText, { color: theme.accent }]}>New</Text>
                  </Pressable>
                </View>

                {customProfiles.length === 0 ? (
                  <Text style={[styles.emptyCustomText, { color: theme.textMuted }]}>
                    Tap + New to create a custom schedule profile
                  </Text>
                ) : (
                  customProfiles.map((p) => {
                    const isActive = profile === p.id;
                    return (
                      <Pressable
                        key={p.id}
                        onPress={() => {
                          haptic('light');
                          onProfileChange?.(p);
                          setShowManageModal(false);
                        }}
                        onLongPress={() => openEditModal(p)}
                        style={({ pressed }) => [
                          styles.profileOption,
                          {
                            backgroundColor: isActive ? theme.card : 'transparent',
                            borderColor: isActive ? theme.cardBorder : 'transparent',
                            opacity: pressed ? 0.65 : 1,
                          },
                        ]}
                      >
                        <View style={[styles.iconBadge, { backgroundColor: `${p.color}1F` }]}>
                          <Ionicons name={p.icon} size={16} color={p.color} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.profileOptionName, { color: theme.text }]}>
                            {p.name}
                          </Text>
                          <Text style={[styles.profileOptionDesc, { color: theme.textMuted }]}>
                            {p.description}
                          </Text>
                        </View>
                        {isActive && <Ionicons name="checkmark" size={18} color={p.color} />}
                        <Pressable
                          onPress={(e) => {
                            e?.stopPropagation?.();
                            openEditModal(p);
                          }}
                          hitSlop={10}
                          style={({ pressed }) => ({ opacity: pressed ? 0.45 : 0.7, marginLeft: 4 })}
                        >
                          <Ionicons name="create-outline" size={17} color={theme.textMuted} />
                        </Pressable>
                      </Pressable>
                    );
                  })
                )}
              </View>
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
      )}

      {/* Create / Edit Custom Profile Modal */}
      {showCustomModal && (
      <Modal
        visible
        transparent
        animationType="slide"
        onRequestClose={closeCustomModal}
      >
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <Pressable style={styles.modalBackdrop} onPress={closeCustomModal}>
            <Pressable
              onPress={() => {}}
              style={[
                styles.modalSheet,
                { backgroundColor: glassSheetBg, borderColor: glassBorder },
              ]}
            >
              <LinearGradient
                pointerEvents="none"
                colors={
                  isLight
                    ? ['rgba(255,255,255,0.82)', 'rgba(244,248,255,0.2)', 'transparent']
                    : ['rgba(224,236,255,0.14)', 'rgba(156,184,240,0.03)', 'transparent']
                }
                start={{ x: 0.5, y: 0 }}
                end={{ x: 0.5, y: 0.45 }}
                style={StyleSheet.absoluteFill}
              />
              <LinearGradient
                pointerEvents="none"
                colors={['transparent', specularPeak, 'transparent']}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={styles.sheetSpecularTop}
              />
              <View
                style={[
                  styles.dragHandle,
                  { backgroundColor: isLight ? 'rgba(15,23,42,0.18)' : 'rgba(255,255,255,0.28)' },
                ]}
              />

              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: theme.text }]}>
                  {editingProfile ? 'Edit Profile' : 'New Profile'}
                </Text>
                <Pressable
                  onPress={closeCustomModal}
                  hitSlop={10}
                  style={({ pressed }) => ({ opacity: pressed ? 0.45 : 0.7 })}
                >
                  <Ionicons name="close" size={20} color={theme.textSecondary} />
                </Pressable>
              </View>

              <ScrollView
                contentContainerStyle={[styles.modalContent, { paddingBottom: sheetBottomPad }]}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
              >
                <TextInput
                  value={customName}
                  onChangeText={setCustomName}
                  placeholder="Profile name (e.g. Exam Week)"
                  placeholderTextColor={theme.textMuted}
                  returnKeyType="done"
                  style={[
                    styles.input,
                    {
                      backgroundColor: theme.card,
                      color: theme.text,
                      borderColor: theme.cardBorder,
                    },
                  ]}
                  autoFocus
                />

                <View>
                  <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>ICON</Text>
                  <View style={styles.iconGrid}>
                    {PROFILE_ICONS.map((icon) => {
                      const selected = customIcon === icon;
                      return (
                        <Pressable
                          key={icon}
                          onPress={() => {
                            haptic('light');
                            setCustomIcon(icon);
                          }}
                          style={({ pressed }) => [
                            styles.iconOption,
                            {
                              backgroundColor: selected ? `${customColor}1F` : theme.card,
                              borderColor: selected ? customColor : theme.cardBorder,
                              opacity: pressed ? 0.6 : 1,
                            },
                          ]}
                        >
                          <Ionicons
                            name={icon}
                            size={19}
                            color={selected ? customColor : theme.textSecondary}
                          />
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                <View>
                  <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>COLOR</Text>
                  <View style={styles.colorGrid}>
                    {PROFILE_COLORS.map((color) => {
                      const selected = customColor === color;
                      return (
                        <Pressable
                          key={color}
                          onPress={() => {
                            haptic('light');
                            setCustomColor(color);
                          }}
                          style={[
                            styles.colorOption,
                            {
                              backgroundColor: color,
                              opacity: selected ? 1 : 0.45,
                              transform: [{ scale: selected ? 1.15 : 1 }],
                            },
                          ]}
                        />
                      );
                    })}
                  </View>
                </View>

                <View>
                  <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>ACTIVE DAYS</Text>
                  <View style={styles.daysGrid}>
                    {WEEKDAYS.map((day, idx) => {
                      const active = customDays.includes(idx);
                      return (
                        <Pressable
                          key={day}
                          onPress={() => toggleCustomDay(idx)}
                          style={({ pressed }) => [
                            styles.dayOption,
                            {
                              backgroundColor: active ? customColor : 'transparent',
                              borderColor: active ? customColor : theme.cardBorder,
                              opacity: pressed ? 0.6 : 1,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.dayOptionText,
                              { color: active ? '#FFFFFF' : theme.textSecondary },
                            ]}
                          >
                            {day}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                <View style={styles.formActions}>
                  <Pressable
                    onPress={handleSaveForm}
                    disabled={!customName.trim()}
                    style={({ pressed }) => [
                      styles.saveBtn,
                      {
                        shadowColor: theme.accent,
                        opacity: !customName.trim() ? 0.45 : pressed ? 0.88 : 1,
                      },
                    ]}
                  >
                    <LinearGradient
                      colors={[theme.accent, theme.accentGradEnd || theme.secondary || theme.accent]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.saveBtnGrad}
                    >
                      <LinearGradient
                        pointerEvents="none"
                        colors={['transparent', 'rgba(255,255,255,0.48)', 'transparent']}
                        start={{ x: 0, y: 0.5 }}
                        end={{ x: 1, y: 0.5 }}
                        style={styles.btnSpecularTop}
                      />
                      <Text style={styles.saveBtnText}>
                        {editingProfile ? 'Save Changes' : 'Create Profile'}
                      </Text>
                    </LinearGradient>
                  </Pressable>

                  {editingProfile && (
                    <Pressable
                      onPress={() => handleConfirmDelete(editingProfile)}
                      style={({ pressed }) => [styles.deleteBtn, { opacity: pressed ? 0.5 : 1 }]}
                    >
                      <Text style={[styles.deleteBtnText, { color: theme.danger }]}>
                        Delete Profile
                      </Text>
                    </Pressable>
                  )}
                </View>
              </ScrollView>
            </Pressable>
          </Pressable>
        </KeyboardAvoidingView>
      </Modal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  quickSwitcher: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  cardSpecularTop: {
    position: 'absolute',
    top: 0,
    left: 18,
    right: 18,
    height: 1.2,
  },
  switchPill: {
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: 999,
    borderWidth: 1,
  },
  iconBadge: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickSwitcherName: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13.5,
  },
  quickSwitcherDesc: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    flex: 1,
    textAlign: 'right',
    opacity: 0.7,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(4,6,12,0.58)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderRightWidth: StyleSheet.hairlineWidth,
    maxHeight: '86%',
    paddingTop: 12,
    overflow: 'hidden',
    position: 'relative',
  },
  sheetSpecularTop: {
    position: 'absolute',
    top: 0,
    left: 32,
    right: 32,
    height: 1.2,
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
  },
  modalTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 17,
  },
  modalContent: {
    paddingHorizontal: 20,
    paddingTop: 4,
    gap: 18,
  },
  section: {
    gap: 4,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  sectionLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
    letterSpacing: 0.8,
    marginBottom: 6,
    opacity: 0.7,
  },
  addInlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  addInlineText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
  },
  emptyCustomText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    opacity: 0.7,
    paddingVertical: 6,
  },
  profileOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'transparent',
  },
  profileOptionName: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
  },
  profileOptionDesc: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    marginTop: 1,
    opacity: 0.75,
  },
  input: {
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 14,
  },
  iconGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  iconOption: {
    width: 42,
    height: 42,
    borderRadius: 11,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    alignItems: 'center',
  },
  colorOption: {
    width: 26,
    height: 26,
    borderRadius: 13,
  },
  daysGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 5,
  },
  dayOption: {
    flex: 1,
    height: 36,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayOptionText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
  },
  formActions: {
    gap: 8,
    marginTop: 4,
  },
  saveBtn: {
    borderRadius: 999,
    overflow: 'hidden',
    shadowOpacity: 0.34,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  saveBtnGrad: {
    paddingVertical: 13,
    alignItems: 'center',
    position: 'relative',
  },
  btnSpecularTop: {
    position: 'absolute',
    top: 0,
    left: 24,
    right: 24,
    height: 1.2,
  },
  saveBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
    color: '#FFFFFF',
  },
  deleteBtn: {
    paddingVertical: 11,
    alignItems: 'center',
  },
  deleteBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
  },
});