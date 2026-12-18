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
      <Modal visible={showManageModal} transparent animationType="slide" onRequestClose={() => setShowManageModal(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => { setShowManageModal(false); setEditingProfile(null); }}>
          <Pressable onPress={() => {}} style={[
            styles.modalSheet,
            { backgroundColor: theme.bgSecondary, borderColor: theme.cardBorder },
          ]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>Alarm Profiles</Text>
              <Pressable onPress={() => { setShowManageModal(false); setEditingProfile(null); }}>
                <Ionicons name="close" size={22} color={theme.text} />
              </Pressable>
            </View>

            <ScrollView contentContainerStyle={styles.modalContent} showsVerticalScrollIndicator={false}>
              {/* Current Profile Indicator */}
              <View style={styles.currentProfileBanner}>
                <Text style={[styles.currentProfileLabel, { color: theme.textSecondary }]}>Active Profile</Text>
                {profiles.map((p) => (
                  <Pressable
                    key={p.id}
                    onPress={() => { onProfileChange?.(p.id); setShowManageModal(false); }}
                    style={[
                      styles.profileOption,
                      { 
                        backgroundColor: profile === p.id ? p.color + '20' : theme.card,
                        borderColor: profile === p.id ? p.color : theme.cardBorder,
                      },
                    ]}
                  >
                    <View style={[
                      styles.profileOptionIcon,
                      { backgroundColor: p.color + '20' },
                    ]}>
                      <Ionicons name={p.icon} size={20} color={p.color} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.profileOptionName, { color: theme.text }]}>{p.name}</Text>
                      <Text style={[styles.profileOptionDesc, { color: theme.textSecondary }]}>{p.description}</Text>
                    </View>
                    {profile === p.id && (
                      <Ionicons name="checkmark-circle" size={22} color={p.color} />
                    )}
                  </Pressable>
                ))}
              </View>

              {/* Custom Profiles */}
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Text style={[styles.sectionTitle, { color: theme.text }]}>Custom Profiles</Text>
                  <Pressable onPress={() => { setEditingProfile(null); setShowCustomModal(true); }}>
                    <Ionicons name="add" size={20} color={theme.accent} />
                  </Pressable>
                </View>
                
                {profiles.filter(p => p.id.startsWith('custom_')).map((p) => (
                  <Pressable
                    key={p.id}
                    onLongPress={() => setEditingProfile(p)}
                    style={styles.profileOption}
                  >
                    <View style={[
                      styles.profileOptionIcon,
                      { backgroundColor: p.color + '20' },
                    ]}>
                      <Ionicons name={p.icon} size={20} color={p.color} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.profileOptionName, { color: theme.text }]}>{p.name}</Text>
                      <Text style={[styles.profileOptionDesc, { color: theme.textSecondary }]}>{p.description}</Text>
                    </View>
                    <Pressable onPress={() => setEditingProfile(p)}>
                      <Ionicons name="create-outline" size={20} color={theme.textMuted} />
                    </Pressable>
                  </Pressable>
                ))}
              </View>

              {/* Default Profiles (read-only) */}
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>Default Profiles</Text>
                {DEFAULT_PROFILES.map((p) => (
                  <Pressable
                    key={p.id}
                    onPress={() => { onProfileChange?.(p.id); setShowManageModal(false); }}
                    style={[
                      styles.profileOption,
                      { backgroundColor: profile === p.id ? p.color + '20' : theme.card },
                    ]}
                  >
                    <View style={[
                      styles.profileOptionIcon,
                      { backgroundColor: p.color + '20' },
                    ]}>
                      <Ionicons name={p.icon} size={20} color={p.color} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.profileOptionName, { color: theme.text }]}>{p.name}</Text>
                      <Text style={[styles.profileOptionDesc, { color: theme.textSecondary }]}>{p.description}</Text>
                    </View>
                    {profile === p.id && (
                      <Ionicons name="checkmark-circle" size={22} color={p.color} />
                    )}
                  </Pressable>
                ))}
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
      {/* Quick Profile Switcher */}
      <Pressable
        onPress={() => { haptic('light'); setShowManageModal(true); }}
        style={[
          styles.quickSwitcher,
          { backgroundColor: theme.card, borderColor: theme.cardBorder },
        ]}
      >
        <View style={[
          styles.quickSwitcherIcon,
          { backgroundColor: currentProfile?.color + '20' },
        ]}>
          <Ionicons name={currentProfile?.icon || 'alarm-outline'} size={20} color={currentProfile?.color || theme.accent} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.quickSwitcherName, { color: theme.text }]}>
            {currentProfile?.name || 'Work Week'}
          </Text>
          <Text style={[styles.quickSwitcherDesc, { color: theme.textSecondary }]}>
            Tap to switch profiles
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={theme.textMuted} />
      </Pressable>

      {/* Create/Edit Custom Profile Modal */}
      <Modal visible={showCustomModal || !!editingProfile} transparent animationType="slide" onRequestClose={() => { setShowCustomModal(false); setEditingProfile(null); }}>
        <Pressable style={styles.modalBackdrop} onPress={() => { setShowCustomModal(false); setEditingProfile(null); }}>
          <Pressable onPress={() => {}} style={[
            styles.modalSheet,
            { backgroundColor: theme.bgSecondary, borderColor: theme.cardBorder },
          ]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>
                {editingProfile ? 'Edit Profile' : 'Create Profile'}
              </Text>
              <Pressable onPress={() => { setShowCustomModal(false); setEditingProfile(null); }}>
                <Ionicons name="close" size={22} color={theme.text} />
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

              <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>Icon</Text>
              <View style={styles.iconGrid}>
                {['alarm-outline', 'briefcase-outline', 'wine-outline', 'plane-outline', 'person-outline', 'home-outline', 'school-outline', 'fitness-outline', 'music-outline', 'book-outline', 'game-controller-outline', 'restaurant-outline'].map((icon) => (
                  <Pressable
                    key={icon}
                    onPress={() => setCustomIcon(icon)}
                    style={[
                      styles.iconOption,
                      { backgroundColor: customIcon === icon ? theme.accentSoft : theme.card, borderColor: customIcon === icon ? theme.accent : theme.cardBorder },
                    ]}
                  >
                    <Ionicons name={icon} size={22} color={customIcon === icon ? theme.accent : theme.text} />
                  </Pressable>
                ))}
              </View>

              <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>Color</Text>
              <View style={styles.colorGrid}>
                {['#FF3B5C', '#3B82F6', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899', '#06B6D4', '#EF4444', '#6366F1', '#14B8A6'].map((color) => (
                  <Pressable
                    key={color}
                    onPress={() => setCustomColor(color)}
                    style={[
                      styles.colorOption,
                      { backgroundColor: color, borderColor: customColor === color ? '#FFFFFF' : 'transparent', borderWidth: customColor === color ? 3 : 0 },
                    ]}
                  />
                ))}
              </View>

              <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>Active Days</Text>
              <View style={styles.daysGrid}>
                {WEEKDAYS.map((day, idx) => (
                  <Pressable
                    key={idx}
                    onPress={() => toggleDay(editingProfile?.id || 'new', idx)}
                    style={[
                      styles.dayOption,
                      { 
                        backgroundColor: customDays.includes(idx) ? customColor : theme.cardElevated,
                        borderColor: customDays.includes(idx) ? customColor : theme.cardBorder,
                      },
                    ]}
                  >
                    <Text style={[styles.dayOptionText, { color: customDays.includes(idx) ? '#FFFFFF' : theme.text }]}>
                      {day}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Pressable
                onPress={editingProfile ? () => updateProfile(editingProfile.id, { name: customName, icon: customIcon, color: customColor, days: customDays, description: `Custom: ${customDays.map(d => WEEKDAYS[d]).join(', ')}` }) : createProfile}
                style={[styles.saveBtn, { backgroundColor: theme.accent }]}
              >
                <Text style={styles.saveBtnText}>{editingProfile ? 'Save Changes' : 'Create Profile'}</Text>
              </Pressable>

              {editingProfile && (
                <Pressable
                  onPress={() => { 
                    if (confirm('Delete this profile?')) {
                      deleteProfile(editingProfile.id);
                    }
                  }}
                  style={[styles.deleteBtn, { backgroundColor: theme.danger }]}
                >
                  <Text style={styles.deleteBtnText}>Delete Profile</Text>
                </Pressable>
              )}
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
    gap: 12,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  quickSwitcherIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickSwitcherName: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
  },
  quickSwitcherDesc: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    marginTop: 1,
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
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  modalTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 18,
  },
  modalContent: {
    padding: 20,
    gap: 20,
  },
  input: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 14,
  },
  inputLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 13,
    marginBottom: 8,
  },
  iconGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  iconOption: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  colorOption: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  daysGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  dayOption: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayOptionText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
  },
  saveBtn: {
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  saveBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
    color: '#FFFFFF',
  },
  deleteBtn: {
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  deleteBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
    color: '#FFFFFF',
  },
  currentProfileBanner: {
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255,255,255,0.08)',
  },
  currentProfileLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12,
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  profileOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
  },
  profileOptionIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileOptionName: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
  },
  profileOptionDesc: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 11,
    marginTop: 2,
  },
  section: {
    marginTop: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
  },
});