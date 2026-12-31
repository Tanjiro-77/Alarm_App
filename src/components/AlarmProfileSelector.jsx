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
import {
  GlassGrabber,
  GlassIconButton,
  GlassPress,
  GlassScrollTabStrip,
  GlassSeparator,
  IosIconTile,
  LiquidGlass,
  isLightSurface,
  withAlpha,
} from './LiquidGlass';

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
  '#0A84FF',
  '#30D158',
  '#FF9F0A',
  '#32ADE6',
  '#FF375F',
  '#BF5AF2',
  '#5E5CE6',
  '#64D2FF',
  '#FF453A',
  '#8E8E93',
];

const LEGACY_BLUE_HEXES = new Set(['#5B8DEF', '#6394FF', '#9A82FF']);

const DEFAULT_PROFILES = [
  {
    id: 'all',
    name: 'All Alarms',
    icon: 'alarm-outline',
    color: '#0A84FF',
    days: [],
    description: 'Every alarm',
  },
  {
    id: 'work',
    name: 'Work Week',
    icon: 'briefcase-outline',
    color: '#32ADE6',
    days: [1, 2, 3, 4, 5],
    description: 'Mon–Fri alarms',
  },
  {
    id: 'weekend',
    name: 'Weekend',
    icon: 'wine-outline',
    color: '#30D158',
    days: [0, 6],
    description: 'Sat–Sun alarms',
  },
  {
    id: 'travel',
    name: 'Travel',
    icon: 'plane-outline',
    color: '#FF9F0A',
    days: [],
    description: 'Custom schedule',
  },
  {
    id: 'personal',
    name: 'Personal',
    icon: 'person-outline',
    color: '#BF5AF2',
    days: [],
    description: 'Flexible alarms',
  },
];

const formatDaysDescription = (days) =>
  days.length > 0 ? days.map((d) => WEEKDAYS[d]).join(', ') : 'Flexible schedule';

const resolveProfileColor = (item, themeAccent) => {
  if (!item?.color) return themeAccent;
  if (item.id === 'all') return themeAccent;
  if (LEGACY_BLUE_HEXES.has(String(item.color).toUpperCase())) return themeAccent;
  return item.color;
};

