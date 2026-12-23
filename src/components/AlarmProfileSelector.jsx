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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAlarmStore } from '../context/AlarmContext';
import { showAlert } from './AppAlert';
import { loadSettings } from '../services/storage';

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
  '#7DA4E8',
  '#A6A0DE',
  '#D9B28A',
  '#DC928B',
  '#82B3A8',
  '#86B4DC',
  '#C89AB0',
  '#D08178',
  '#949EE0',
  '#8AAAB8',
];

const DEFAULT_PROFILES = [
  {
    id: 'all',
    name: 'All Alarms',
    icon: 'alarm-outline',
    color: '#7DA4E8',
    days: [],
    description: 'Every alarm',
  },
  {
    id: 'work',
    name: 'Work Week',
    icon: 'briefcase-outline',
    color: '#86B4DC',
    days: [1, 2, 3, 4, 5],
    description: 'Mon–Fri alarms',
  },
  {
    id: 'weekend',
    name: 'Weekend',
    icon: 'wine-outline',
    color: '#D9B28A',
    days: [0, 6],
    description: 'Sat–Sun alarms',
  },
  {
    id: 'travel',
    name: 'Travel',
    icon: 'plane-outline',
    color: '#A6A0DE',
    days: [],
    description: 'Custom schedule',
  },
  {
    id: 'personal',
    name: 'Personal',
    icon: 'person-outline',
    color: '#C89AB0',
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
  const [customColor, setCustomColor] = useState('#7DA4E8');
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
    setCustomColor('#7DA4E8');
    setCustomDays([]);
    setShowManageModal(false);
    setShowCustomModal(true);
  };

  const openEditModal = (target) => {
    haptic('light');
    setEditingProfile(target);
    setCustomName(target.name || '');
    setCustomIcon(target.icon || 'alarm-outline');
    setCustomColor(target.color || '#7DA4E8');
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
            backgroundColor: theme.card,
            borderColor: `${currentProfile?.color || theme.accent}38`,
            borderRadius: 15,
            paddingVertical: 9,
            paddingHorizontal: 12,
            opacity: pressed ? 0.78 : 1,
            transform: [{ scale: pressed ? 0.985 : 1 }],
          },
        ]}
      >
        <View
          style={[
            styles.iconBadge,
            {
              width: 28,
              height: 28,
              borderRadius: 9,
              backgroundColor: `${currentProfile?.color || theme.accent}24`,
              borderWidth: 1,
              borderColor: `${currentProfile?.color || theme.accent}44`,
            },
          ]}
        >
          <Ionicons
            name={currentProfile?.icon || 'alarm-outline'}
            size={16}
            color={currentProfile?.color || theme.accent}
          />
        </View>
        <Text style={[styles.quickSwitcherName, { color: theme.text }]} numberOfLines={1}>
          {currentProfile?.name || 'All Alarms'}
        </Text>
        <View
          style={{
            paddingHorizontal: 9,
            paddingVertical: 3.5,
            borderRadius: 999,
            backgroundColor: `${theme.text}0D`,
            borderWidth: 1,
            borderColor: `${theme.text}14`,
          }}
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
      <Modal
        visible={showManageModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowManageModal(false)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setShowManageModal(false)}>
          <Pressable
            onPress={() => {}}
            style={[
              styles.modalSheet,
              { backgroundColor: theme.bgSecondary, borderColor: theme.cardBorder },
            ]}
          >
            <View style={[styles.dragHandle, { backgroundColor: theme.cardBorder }]} />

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

      {/* Create / Edit Custom Profile Modal */}
      <Modal
        visible={showCustomModal}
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
                { backgroundColor: theme.bgSecondary, borderColor: theme.cardBorder },
              ]}
            >
              <View style={[styles.dragHandle, { backgroundColor: theme.cardBorder }]} />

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
                        backgroundColor: theme.accent,
                        opacity: !customName.trim() ? 0.45 : pressed ? 0.85 : 1,
                      },
                    ]}
                  >
                    <Text style={[styles.saveBtnText, { color: theme.textOnAccent || '#0F1420' }]}>
                      {editingProfile ? 'Save Changes' : 'Create Profile'}
                    </Text>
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
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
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
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: StyleSheet.hairlineWidth,
    maxHeight: '86%',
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
    paddingVertical: 13,
    alignItems: 'center',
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