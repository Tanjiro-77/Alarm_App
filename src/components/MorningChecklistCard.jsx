import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  AppState,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import {
  GlassPress,
  GlassSeparator,
  IosIconTile,
  LiquidGlass,
  isLightSurface,
  withAlpha,
} from './LiquidGlass';
import { showAlert } from './AppAlert';
import { showToast } from './Toast';
import { useTranslation } from '../hooks/useTranslation';

const STORAGE_KEY = '@mornix_morning_checklist_v1';
const MAX_HABIT_LENGTH = 60;
const MAX_CUSTOM_HABITS = 15;

const DEFAULT_HABITS = [
  { id: 'default-water', label: 'Drink a glass of water', icon: 'water-outline', isCustom: false },
  { id: 'default-sunlight', label: 'Get natural sunlight', icon: 'sunny-outline', isCustom: false },
  { id: 'default-bed', label: 'Make your bed', icon: 'bed-outline', isCustom: false },
  { id: 'default-stretch', label: '2-min stretch', icon: 'body-outline', isCustom: false },
  { id: 'default-priorities', label: 'Plan top 3 priorities', icon: 'list-outline', isCustom: false },
];

function getTodayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function sanitizeCustomItems(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (item) =>
        item &&
        typeof item.id === 'string' &&
        typeof item.label === 'string' &&
        item.label.trim().length > 0
    )
    .slice(0, MAX_CUSTOM_HABITS)
    .map((item) => ({
      id: item.id,
      label: item.label.trim().slice(0, MAX_HABIT_LENGTH),
      icon: 'sparkles-outline',
      isCustom: true,
    }));
}

