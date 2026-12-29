import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  AppState,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { LiquidGlass, isLightSurface, withAlpha } from './LiquidGlass';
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
  const accent = theme?.accent || '#6394FF';
  const accentEnd = theme?.accentGradEnd || theme?.secondary || accent;
  const success = theme?.success || '#4CC39B';

  const persistState = useCallback(async (nextState) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
    } catch {
      // Ignore storage write errors so UI stays responsive.
    }
  }, []);

  // Load persisted daily checklist and auto-reset checkmarks on a new calendar day.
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
        // Ignore corrupt stored payloads and start fresh for today.
      } finally {
        hasLoadedRef.current = true;
      }
    })();

    return () => {
      mounted = false;
    };
  }, [persistState]);

  // Also reset automatically when returning to the app on a new calendar day.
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
      persistState({
        dateKey,
        checkedIds,
        customItems,
        collapsed: next,
      });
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
      persistState({
        dateKey: today,
        checkedIds: nextChecked,
        customItems,
        collapsed,
      });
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
    if (!label) {
      setAdding(false);
      setDraft('');
      return;
    }
    if (customItems.length >= MAX_CUSTOM_HABITS) {
      haptic?.('warning');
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
    persistState({
      dateKey: today,
      checkedIds: nextChecked,
      customItems: nextCustom,
      collapsed,
    });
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
            persistState({
              dateKey,
              checkedIds: nextChecked,
              customItems: nextCustom,
              collapsed,
            });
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

  const glassTint = isLight
    ? 'light'
    : withAlpha(theme?.card || '#111728', 0.72, 'rgba(18,24,40,0.72)');
  const glassBorder = isLight
    ? allDone
      ? withAlpha(success, 0.38)
      : 'rgba(255,255,255,0.88)'
    : allDone
      ? withAlpha(success, 0.42)
      : withAlpha(accent, 0.24, 'rgba(180,204,255,0.20)');

  const trackBg = isLight ? 'rgba(15,23,42,0.08)' : 'rgba(255,255,255,0.09)';
  const rowBorder = isLight ? 'rgba(15,23,42,0.06)' : 'rgba(255,255,255,0.07)';
  const subtlePillBg = allDone
    ? withAlpha(success, isLight ? 0.14 : 0.2)
    : withAlpha(accent, isLight ? 0.12 : 0.18);
  const subtlePillBorder = allDone
    ? withAlpha(success, isLight ? 0.3 : 0.4)
    : withAlpha(accent, isLight ? 0.24 : 0.34);

  return (
    <LiquidGlass
      tint={glassTint}
      intensity="regular"
      radius={24}
      accentColor={allDone ? success : accent}
      borderColor={glassBorder}
      style={styles.card}
      contentStyle={styles.cardContent}
    >
      {/* Collapsible Header */}
      <Pressable
        onPress={handleToggleCollapse}
        accessibilityRole="button"
        accessibilityState={{ expanded: !collapsed }}
        accessibilityLabel={`Morning checklist, ${completedCount} of ${totalCount} done`}
        style={({ pressed }) => [styles.headerRow, { opacity: pressed ? 0.78 : 1 }]}
      >
        <View style={styles.headerLeft}>
          <View
            style={[
              styles.headerIcon,
              {
                backgroundColor: allDone
                  ? withAlpha(success, isLight ? 0.14 : 0.2)
                  : withAlpha(accent, isLight ? 0.12 : 0.18),
                borderColor: allDone
                  ? withAlpha(success, 0.34)
                  : withAlpha(accent, 0.3),
              },
            ]}
          >
            <Ionicons
              name={allDone ? 'checkmark-done' : 'sunny-outline'}
              size={16}
              color={allDone ? success : accent}
            />
          </View>
          <View style={styles.headerTitles}>
            <Text style={[styles.eyebrow, { color: allDone ? success : accent }]}>
              MORNING HABITS
            </Text>
            <Text style={[styles.title, { color: theme?.text || (isLight ? '#111827' : '#F5F8FF') }]}>
              {t('checklist.title')}
            </Text>
          </View>
        </View>

        <View style={styles.headerRight}>
          <View
            style={[
              styles.countPill,
              {
                backgroundColor: subtlePillBg,
                borderColor: subtlePillBorder,
              },
            ]}
          >
            <Text
              style={[
                styles.countPillText,
                { color: allDone ? success : accent },
              ]}
            >
              {t('checklist.doneCount', { done: completedCount, total: totalCount })}
            </Text>
          </View>
          <Ionicons
            name={collapsed ? 'chevron-down' : 'chevron-up'}
            size={17}
            color={theme?.textMuted || (isLight ? '#64748B' : '#8A9AB8')}
          />
        </View>
      </Pressable>

      {/* Glowing Gradient Progress Bar (always visible) */}
      <View style={[styles.progressTrack, { backgroundColor: trackBg }]}>
        <Animated.View
          style={[
            styles.progressFillWrap,
            {
              width: progressWidth,
              shadowColor: allDone ? success : accent,
              shadowOpacity: progress > 0 ? 0.72 : 0,
            },
          ]}
        >
          <LinearGradient
            colors={allDone ? [success, accent] : [accent, accentEnd]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      </View>

      {/* Expandable Habit List */}
      {!collapsed && (
        <View style={styles.body}>
          {allItems.length === 0 && (
            <Text style={[styles.habitLabel, { color: theme?.textMuted || '#7A8699', paddingVertical: 10 }]}>
              {t('checklist.empty')}
            </Text>
          )}
          {allItems.map((item, idx) => {
            const checked = checkedIds.includes(item.id);
            const showDivider = idx < allItems.length - 1;
            return (
              <Pressable
                key={item.id}
                onPress={() => handleToggleHabit(item.id)}
                onLongPress={item.isCustom ? () => handleRemoveCustom(item) : undefined}
                delayLongPress={380}
                accessibilityRole="checkbox"
                accessibilityState={{ checked }}
                accessibilityLabel={item.label}
                accessibilityHint={item.isCustom ? 'Long-press to remove custom habit' : undefined}
                style={({ pressed }) => [
                  styles.habitRow,
                  showDivider && {
                    borderBottomWidth: StyleSheet.hairlineWidth,
                    borderBottomColor: rowBorder,
                  },
                  {
                    opacity: pressed ? 0.72 : 1,
                    backgroundColor: pressed
                      ? isLight
                        ? 'rgba(15,23,42,0.035)'
                        : 'rgba(255,255,255,0.04)'
                      : 'transparent',
                  },
                ]}
              >
                <View
                  style={[
                    styles.checkbox,
                    checked
                      ? {
                          borderColor: 'transparent',
                          shadowColor: allDone ? success : accent,
                          shadowOpacity: 0.5,
                          shadowRadius: 6,
                          shadowOffset: { width: 0, height: 1 },
                          elevation: 3,
                        }
                      : {
                          borderColor: isLight
                            ? 'rgba(15,23,42,0.22)'
                            : 'rgba(220,234,255,0.28)',
                          backgroundColor: isLight
                            ? 'rgba(255,255,255,0.55)'
                            : 'rgba(255,255,255,0.04)',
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
                      <Ionicons name="checkmark" size={13} color="#FFFFFF" />
                    </>
                  )}
                </View>

                <Ionicons
                  name={item.icon || 'sparkles-outline'}
                  size={15}
                  color={
                    checked
                      ? theme?.textMuted || '#7A8699'
                      : item.isCustom
                        ? theme?.secondary || accent
                        : theme?.textSecondary || '#9FB0CC'
                  }
                  style={styles.habitIcon}
                />

                <Text
                  style={[
                    styles.habitLabel,
                    {
                      color: checked
                        ? theme?.textMuted || '#7A8699'
                        : theme?.text || (isLight ? '#111827' : '#F5F8FF'),
                      textDecorationLine: checked ? 'line-through' : 'none',
                    },
                  ]}
                  numberOfLines={1}
                >
                  {item.label}
                </Text>

                {item.isCustom && (
                  <Text
                    style={[
                      styles.customHint,
                      { color: theme?.textMuted || '#7A8699' },
                    ]}
                  >
                    Hold
                  </Text>
                )}
              </Pressable>
            );
          })}

          {/* Inline + Add habit control */}
          <View style={[styles.addWrap, { borderTopColor: rowBorder }]}>
            {adding ? (
              <View
                style={[
                  styles.addInputRow,
                  {
                    backgroundColor: isLight
                      ? 'rgba(255,255,255,0.78)'
                      : 'rgba(255,255,255,0.065)',
                    borderColor: withAlpha(accent, 0.45),
                  },
                ]}
              >
                <Ionicons name="sparkles-outline" size={14} color={accent} />
                <TextInput
                  ref={inputRef}
                  value={draft}
                  onChangeText={setDraft}
                  placeholder={t('checklist.addPlaceholder')}
                  placeholderTextColor={theme?.textMuted || '#7A8699'}
                  maxLength={MAX_HABIT_LENGTH}
                  returnKeyType="done"
                  onSubmitEditing={handleAddHabit}
                  style={[
                    styles.addInput,
                    { color: theme?.text || (isLight ? '#111827' : '#F5F8FF') },
                  ]}
                />
                <Pressable
                  onPress={handleAddHabit}
                  hitSlop={6}
                  accessibilityRole="button"
                  accessibilityLabel="Save habit"
                  style={({ pressed }) => [
                    styles.inlineConfirmBtn,
                    {
                      backgroundColor: draft.trim() ? accent : trackBg,
                      opacity: pressed ? 0.72 : 1,
                    },
                  ]}
                >
                  <Ionicons
                    name="checkmark"
                    size={14}
                    color={draft.trim() ? '#FFFFFF' : theme?.textMuted || '#7A8699'}
                  />
                </Pressable>
                <Pressable
                  onPress={handleCancelAdd}
                  hitSlop={6}
                  accessibilityRole="button"
                  accessibilityLabel="Cancel adding habit"
                  style={({ pressed }) => [styles.inlineCancelBtn, { opacity: pressed ? 0.55 : 1 }]}
                >
                  <Ionicons name="close" size={15} color={theme?.textMuted || '#7A8699'} />
                </Pressable>
              </View>
            ) : (
              <Pressable
                onPress={handleOpenAdd}
                accessibilityRole="button"
                accessibilityLabel="Add custom morning habit"
                style={({ pressed }) => [
                  styles.addTrigger,
                  {
                    backgroundColor: isLight
                      ? 'rgba(15,23,42,0.035)'
                      : 'rgba(255,255,255,0.045)',
                    borderColor: isLight
                      ? 'rgba(15,23,42,0.08)'
                      : 'rgba(255,255,255,0.1)',
                    opacity: pressed ? 0.68 : 1,
                  },
                ]}
              >
                <Ionicons name="add" size={15} color={accent} />
                <Text style={[styles.addTriggerText, { color: accent }]}>{t('checklist.addBtn')}</Text>
                <Text
                  style={[
                    styles.resetHint,
                    { color: theme?.textMuted || '#7A8699' },
                  ]}
                >
                  Resets daily
                </Text>
              </Pressable>
            )}
          </View>
        </View>
      )}
    </LiquidGlass>
  );
}

export default React.memo(MorningChecklistCard);

const styles = StyleSheet.create({
  card: {
    marginTop: 18,
    marginBottom: 8,
  },
  cardContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 13,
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
  },
  headerIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitles: {
    flex: 1,
  },
  eyebrow: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.15,
    marginBottom: 1,
  },
  title: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15.5,
    letterSpacing: -0.2,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  countPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  countPillText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  progressTrack: {
    height: 5,
    borderRadius: 999,
    overflow: 'hidden',
    marginTop: 12,
  },
  progressFillWrap: {
    height: '100%',
    borderRadius: 999,
    overflow: 'hidden',
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 0 },
  },
  body: {
    marginTop: 8,
  },
  habitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderRadius: 12,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginRight: 10,
    flexShrink: 0,
  },
  habitIcon: {
    marginRight: 8,
    flexShrink: 0,
  },
  habitLabel: {
    flex: 1,
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13.5,
    letterSpacing: -0.1,
  },
  customHint: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 10,
    opacity: 0.65,
    marginLeft: 8,
  },
  addWrap: {
    marginTop: 6,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  addTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 13,
    borderWidth: StyleSheet.hairlineWidth,
  },
  addTriggerText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 12.5,
    flex: 1,
  },
  resetHint: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 10.5,
    opacity: 0.72,
  },
  addInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 12,
    paddingRight: 6,
    paddingVertical: Platform.OS === 'ios' ? 7 : 4,
    borderRadius: 13,
    borderWidth: 1,
  },
  addInput: {
    flex: 1,
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13,
    paddingVertical: 2,
  },
  inlineConfirmBtn: {
    width: 26,
    height: 26,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inlineCancelBtn: {
    width: 26,
    height: 26,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