export default function AlarmProfileSelector({ profile, onProfileChange, theme }) {
  const insets = useSafeAreaInsets();
  const { haptic, updateSettings } = useAlarmStore();

  const accent = theme?.accent || '#0A84FF';
  const accentEnd = theme?.accentGradEnd || '#64D2FF';
  const isLight =
    typeof theme?.isDark === 'boolean' ? !theme.isDark : isLightSurface(theme?.card || theme?.bg);
  const sheetBg = isLight ? 'rgba(242, 242, 247, 0.96)' : 'rgba(24, 24, 26, 0.96)';
  const groupBg = isLight ? '#FFFFFF' : 'rgba(44, 44, 46, 0.72)';
  const sunkenBg = isLight ? 'rgba(118,118,128,0.10)' : 'rgba(255,255,255,0.08)';
  const borderBase = isLight ? 'rgba(60,60,67,0.10)' : 'rgba(255,255,255,0.12)';
  const textColor = theme?.text || (isLight ? '#000000' : '#FFFFFF');
  const textSecondary =
    theme?.textSecondary || (isLight ? '#2C2C30' : 'rgba(235,235,245,0.82)');
  const textMuted =
    theme?.textMuted || (isLight ? '#63636A' : 'rgba(235,235,245,0.52)');
  const onAccent = theme?.textOnAccent || '#FFFFFF';

  const [profiles, setProfiles] = useState(DEFAULT_PROFILES);
  const [showManageModal, setShowManageModal] = useState(false);
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [editingProfile, setEditingProfile] = useState(null);

  const [customName, setCustomName] = useState('');
  const [customIcon, setCustomIcon] = useState('alarm-outline');
  const [customColor, setCustomColor] = useState(accent);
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
    await updateSettings({ alarmProfiles: newProfiles });
    setProfiles(newProfiles);
  };

  const openCreateModal = () => {
    haptic('light');
    setEditingProfile(null);
    setCustomName('');
    setCustomIcon('alarm-outline');
    setCustomColor(accent);
    setCustomDays([]);
    setShowManageModal(false);
    setShowCustomModal(true);
  };

  const openEditModal = (target) => {
    haptic('light');
    setEditingProfile(target);
    setCustomName(target.name || '');
    setCustomIcon(target.icon || 'alarm-outline');
    setCustomColor(resolveProfileColor(target, accent));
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
      <View style={styles.pillBarRow}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.pillsScroll}
          style={{ flex: 1 }}
        >
          <GlassScrollTabStrip
            theme={theme}
            accentColor={resolveProfileColor(currentProfile, accent)}
            value={currentProfile?.id || profile}
            onChange={(id) => {
              const found = profiles.find((p) => p.id === id);
              if (found) {
                haptic('light');
                onProfileChange?.(found);
              }
            }}
            options={profiles.map((p) => ({
              key: p.id,
              label: p.name,
              icon: p.icon || 'alarm-outline',
            }))}
          />
        </ScrollView>

        <GlassIconButton
          icon="options-outline"
          size={17}
          diameter={36}
          theme={theme}
          color={textSecondary}
          onPress={() => {
            haptic('light');
            setShowManageModal(true);
          }}
          accessibilityLabel={`Active profile: ${currentProfile?.name || 'All Alarms'}`}
        />
      </View>

      {/* Manage Profiles Modal Sheet */}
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
                {
                  backgroundColor: sheetBg,
                  borderColor: borderBase,
                  borderTopColor: isLight ? '#FFFFFF' : 'rgba(255,255,255,0.24)',
                },
              ]}
            >
              <GlassGrabber theme={theme} />

              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: textColor }]}>
                  Alarm Profiles
                </Text>
                <GlassIconButton
                  icon="close"
                  size={18}
                  diameter={34}
                  theme={theme}
                  color={textSecondary}
                  onPress={() => setShowManageModal(false)}
                  accessibilityLabel="Close profiles"
                />
              </View>

              <ScrollView
                contentContainerStyle={[styles.modalContent, { paddingBottom: sheetBottomPad }]}
                showsVerticalScrollIndicator={false}
              >
                <Text style={[styles.groupLabel, { color: textMuted }]}>Default Profiles</Text>
                <LiquidGlass
                  tint={groupBg}
                  intensity="subtle"
                  radius={22}
                  borderColor={borderBase}
                  style={{ marginBottom: 18 }}
                >
                  {defaultProfiles.map((p, idx) => {
                    const isActive = profile === p.id;
                    const itemColor = resolveProfileColor(p, accent);
                    return (
                      <View key={p.id}>
                        <Pressable
                          onPress={() => {
                            haptic('light');
                            onProfileChange?.(p);
                            setShowManageModal(false);
                          }}
                          style={({ pressed }) => [styles.listRow, { opacity: pressed ? 0.65 : 1 }]}
                        >
                          <IosIconTile icon={p.icon} bg={itemColor} size={32} iconSize={16} />
                          <View style={{ flex: 1 }}>
                            <Text style={[styles.rowTitle, { color: textColor }]}>{p.name}</Text>
                            <Text style={[styles.rowSub, { color: textMuted }]}>{p.description}</Text>
                          </View>
                          {isActive && <Ionicons name="checkmark-circle" size={20} color={itemColor} />}
                        </Pressable>
                        {idx < defaultProfiles.length - 1 && (
                          <GlassSeparator insetLeft={58} theme={theme} />
                        )}
                      </View>
                    );
                  })}
                </LiquidGlass>

                <View style={styles.groupHeaderRow}>
                  <Text style={[styles.groupLabel, { color: textMuted, marginBottom: 0 }]}>
                    Custom Profiles
                  </Text>
                  <GlassPress
                    onPress={openCreateModal}
                    activeScale={0.92}
                    style={[styles.newPill, { backgroundColor: withAlpha(accent, isLight ? 0.12 : 0.2) }]}
                  >
                    <Ionicons name="add" size={14} color={accent} />
                    <Text style={[styles.newPillText, { color: accent }]}>New</Text>
                  </GlassPress>
                </View>

                <LiquidGlass tint={groupBg} intensity="subtle" radius={22} borderColor={borderBase}>
                  {customProfiles.length === 0 ? (
                    <Text style={[styles.emptyText, { color: textMuted }]}>
                      Tap + New to create a custom schedule profile
                    </Text>
                  ) : (
                    customProfiles.map((p, idx) => {
                      const isActive = profile === p.id;
                      const itemColor = resolveProfileColor(p, accent);
                      return (
                        <View key={p.id}>
                          <Pressable
                            onPress={() => {
                              haptic('light');
                              onProfileChange?.(p);
                              setShowManageModal(false);
                            }}
                            onLongPress={() => openEditModal(p)}
                            style={({ pressed }) => [styles.listRow, { opacity: pressed ? 0.65 : 1 }]}
                          >
                            <IosIconTile icon={p.icon} bg={itemColor} size={32} iconSize={16} />
                            <View style={{ flex: 1 }}>
                              <Text style={[styles.rowTitle, { color: textColor }]}>{p.name}</Text>
                              <Text style={[styles.rowSub, { color: textMuted }]}>{p.description}</Text>
                            </View>
                            {isActive && (
                              <Ionicons name="checkmark-circle" size={19} color={itemColor} style={{ marginRight: 6 }} />
                            )}
                            <GlassIconButton
                              icon="create-outline"
                              size={15}
                              diameter={30}
                              theme={theme}
                              color={textSecondary}
                              onPress={(e) => {
                                e?.stopPropagation?.();
                                openEditModal(p);
                              }}
                              accessibilityLabel={`Edit ${p.name}`}
                            />
                          </Pressable>
                          {idx < customProfiles.length - 1 && (
                            <GlassSeparator insetLeft={58} theme={theme} />
                          )}
                        </View>
                      );
                    })
                  )}
                </LiquidGlass>
              </ScrollView>
            </Pressable>
          </Pressable>
        </Modal>
      )}

      {/* Create / Edit Profile Modal */}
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
                  {
                    backgroundColor: sheetBg,
                    borderColor: borderBase,
                    borderTopColor: isLight ? '#FFFFFF' : 'rgba(255,255,255,0.24)',
                  },
                ]}
              >
                <GlassGrabber theme={theme} />

                <View style={styles.modalHeader}>
                  <Text style={[styles.modalTitle, { color: textColor }]}>
                    {editingProfile ? 'Edit Profile' : 'New Profile'}
                  </Text>
                  <GlassIconButton
                    icon="close"
                    size={18}
                    diameter={34}
                    theme={theme}
                    color={textSecondary}
                    onPress={closeCustomModal}
                    accessibilityLabel="Close editor"
                  />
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
                    placeholderTextColor={textMuted}
                    returnKeyType="done"
                    style={[
                      styles.input,
                      {
                        backgroundColor: sunkenBg,
                        color: textColor,
                        borderColor: borderBase,
                      },
                    ]}
                    autoFocus
                  />

                  <Text style={[styles.groupLabel, { color: textMuted, marginTop: 16 }]}>Icon</Text>
                  <View style={styles.iconGrid}>
                    {PROFILE_ICONS.map((icon) => {
                      const selected = customIcon === icon;
                      return (
                        <GlassPress
                          key={icon}
                          activeScale={0.88}
                          onPress={() => {
                            haptic('light');
                            setCustomIcon(icon);
                          }}
                          style={[
                            styles.iconOption,
                            {
                              backgroundColor: selected
                                ? withAlpha(customColor, isLight ? 0.16 : 0.24)
                                : sunkenBg,
                              borderColor: selected ? customColor : 'transparent',
                            },
                          ]}
                        >
                          <Ionicons
                            name={icon}
                            size={19}
                            color={selected ? customColor : textSecondary}
                          />
                        </GlassPress>
                      );
                    })}
                  </View>

                  <Text style={[styles.groupLabel, { color: textMuted, marginTop: 16 }]}>Color</Text>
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
                              borderColor: selected ? textColor : 'transparent',
                              opacity: selected ? 1 : 0.65,
                              transform: [{ scale: selected ? 1.12 : 1 }],
                            },
                          ]}
                        />
                      );
                    })}
                  </View>

                  <Text style={[styles.groupLabel, { color: textMuted, marginTop: 16 }]}>Active Days</Text>
                  <View style={styles.daysGrid}>
                    {WEEKDAYS.map((day, idx) => {
                      const active = customDays.includes(idx);
                      return (
                        <GlassPress
                          key={day}
                          activeScale={0.88}
                          onPress={() => toggleCustomDay(idx)}
                          style={[
                            styles.dayBubble,
                            { backgroundColor: active ? customColor : sunkenBg },
                          ]}
                        >
                          <Text
                            style={[
                              styles.dayText,
                              { color: active ? '#FFFFFF' : textSecondary },
                            ]}
                          >
                            {day.slice(0, 2)}
                          </Text>
                        </GlassPress>
                      );
                    })}
                  </View>

                  <View style={{ marginTop: 22, gap: 10 }}>
                    <GlassPress
                      onPress={handleSaveForm}
                      disabled={!customName.trim()}
                      activeScale={0.96}
                      style={[styles.saveBtn, { opacity: !customName.trim() ? 0.45 : 1 }]}
                    >
                      <LinearGradient
                        colors={[accent, accentEnd]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={styles.saveBtnGrad}
                      >
                        <Text style={[styles.saveBtnText, { color: onAccent }]}>
                          {editingProfile ? 'Save Changes' : 'Create Profile'}
                        </Text>
                      </LinearGradient>
                    </GlassPress>

                    {editingProfile && (
                      <GlassPress
                        onPress={() => handleConfirmDelete(editingProfile)}
                        activeScale={0.96}
                        style={[
                          styles.deleteBtn,
                          { backgroundColor: withAlpha(theme?.danger || '#FF453A', isLight ? 0.10 : 0.16) },
                        ]}
                      >
                        <Text style={[styles.deleteBtnText, { color: theme?.danger || '#FF453A' }]}>
                          Delete Profile
                        </Text>
                      </GlassPress>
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
  pillBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
  },
  pillsScroll: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingRight: 4,
  },
  profilePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    borderTopWidth: 1,
  },
  pillLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12.5,
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.48)',
  },
  modalSheet: {
    maxHeight: '84%',
    borderTopLeftRadius: 34,
    borderTopRightRadius: 34,
    borderWidth: StyleSheet.hairlineWidth,
    borderTopWidth: 1,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 14,
  },
  modalTitle: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 22,
    letterSpacing: -0.4,
  },
  modalContent: {
    paddingHorizontal: 20,
    paddingTop: 4,
  },
  groupHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  groupLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12.5,
    marginLeft: 4,
    marginBottom: 8,
  },
  newPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  newPillText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 12,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  rowTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
  },
  rowSub: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    marginTop: 1,
  },
  emptyText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    textAlign: 'center',
    paddingVertical: 18,
    paddingHorizontal: 16,
  },
  input: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 16,
    paddingVertical: 13,
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15.5,
  },
  iconGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  iconOption: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  colorOption: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
  },
  daysGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
  },
  dayBubble: {
    flex: 1,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 12,
  },
  saveBtn: {
    borderRadius: 999,
    overflow: 'hidden',
  },
  saveBtnGrad: {
    paddingVertical: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 15.5,
  },
  deleteBtn: {
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteBtnText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 14.5,
  },
});