function MorningChecklistCard({ theme, haptic }) {
  const { t } = useTranslation();
  const [dateKey, setDateKey] = useState(() => getTodayKey());
  const [checkedIds, setCheckedIds] = useState([]);
  const [customItems, setCustomItems] = useState([]);
  const [collapsed, setCollapsed] = useState(false);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState('');

  const hasLoadedRef = useRef(false);
  const dateKeyRef = useRef(dateKey);
  const focusTimerRef = useRef(null);
  const progressAnim = useRef(new Animated.Value(0)).current;
  const inputRef = useRef(null);

  useEffect(() => {
    dateKeyRef.current = dateKey;
  }, [dateKey]);

  useEffect(() => {
    return () => {
      if (focusTimerRef.current) clearTimeout(focusTimerRef.current);
    };
  }, []);

  const isLight =
    typeof theme?.isDark === 'boolean' ? !theme.isDark : isLightSurface(theme?.card || theme?.bg);
  const accent = theme?.accent || '#0A84FF';
  const accentEnd = theme?.accentGradEnd || '#64D2FF';
  const success = theme?.success || '#30D158';
  const danger = theme?.danger || '#FF453A';
  const textColor = theme?.text || (isLight ? '#000000' : '#FFFFFF');
  const textSecondary =
    theme?.textSecondary || (isLight ? '#2C2C30' : 'rgba(235,235,245,0.82)');
  const textMuted =
    theme?.textMuted || (isLight ? '#63636A' : 'rgba(235,235,245,0.52)');
  const onAccent = theme?.textOnAccent || '#FFFFFF';
  const pillSurface = isLight
    ? 'rgba(118,118,128,0.10)'
    : 'rgba(255,255,255,0.08)';

  const persistState = useCallback(async (nextState) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
    } catch {
      // Ignore storage write errors
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const today = getTodayKey();
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (!mounted) return;
        if (raw) {
          const parsed = JSON.parse(raw);
          const restoredCustom = sanitizeCustomItems(parsed?.customItems);
          const restoredCollapsed = Boolean(parsed?.collapsed);
          const isSameDay = parsed?.dateKey === today;
          const restoredChecked =
            isSameDay && Array.isArray(parsed?.checkedIds)
              ? parsed.checkedIds.filter((id) => typeof id === 'string')
              : [];

          setDateKey(today);
          setCustomItems(restoredCustom);
          setCheckedIds(restoredChecked);
          setCollapsed(restoredCollapsed);

          if (!isSameDay) {
            await persistState({
              dateKey: today,
              checkedIds: [],
              customItems: restoredCustom,
              collapsed: restoredCollapsed,
            });
          }
        }
      } catch {
        // Ignore corrupt payloads
      } finally {
        hasLoadedRef.current = true;
      }
    })();

    return () => {
      mounted = false;
    };
  }, [persistState]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      const today = getTodayKey();
      if (dateKeyRef.current === today) return;
      dateKeyRef.current = today;
      setDateKey(today);
      setCheckedIds([]);
      if (hasLoadedRef.current) {
        persistState({
          dateKey: today,
          checkedIds: [],
          customItems,
          collapsed,
        });
      }
    });
    return () => sub.remove();
  }, [collapsed, customItems, persistState]);

  const allItems = useMemo(() => [...DEFAULT_HABITS, ...customItems], [customItems]);
  const validIdSet = useMemo(() => new Set(allItems.map((item) => item.id)), [allItems]);
  const completedCount = useMemo(
    () => checkedIds.filter((id) => validIdSet.has(id)).length,
    [checkedIds, validIdSet]
  );

  const totalCount = allItems.length;
  const progress = totalCount > 0 ? completedCount / totalCount : 0;
  const allDone = totalCount > 0 && completedCount === totalCount;

  useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: progress,
      duration: 280,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [progress, progressAnim]);

  const handleToggleCollapse = useCallback(() => {
    haptic?.('light');
    setCollapsed((prev) => {
      const next = !prev;
      if (next) setAdding(false);
      persistState({ dateKey, checkedIds, customItems, collapsed: next });
      return next;
    });
  }, [checkedIds, customItems, dateKey, haptic, persistState]);

  const handleToggleHabit = useCallback(
    (id) => {
      const today = getTodayKey();
      const baseChecked = dateKey === today ? checkedIds : [];
      const exists = baseChecked.includes(id);
      const nextChecked = exists
        ? baseChecked.filter((itemId) => itemId !== id)
        : [...baseChecked, id];

      const nextCompleted = nextChecked.filter((itemId) => validIdSet.has(itemId)).length;
      if (!exists && nextCompleted === totalCount && totalCount > 0) {
        haptic?.('success');
        showToast(t('checklist.completedToast'), 'success', 2200);
      } else {
        haptic?.('light');
      }

      setDateKey(today);
      setCheckedIds(nextChecked);
      persistState({ dateKey: today, checkedIds: nextChecked, customItems, collapsed });
    },
    [checkedIds, collapsed, customItems, dateKey, haptic, persistState, t, totalCount, validIdSet]
  );

  const handleOpenAdd = useCallback(() => {
    if (customItems.length >= MAX_CUSTOM_HABITS) {
      haptic?.('warning');
      showToast(`Max ${MAX_CUSTOM_HABITS} custom habits`, 'info', 2200);
      return;
    }
    haptic?.('light');
    setAdding(true);
    if (focusTimerRef.current) clearTimeout(focusTimerRef.current);
    focusTimerRef.current = setTimeout(() => {
      focusTimerRef.current = null;
      inputRef.current?.focus?.();
    }, 60);
  }, [customItems.length, haptic]);

  const handleCancelAdd = useCallback(() => {
    setDraft('');
    setAdding(false);
  }, []);

  const handleAddHabit = useCallback(() => {
    const label = draft.trim().slice(0, MAX_HABIT_LENGTH);
    if (!label || customItems.length >= MAX_CUSTOM_HABITS) {
      if (customItems.length >= MAX_CUSTOM_HABITS) haptic?.('warning');
      setAdding(false);
      setDraft('');
      return;
    }

    const today = getTodayKey();
    const newItem = {
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label,
      icon: 'sparkles-outline',
      isCustom: true,
    };
    const nextCustom = [...customItems, newItem];
    const nextChecked = dateKey === today ? checkedIds : [];

    haptic?.('success');
    setDateKey(today);
    setCustomItems(nextCustom);
    setCheckedIds(nextChecked);
    setDraft('');
    setAdding(false);
    persistState({ dateKey: today, checkedIds: nextChecked, customItems: nextCustom, collapsed });
  }, [checkedIds, collapsed, customItems, dateKey, draft, haptic, persistState]);

  const handleRemoveCustom = useCallback(
    (item) => {
      if (!item?.isCustom) return;
      haptic?.('medium');
      showAlert(t('checklist.removeTitle'), `Remove "${item.label}" from your morning checklist?`, [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('common.delete'),
          style: 'destructive',
          onPress: () => {
            const nextCustom = customItems.filter((c) => c.id !== item.id);
            const nextChecked = checkedIds.filter((id) => id !== item.id);
            haptic?.('warning');
            setCustomItems(nextCustom);
            setCheckedIds(nextChecked);
            persistState({ dateKey, checkedIds: nextChecked, customItems: nextCustom, collapsed });
            showToast(`Removed "${item.label}"`, 'info', 2000);
          },
        },
      ]);
    },
    [checkedIds, collapsed, customItems, dateKey, haptic, persistState, t]
  );

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  const activeColor = allDone ? success : accent;

  return (
    <LiquidGlass
      tint={isLight ? '#FFFFFF' : theme?.card || '#1C1C1E'}
      intensity="regular"
      radius={24}
      accentColor={activeColor}
      style={styles.cardOuter}
    >
      <View style={styles.cardInner}>
        <Pressable
          onPress={handleToggleCollapse}
          accessibilityRole="button"
          accessibilityState={{ expanded: !collapsed }}
          accessibilityLabel={`Morning checklist, ${completedCount} of ${totalCount} done`}
          style={({ pressed }) => [styles.headerRow, { opacity: pressed ? 0.78 : 1 }]}
        >
          <View style={styles.headerLeft}>
            <IosIconTile
              icon={allDone ? 'checkmark-done' : 'sunny'}
              bg={activeColor}
              size={34}
              iconSize={18}
              iconColor={onAccent}
            />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[styles.title, { color: textColor }]} numberOfLines={1}>
                {t('checklist.title')}
              </Text>
              <Text style={[styles.subtitle, { color: textMuted }]}>
                {allDone ? 'All habits completed today' : 'Resets every morning'}
              </Text>
            </View>
          </View>

          <View style={styles.headerRight}>
            <View
              style={[
                styles.countPill,
                { backgroundColor: withAlpha(activeColor, isLight ? 0.12 : 0.20) },
              ]}
            >
              <Text style={[styles.countText, { color: activeColor }]}>
                {t('checklist.doneCount', { done: completedCount, total: totalCount })}
              </Text>
            </View>
            <View style={[styles.chevronCircle, { backgroundColor: pillSurface }]}>
              <Ionicons
                name={collapsed ? 'chevron-down' : 'chevron-up'}
                size={15}
                color={textSecondary}
              />
            </View>
          </View>
        </Pressable>

        {/* Smooth Capsule Progress Track */}
        <View style={[styles.progressTrack, { backgroundColor: pillSurface }]}>
          <Animated.View style={[styles.progressFill, { width: progressWidth }]}>
            <LinearGradient
              colors={allDone ? [success, accent] : [accent, accentEnd]}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={StyleSheet.absoluteFill}
            />
          </Animated.View>
        </View>

        {!collapsed && (
          <View style={styles.body}>
            {allItems.length === 0 ? (
              <Text style={[styles.emptyText, { color: textMuted }]}>
                {t('checklist.empty')}
              </Text>
            ) : (
              <View style={[styles.listGroup, { backgroundColor: isLight ? 'rgba(118,118,128,0.05)' : 'rgba(255,255,255,0.03)' }]}>
                {allItems.map((item, idx) => {
                  const checked = checkedIds.includes(item.id);
                  return (
                    <View key={item.id}>
                      <Pressable
                        onPress={() => handleToggleHabit(item.id)}
                        onLongPress={item.isCustom ? () => handleRemoveCustom(item) : undefined}
                        delayLongPress={380}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked }}
                        accessibilityLabel={item.label}
                        accessibilityHint={item.isCustom ? 'Long-press to remove custom habit' : undefined}
                        style={({ pressed }) => [
                          styles.habitRow,
                          { opacity: pressed ? 0.72 : 1 },
                        ]}
                      >
                        {/* Apple Reminders Circular Checkbox */}
                        <View
                          style={[
                            styles.checkbox,
                            checked
                              ? { borderColor: 'transparent' }
                              : {
                                  borderColor: isLight
                                    ? 'rgba(60,60,67,0.28)'
                                    : 'rgba(235,235,245,0.32)',
                                },
                          ]}
                        >
                          {checked && (
                            <>
                              <LinearGradient
                                colors={allDone ? [success, accent] : [accent, accentEnd]}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 1 }}
                                style={StyleSheet.absoluteFill}
                              />
                              <Ionicons name="checkmark" size={14} color={onAccent} />
                            </>
                          )}
                        </View>

                        <Ionicons
                          name={item.icon || 'sparkles-outline'}
                          size={15}
                          color={
                            checked
                              ? textMuted
                              : item.isCustom
                                ? theme?.secondary || accent
                                : textSecondary
                          }
                          style={{ marginRight: 8 }}
                        />

                        <Text
                          style={[
                            styles.habitLabel,
                            {
                              color: checked ? textMuted : textColor,
                              textDecorationLine: checked ? 'line-through' : 'none',
                            },
                          ]}
                          numberOfLines={1}
                        >
                          {item.label}
                        </Text>

                        {item.isCustom && (
                          <GlassPress
                            onPress={(e) => {
                              e?.stopPropagation?.();
                              handleRemoveCustom(item);
                            }}
                            hitSlop={8}
                            activeScale={0.85}
                            accessibilityLabel={`Delete ${item.label}`}
                            style={[
                              styles.deleteBtn,
                              { backgroundColor: withAlpha(danger, isLight ? 0.10 : 0.16) },
                            ]}
                          >
                            <Ionicons name="trash-outline" size={13} color={danger} />
                          </GlassPress>
                        )}
                      </Pressable>
                      {idx < allItems.length - 1 && (
                        <GlassSeparator insetLeft={44} theme={theme} />
                      )}
                    </View>
                  );
                })}
              </View>
            )}

            <View style={{ marginTop: 10 }}>
              {adding ? (
                <View
                  style={[
                    styles.addInputPill,
                    {
                      backgroundColor: pillSurface,
                      borderColor: withAlpha(accent, 0.45),
                    },
                  ]}
                >
                  <Ionicons name="sparkles-outline" size={15} color={accent} />
                  <TextInput
                    ref={inputRef}
                    value={draft}
                    onChangeText={setDraft}
                    placeholder={t('checklist.addPlaceholder')}
                    placeholderTextColor={textMuted}
                    maxLength={MAX_HABIT_LENGTH}
                    returnKeyType="done"
                    onSubmitEditing={handleAddHabit}
                    style={[styles.addInput, { color: textColor }]}
                  />
                  <GlassPress
                    onPress={handleAddHabit}
                    hitSlop={6}
                    activeScale={0.86}
                    accessibilityLabel="Save habit"
                    style={[
                      styles.inlineBtn,
                      { backgroundColor: draft.trim() ? accent : pillSurface },
                    ]}
                  >
                    <Ionicons
                      name="checkmark"
                      size={15}
                      color={draft.trim() ? onAccent : textMuted}
                    />
                  </GlassPress>
                  <GlassPress
                    onPress={handleCancelAdd}
                    hitSlop={6}
                    activeScale={0.86}
                    accessibilityLabel="Cancel adding habit"
                    style={[styles.inlineBtn, { backgroundColor: pillSurface }]}
                  >
                    <Ionicons name="close" size={15} color={textSecondary} />
                  </GlassPress>
                </View>
              ) : (
                <GlassPress
                  onPress={handleOpenAdd}
                  activeScale={0.97}
                  accessibilityLabel="Add custom morning habit"
                  style={[styles.addTrigger, { backgroundColor: pillSurface }]}
                >
                  <Ionicons name="add-circle" size={17} color={accent} />
                  <Text style={[styles.addTriggerText, { color: accent }]}>
                    {t('checklist.addBtn')}
                  </Text>
                </GlassPress>
              )}
            </View>
          </View>
        )}
      </View>
    </LiquidGlass>
  );
}

export default React.memo(MorningChecklistCard);

const styles = StyleSheet.create({
  cardOuter: {
    marginTop: 16,
    marginBottom: 8,
  },
  cardInner: {
    paddingHorizontal: 16,
    paddingVertical: 15,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 16,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
    marginTop: 1,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 0,
  },
  countPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  countText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  chevronCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressTrack: {
    height: 6,
    borderRadius: 999,
    overflow: 'hidden',
    marginTop: 12,
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
    overflow: 'hidden',
  },
  body: {
    marginTop: 12,
  },
  listGroup: {
    borderRadius: 18,
    overflow: 'hidden',
  },
  emptyText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    paddingVertical: 8,
  },
  habitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: 12,
  },
  checkbox: {
    width: 23,
    height: 23,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginRight: 11,
  },
  habitLabel: {
    flex: 1,
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14.5,
  },
  deleteBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  addInputPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 999,
    borderWidth: 1,
    paddingLeft: 14,
    paddingRight: 6,
    paddingVertical: 6,
  },
  addInput: {
    flex: 1,
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
    paddingVertical: 4,
  },
  inlineBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    borderRadius: 999,
    paddingVertical: 11,
  },
  addTriggerText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 13.5,
  },
});
