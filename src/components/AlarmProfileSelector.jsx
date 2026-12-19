import React, { useState, useEffect } from 'react';
import { View, Text, Pressable, StyleSheet, Modal, ScrollView, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAlarmStore } from '../context/AlarmContext';
import { loadSettings, saveSettings } from '../services/storage';

const DEFAULT_PROFILES = [
  {
    id: 'work',
    name: 'Work Week',
    icon: 'briefcase-outline',
    color: '#3B82F6',
    days: [1, 2, 3, 4, 5],
    description: 'Mon-Fri alarms',
  },
  {
    id: 'weekend',
    name: 'Weekend',
    icon: 'wine-outline',
    color: '#10B981',
    days: [0, 6],
    description: 'Sat-Sun alarms',
  },
  {
    id: 'travel',
    name: 'Travel',
    icon: 'plane-outline',
    color: '#F59E0B',
    days: [],
    description: 'Custom schedule',
  },
  {
    id: 'personal',
    name: 'Personal',
    icon: 'person-outline',
    color: '#8B5CF6',
    days: [],
    description: 'Flexible alarms',
  },
];

export default function AlarmProfileSelector({ 
  profile, 
  onProfileChange, 
  onManageProfiles,
  theme 
}) {
  const [profiles, setProfiles] = useState([]);
  const [showManageModal, setShowManageModal] = useState(false);
  const [editingProfile, setEditingProfile] = useState(null);
  const [customName, setCustomName] = useState('');
  const [customIcon, setCustomIcon] = useState('alarm-outline');
  const [customColor, setCustomColor] = useState('#FF3B5C');
  const [customDays, setCustomDays] = useState([]);
  const [showCustomModal, setShowCustomModal] = useState(false);
  const { haptic } = useAlarmStore();

  useEffect(() => {
    loadProfiles();
  }, []);

  const loadProfiles = async () => {
    try {
      const stored = await loadSettings();
      if (stored.alarmProfiles && stored.alarmProfiles.length > 0) {
        setProfiles(stored.alarmProfiles);
      } else {
        setProfiles(DEFAULT_PROFILES);
      }
    } catch {
      setProfiles(DEFAULT_PROFILES);
    }
  };

  const saveProfiles = async (newProfiles) => {
    const stored = await loadSettings();
    await saveSettings({
      ...stored,
      alarmProfiles: newProfiles,
    });
    setProfiles(newProfiles);
  };

  const createProfile = async () => {
    if (!customName.trim()) return;
    haptic('medium');
    const newProfile = {
      id: `custom_${Date.now()}`,
      name: customName.trim(),
      icon: customIcon,
      color: customColor,
      days: customDays,
      description: `Custom: ${customDays.length > 0 ? customDays.map(d => ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][d]).join(', ') : 'No days set'}`,
    };
    await saveProfiles([...profiles, newProfile]);
    onProfileChange?.(newProfile.id);
    setShowCustomModal(false);
    setCustomName('');
    setCustomIcon('alarm-outline');
    setCustomColor('#FF3B5C');
    setCustomDays([]);
  };

  const updateProfile = async (id, updates) => {
    haptic('medium');
    const newProfiles = profiles.map((p) => p.id === id ? { ...p, ...updates } : p);
    await saveProfiles(newProfiles);
    setEditingProfile(null);
  };

  const deleteProfile = async (id) => {
    if (profiles.length <= 1) {
      alert('Cannot delete the last profile');
      return;
    }
    haptic('warning');
    const newProfiles = profiles.filter((p) => p.id !== id);
    await saveProfiles(newProfiles);
    // If we deleted the active profile, switch to first one
    if (profile === id) {
      onProfileChange?.(newProfiles[0].id);
    }
  };

  const toggleDay = (profileId, day) => {
    const profile = profiles.find((p) => p.id === profileId);
    if (!profile) return;
    const newDays = profile.days.includes(day)
      ? profile.days.filter((d) => d !== day)
      : [...profile.days, day].sort((a, b) => a - b);
    updateProfile(profileId, { days: newDays });
  };

  const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  if (showManageModal) {
    return (
      <Modal
        visible={showManageModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowManageModal(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => { setShowManageModal(false); setEditingProfile(null); }}
        >
          <Pressable
            onPress={() => {}}
            style={[
              styles.modalSheet,
              { backgroundColor: theme.bgSecondary, borderColor: theme.cardBorder },
            ]}
          >
            <View style={[styles.dragHandle, { backgroundColor: theme.cardBorder }]} />

            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>Profiles</Text>
              <Pressable
                onPress={() => { setShowManageModal(false); setEditingProfile(null); }}
                hitSlop={10}
                style={({ pressed }) => ({ opacity: pressed ? 0.45 : 0.7 })}
              >
                <Ionicons name="close" size={20} color={theme.textSecondary} />
              </Pressable>
            </View>

            <ScrollView contentContainerStyle={styles.modalContent} showsVerticalScrollIndicator={false}>
              {/* Current Profile Indicator */}
              <View style={[styles.currentProfileBanner, { borderBottomColor: theme.cardBorder }]}>
                <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>ACTIVE</Text>
                {profiles.map((p) => {
                  const isActive = profile === p.id;
                  return (
                    <Pressable
                      key={p.id}
                      onPress={() => { onProfileChange?.(p.id); setShowManageModal(false); }}
                      style={({ pressed }) => [
                        styles.profileOption,
                        {
                          backgroundColor: isActive ? theme.card : 'transparent',
                          borderColor: isActive ? theme.cardBorder : 'transparent',
                          opacity: pressed ? 0.6 : 1,
                        },
                      ]}
                    >
                      <Ionicons name={p.icon} size={19} color={isActive ? p.color : theme.textSecondary} />
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.profileOptionName, { color: theme.text }]}>{p.name}</Text>
                        <Text style={[styles.profileOptionDesc, { color: theme.textMuted }]}>{p.description}</Text>
                      </View>
                      {isActive && (
                        <Ionicons name="checkmark" size={18} color={p.color} />
                      )}
                    </Pressable>
                  );
                })}
              </View>

              {/* Custom Profiles */}
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Text style={[styles.sectionLabel, { color: theme.textMuted, marginBottom: 0 }]}>CUSTOM</Text>
                  <Pressable
                    onPress={() => { setEditingProfile(null); setShowCustomModal(true); }}
                    hitSlop={10}
                    style={({ pressed }) => [styles.addInlineBtn, { opacity: pressed ? 0.5 : 1 }]}
                  >
                    <Ionicons name="add" size={18} color={theme.accent} />
                    <Text style={[styles.addInlineText, { color: theme.accent }]}>New</Text>
                  </Pressable>
                </View>

                {profiles.filter(p => p.id.startsWith('custom_')).map((p) => (
                  <Pressable
                    key={p.id}
                    onLongPress={() => setEditingProfile(p)}
                    style={({ pressed }) => [
                      styles.profileOption,
                      { opacity: pressed ? 0.6 : 1 },
                    ]}
                  >
                    <Ionicons name={p.icon} size={19} color={p.color} />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.profileOptionName, { color: theme.text }]}>{p.name}</Text>
                      <Text style={[styles.profileOptionDesc, { color: theme.textMuted }]}>{p.description}</Text>
                    </View>
                    <Pressable
                      onPress={() => setEditingProfile(p)}
                      hitSlop={10}
                      style={({ pressed }) => ({ opacity: pressed ? 0.45 : 0.7 })}
                    >
                      <Ionicons name="create-outline" size={18} color={theme.textMuted} />
                    </Pressable>
                  </Pressable>
                ))}
              </View>

              {/* Default Profiles (read-only) */}
              <View style={styles.section}>
                <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>DEFAULT</Text>
                {DEFAULT_PROFILES.map((p) => {
                  const isActive = profile === p.id;
                  return (
                    <Pressable
                      key={p.id}
                      onPress={() => { onProfileChange?.(p.id); setShowManageModal(false); }}
                      style={({ pressed }) => [
                        styles.profileOption,
                        {
                          backgroundColor: isActive ? theme.card : 'transparent',
                          borderColor: isActive ? theme.cardBorder : 'transparent',
                          opacity: pressed ? 0.6 : 1,
                        },
                      ]}
                    >
                      <Ionicons name={p.icon} size={19} color={isActive ? p.color : theme.textSecondary} />
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.profileOptionName, { color: theme.text }]}>{p.name}</Text>
                        <Text style={[styles.profileOptionDesc, { color: theme.textMuted }]}>{p.description}</Text>
                      </View>
                      {isActive && (
                        <Ionicons name="checkmark" size={18} color={p.color} />
                      )}
                    </Pressable>
                  );
                })}
              </View>
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    );
  }

  const currentProfile = profiles.find((p) => p.id === profile) || profiles[0];

  return (
    <View>
      {/* Minimal Quick Profile Switcher */}
      <Pressable
        onPress={() => { haptic('light'); setShowManageModal(true); }}
        style={({ pressed }) => [
          styles.quickSwitcher,
          {
            backgroundColor: theme.card,
            borderColor: theme.cardBorder,
            opacity: pressed ? 0.7 : 1,
          },
        ]}
      >
        <Ionicons
          name={currentProfile?.icon || 'alarm-outline'}
          size={17}
          color={currentProfile?.color || theme.accent}
        />
        <Text style={[styles.quickSwitcherName, { color: theme.text }]} numberOfLines={1}>
          {currentProfile?.name || 'Work Week'}
        </Text>
        <Text style={[styles.quickSwitcherDesc, { color: theme.textMuted }]} numberOfLines={1}>
          {currentProfile?.description || 'Switch'}
        </Text>
        <Ionicons name="chevron-forward" size={15} color={theme.textMuted} style={{ opacity: 0.6 }} />
      </Pressable>

      {/* Create/Edit Custom Profile Modal */}
      <Modal
        visible={showCustomModal || !!editingProfile}
        transparent
        animationType="fade"
        onRequestClose={() => { setShowCustomModal(false); setEditingProfile(null); }}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => { setShowCustomModal(false); setEditingProfile(null); }}
        >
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
                onPress={() => { setShowCustomModal(false); setEditingProfile(null); }}
                hitSlop={10}
                style={({ pressed }) => ({ opacity: pressed ? 0.45 : 0.7 })}
              >
                <Ionicons name="close" size={20} color={theme.textSecondary} />
              </Pressable>
            </View>

            <ScrollView contentContainerStyle={styles.modalContent} showsVerticalScrollIndicator={false}>
              <TextInput
                value={customName}
                onChangeText={setCustomName}
                placeholder="Profile name"
                placeholderTextColor={theme.textMuted}
                style={[
                  styles.input,
                  { backgroundColor: theme.card, color: theme.text, borderColor: theme.cardBorder },
                ]}
                autoFocus
              />

              <View>
                <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>ICON</Text>
                <View style={styles.iconGrid}>
                  {['alarm-outline', 'briefcase-outline', 'wine-outline', 'plane-outline', 'person-outline', 'home-outline', 'school-outline', 'fitness-outline', 'music-outline', 'book-outline', 'game-controller-outline', 'restaurant-outline'].map((icon) => {
                    const selected = customIcon === icon;
                    return (
                      <Pressable
                        key={icon}
                        onPress={() => setCustomIcon(icon)}
                        style={({ pressed }) => [
                          styles.iconOption,
                          {
                            backgroundColor: selected ? theme.card : 'transparent',
                            borderColor: selected ? theme.accent : theme.cardBorder,
                            opacity: pressed ? 0.6 : 1,
                          },
                        ]}
                      >
                        <Ionicons
                          name={icon}
                          size={19}
                          color={selected ? theme.accent : theme.textSecondary}
                        />
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View>
                <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>COLOR</Text>
                <View style={styles.colorGrid}>
                  {['#FF3B5C', '#3B82F6', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899', '#06B6D4', '#EF4444', '#6366F1', '#14B8A6'].map((color) => {
                    const selected = customColor === color;
                    return (
                      <Pressable
                        key={color}
                        onPress={() => setCustomColor(color)}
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
                        key={idx}
                        onPress={() => toggleDay(editingProfile?.id || 'new', idx)}
                        style={({ pressed }) => [
                          styles.dayOption,
                          {
                            backgroundColor: active ? customColor : 'transparent',
                            borderColor: active ? customColor : theme.cardBorder,
                            opacity: pressed ? 0.6 : 1,
                          },
                        ]}
                      >
                        <Text style={[styles.dayOptionText, { color: active ? '#FFFFFF' : theme.textSecondary }]}>
                          {day}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={styles.formActions}>
                <Pressable
                  onPress={editingProfile ? () => updateProfile(editingProfile.id, { name: customName, icon: customIcon, color: customColor, days: customDays, description: `Custom: ${customDays.map(d => WEEKDAYS[d]).join(', ')}` }) : createProfile}
                  style={({ pressed }) => [
                    styles.saveBtn,
                    { backgroundColor: theme.accent, opacity: pressed ? 0.8 : 1 },
                  ]}
                >
                  <Text style={styles.saveBtnText}>
                    {editingProfile ? 'Save Changes' : 'Create Profile'}
                  </Text>
                </Pressable>

                {editingProfile && (
                  <Pressable
                    onPress={() => { 
                      if (confirm('Delete this profile?')) {
                        deleteProfile(editingProfile.id);
                      }
                    }}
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
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  quickSwitcherName: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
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
    maxHeight: '88%',
    paddingTop: 12,
  },
  dragHandle: {
    width: 36,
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
  },
  modalTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 17,
  },
  modalContent: {
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 34,
    gap: 20,
  },
  sectionLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
    letterSpacing: 0.8,
    marginBottom: 10,
    opacity: 0.75,
  },
  currentProfileBanner: {
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  profileOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'transparent',
    marginBottom: 4,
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
  section: {
    marginTop: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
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
    width: 40,
    height: 40,
    borderRadius: 10,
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
    gap: 4,
  },
  dayOption: {
    flex: 1,
    height: 34,
    borderRadius: 9,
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