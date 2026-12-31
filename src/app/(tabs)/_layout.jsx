import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Tabs } from 'expo-router';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAlarmStore } from '../../context/AlarmContext';
import { useCompactMetrics } from '../../hooks/useResponsive';
import { useTranslation } from '../../hooks/useTranslation';
import { withAlpha } from '../../components/LiquidGlass';

const CLOCK_MODES = [
  { name: 'timer', title: 'Timer', icon: 'hourglass', iconOutline: 'hourglass-outline' },
  { name: 'stopwatch', title: 'Stopwatch', icon: 'stopwatch', iconOutline: 'stopwatch-outline' },
  { name: 'world', title: 'World', icon: 'globe', iconOutline: 'globe-outline' },
];

const CLOCK_MODE_MAP = CLOCK_MODES.reduce((acc, m) => {
  acc[m.name] = m;
  return acc;
}, {});

const VISIBLE_TABS = [
  { name: 'alarms', title: 'Alarms', icon: 'alarm', iconOutline: 'alarm-outline' },
  { name: 'sleep', title: 'Sleep', icon: 'moon', iconOutline: 'moon-outline' },
  { name: 'focus', title: 'Focus', icon: 'timer', iconOutline: 'timer-outline' },
  { name: 'timer', title: 'Timer', icon: 'hourglass', iconOutline: 'hourglass-outline' },
  { name: 'stats', title: 'Stats', icon: 'analytics', iconOutline: 'analytics-outline' },
];

const TAB_MAP = VISIBLE_TABS.reduce((acc, tab) => {
  acc[tab.name] = tab;
  return acc;
}, {});

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

/**
 * Authentic Floating Apple iOS 26 Liquid Glass Capsule Tab Bar:
 * - Truly floating detached capsule hovering over content with soft edge fade scrim
 * - Real-time finger drag / scrub (`PanResponder`) across the entire capsule
 * - Mercury droplet stretch-squish (`scaleX` / `scaleY`) + liquid lens elevation on press
 * - Optical refractive highlight glint sweep on settle & re-tap
 * - Spring-overshoot icon lift & hover magnification while scrubbing
 * - Rubber-band edge overshoot & hardware `BlurView` translucency on iOS / Web backdrop-filter
 */
function AppleLiquidTabBar({ state, descriptors, navigation, emitter, navigateToTab }) {
  const { theme, haptic } = useAlarmStore();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const ui = useCompactMetrics();
  const bottomPad = Math.max(insets.bottom, 12);

  // In-memory only: resets to 'timer' every time the app is freshly reopened.
  const [clockMode, setClockMode] = useState('timer');
  const [clockMenuMounted, setClockMenuMounted] = useState(false);
  const menuAnim = useRef(new Animated.Value(0)).current;
  const menuScaleX = useRef(new Animated.Value(0.46)).current;
  const menuScaleY = useRef(new Animated.Value(0.34)).current;
  const backdropAnim = useRef(new Animated.Value(0)).current;
  const popoverGlintX = useRef(new Animated.Value(-110)).current;
  const popoverGlintOpacity = useRef(new Animated.Value(0)).current;
  const popoverShimmer = useRef(new Animated.Value(0)).current;
  const popoverItemAnims = useRef(
    CLOCK_MODES.map(() => new Animated.Value(0))
  ).current;
  const shimmerLoopRef = useRef(null);
  const popoverClosingRef = useRef(false);

  const stopPopoverShimmer = useCallback(() => {
    if (shimmerLoopRef.current) {
      shimmerLoopRef.current.stop();
      shimmerLoopRef.current = null;
    }
  }, []);

  useEffect(() => stopPopoverShimmer, [stopPopoverShimmer]);

  const visibleRoutes = useMemo(
    () => state.routes.filter((r) => Boolean(TAB_MAP[r.name])),
    [state.routes]
  );

  const activeRoute = state.routes[state.index];
  const activeRouteName = activeRoute?.name;
  const activeVisibleIdx = Math.max(
    0,
    CLOCK_MODE_MAP[activeRouteName]
      ? visibleRoutes.findIndex((r) => r.name === 'timer')
      : visibleRoutes.findIndex((r) => r.key === activeRoute?.key)
  );

  // Keep the Timer tab icon/label synced if user navigates to Stopwatch/World from anywhere else.
  useEffect(() => {
    if (CLOCK_MODE_MAP[activeRouteName] && activeRouteName !== clockMode) {
      setClockMode(activeRouteName);
    }
  }, [activeRouteName, clockMode]);

  const openClockMenu = useCallback(() => {
    haptic('medium');
    popoverClosingRef.current = false;
    stopPopoverShimmer();
    setClockMenuMounted(true);

    menuAnim.setValue(0);
    menuScaleX.setValue(0.46);
    menuScaleY.setValue(0.34);
    backdropAnim.setValue(0);
    popoverGlintX.setValue(-110);
    popoverGlintOpacity.setValue(0);
    popoverShimmer.setValue(0);
    popoverItemAnims.forEach((a) => a.setValue(0));

    // Stagger upward out of the Timer tab like a rising liquid ripple
    const itemSprings = popoverItemAnims.map((anim, idx) => {
      const reverseIdx = CLOCK_MODES.length - 1 - idx;
      return Animated.sequence([
        Animated.delay(55 + reverseIdx * 42),
        Animated.spring(anim, {
          toValue: 1,
          stiffness: 360,
          damping: 19,
          mass: 0.65,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]);
    });

    // Diagonal optical glass glint sweep as the droplet settles
    const glintSweep = Animated.sequence([
      Animated.delay(110),
      Animated.parallel([
        Animated.timing(popoverGlintX, {
          toValue: 260,
          duration: 580,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.sequence([
          Animated.timing(popoverGlintOpacity, {
            toValue: 0.9,
            duration: 140,
            easing: Easing.out(Easing.quad),
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
          Animated.timing(popoverGlintOpacity, {
            toValue: 0,
            duration: 440,
            easing: Easing.in(Easing.quad),
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
        ]),
      ]),
    ]);

    Animated.parallel([
      Animated.timing(backdropAnim, {
        toValue: 1,
        duration: 210,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.spring(menuAnim, {
        toValue: 1,
        stiffness: 330,
        damping: 22,
        mass: 0.72,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.spring(menuScaleX, {
        toValue: 1,
        stiffness: 340,
        damping: 18,
        mass: 0.72,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.spring(menuScaleY, {
        toValue: 1,
        stiffness: 300,
        damping: 14,
        mass: 0.78,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      ...itemSprings,
      glintSweep,
    ]).start();

    // Subtle breathing caustic shimmer while hovered open
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(popoverShimmer, {
          toValue: 1,
          duration: 2200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(popoverShimmer, {
          toValue: 0,
          duration: 2200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );
    shimmerLoopRef.current = loop;
    loop.start();
  }, [
    backdropAnim,
    haptic,
    menuAnim,
    menuScaleX,
    menuScaleY,
    popoverGlintOpacity,
    popoverGlintX,
    popoverItemAnims,
    popoverShimmer,
    stopPopoverShimmer,
  ]);

  const closeClockMenu = useCallback(
    (onClosed) => {
      if (popoverClosingRef.current) return;
      popoverClosingRef.current = true;
      stopPopoverShimmer();

      Animated.parallel([
        Animated.timing(backdropAnim, {
          toValue: 0,
          duration: 165,
          easing: Easing.in(Easing.quad),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(menuAnim, {
          toValue: 0,
          duration: 165,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(menuScaleX, {
          toValue: 0.5,
          duration: 165,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(menuScaleY, {
          toValue: 0.36,
          duration: 165,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(popoverGlintOpacity, {
          toValue: 0,
          duration: 100,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        ...popoverItemAnims.map((anim) =>
          Animated.timing(anim, {
            toValue: 0,
            duration: 110,
            easing: Easing.in(Easing.quad),
            useNativeDriver: USE_NATIVE_DRIVER,
          })
        ),
      ]).start(() => {
        popoverClosingRef.current = false;
        setClockMenuMounted(false);
        onClosed?.();
      });
    },
    [
      backdropAnim,
      menuAnim,
      menuScaleX,
      menuScaleY,
      popoverGlintOpacity,
      popoverItemAnims,
      stopPopoverShimmer,
    ]
  );

  const capsuleRef = useRef(null);
  const capsuleLeftRef = useRef(0);
  const [capsuleW, setCapsuleW] = useState(0);
  const [scrubIndex, setScrubIndex] = useState(null);
  const [isPressingDock, setIsPressingDock] = useState(false);

  const count = Math.max(1, visibleRoutes.length);
  const innerPad = 5;
  const slotW = capsuleW > innerPad * 2 ? (capsuleW - innerPad * 2) / count : 0;

  const slotWRef = useRef(slotW);
  const countRef = useRef(count);
  const routesRef = useRef(visibleRoutes);
  const activeIdxRef = useRef(activeVisibleIdx);
  const prevIdxRef = useRef(activeVisibleIdx);
  const navigationRef = useRef(navigation);
  const emitterRef = useRef(emitter);
  const navigateToTabRef = useRef(navigateToTab);
  const hapticRef = useRef(haptic);
  slotWRef.current = slotW;
  countRef.current = count;
  routesRef.current = visibleRoutes;
  activeIdxRef.current = activeVisibleIdx;
  navigationRef.current = navigation;
  emitterRef.current = emitter;
  navigateToTabRef.current = navigateToTab;
  hapticRef.current = haptic;

  const slideX = useRef(new Animated.Value(0)).current;
  const lensScaleX = useRef(new Animated.Value(1)).current;
  const lensScaleY = useRef(new Animated.Value(1)).current;
  const lensGlow = useRef(new Animated.Value(0)).current;
  const glintX = useRef(new Animated.Value(-80)).current;
  const glintOpacity = useRef(new Animated.Value(0)).current;
  const capsuleScale = useRef(new Animated.Value(1)).current;

  const iconScaleAnims = useRef(
    VISIBLE_TABS.map((_, i) => new Animated.Value(i === activeVisibleIdx ? 1.08 : 1))
  ).current;
  const iconLiftAnims = useRef(
    VISIBLE_TABS.map((_, i) => new Animated.Value(i === activeVisibleIdx ? -1.5 : 0))
  ).current;

  const triggerGlint = useCallback(() => {
    const w = slotWRef.current || 72;
    glintX.setValue(-w * 0.9);
    glintOpacity.setValue(0.92);
    Animated.parallel([
      Animated.timing(glintX, {
        toValue: w * 1.2,
        duration: 440,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.sequence([
        Animated.delay(140),
        Animated.timing(glintOpacity, {
          toValue: 0,
          duration: 300,
          easing: Easing.in(Easing.quad),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
    ]).start();
  }, [glintX, glintOpacity]);

  const animateDockCushion = useCallback(
    (active) => {
      Animated.spring(capsuleScale, {
        toValue: active ? 1.024 : 1,
        stiffness: 340,
        damping: 18,
        mass: 0.68,
        useNativeDriver: USE_NATIVE_DRIVER,
      }).start();
      Animated.timing(lensGlow, {
        toValue: active ? 1 : 0,
        duration: active ? 110 : 240,
        useNativeDriver: USE_NATIVE_DRIVER,
      }).start();
    },
    [capsuleScale, lensGlow]
  );

  const animateToTab = useCallback(
    (targetIdx, distance, fromScrub) => {
      const sw = slotWRef.current;
      if (sw > 0) {
        const stretchPeak = Math.min(1.28, 1.10 + Math.max(0, distance - 1) * 0.06);
        Animated.parallel([
          Animated.spring(slideX, {
            toValue: targetIdx * sw,
            stiffness: fromScrub ? 360 : 285,
            damping: fromScrub ? 24 : 20,
            mass: 0.78,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
          Animated.sequence([
            Animated.timing(lensScaleX, {
              toValue: fromScrub ? 1.16 : stretchPeak,
              duration: 90,
              easing: Easing.out(Easing.quad),
              useNativeDriver: USE_NATIVE_DRIVER,
            }),
            Animated.spring(lensScaleX, {
              toValue: 1,
              stiffness: 250,
              damping: 13,
              mass: 0.72,
              useNativeDriver: USE_NATIVE_DRIVER,
            }),
          ]),
          Animated.sequence([
            Animated.timing(lensScaleY, {
              toValue: fromScrub ? 1.13 : 1.11,
              duration: 90,
              easing: Easing.out(Easing.quad),
              useNativeDriver: USE_NATIVE_DRIVER,
            }),
            Animated.spring(lensScaleY, {
              toValue: 1,
              stiffness: 260,
              damping: 14,
              mass: 0.72,
              useNativeDriver: USE_NATIVE_DRIVER,
            }),
          ]),
        ]).start();
      }
      triggerGlint();
    },
    [lensScaleX, lensScaleY, slideX, triggerGlint]
  );

  const animateIconsForFocus = useCallback(
    (focusedIdx) => {
      iconScaleAnims.forEach((anim, i) => {
        if (i === focusedIdx) {
          anim.setValue(0.78);
          Animated.spring(anim, {
            toValue: 1.08,
            stiffness: 380,
            damping: 12,
            mass: 0.62,
            useNativeDriver: USE_NATIVE_DRIVER,
          }).start();
        } else {
          Animated.spring(anim, {
            toValue: 1,
            stiffness: 300,
            damping: 22,
            useNativeDriver: USE_NATIVE_DRIVER,
          }).start();
        }
      });
      iconLiftAnims.forEach((anim, i) => {
        if (i === focusedIdx) {
          anim.setValue(3);
          Animated.spring(anim, {
            toValue: -1.5,
            stiffness: 380,
            damping: 13,
            mass: 0.62,
            useNativeDriver: USE_NATIVE_DRIVER,
          }).start();
        } else {
          Animated.spring(anim, {
            toValue: 0,
            stiffness: 280,
            damping: 22,
            useNativeDriver: USE_NATIVE_DRIVER,
          }).start();
        }
      });
    },
    [iconLiftAnims, iconScaleAnims]
  );

  const selectClockMode = useCallback(
    (modeName) => {
      haptic('light');
      setClockMode(modeName);
      closeClockMenu(() => {
        const targetRoute = state.routes.find((r) => r.name === modeName);
        if (targetRoute) {
          if (navigateToTab) {
            navigateToTab(targetRoute.key);
          } else {
            navigation?.navigate?.(targetRoute.name);
          }
        }
        const timerIdx = visibleRoutes.findIndex((r) => r.name === 'timer');
        if (timerIdx >= 0) {
          animateIconsForFocus(timerIdx);
          triggerGlint();
        }
      });
    },
    [
      animateIconsForFocus,
      closeClockMenu,
      haptic,
      navigateToTab,
      navigation,
      state.routes,
      triggerGlint,
      visibleRoutes,
    ]
  );

  useEffect(() => {
    const dist = Math.abs(activeVisibleIdx - prevIdxRef.current);
    const isInitial = prevIdxRef.current === activeVisibleIdx && slotW === 0;
    prevIdxRef.current = activeVisibleIdx;
    if (!isInitial && slotW > 0) {
      animateToTab(activeVisibleIdx, Math.max(1, dist), false);
    }
    animateIconsForFocus(activeVisibleIdx);
  }, [activeVisibleIdx, slotW, animateIconsForFocus, animateToTab]);

  useEffect(() => {
    if (scrubIndex === null) return;
    iconScaleAnims.forEach((anim, i) => {
      Animated.spring(anim, {
        toValue: i === scrubIndex ? 1.22 : 0.92,
        stiffness: 420,
        damping: 18,
        useNativeDriver: USE_NATIVE_DRIVER,
      }).start();
    });
    iconLiftAnims.forEach((anim, i) => {
      Animated.spring(anim, {
        toValue: i === scrubIndex ? -3.5 : 0,
        stiffness: 420,
        damping: 18,
        useNativeDriver: USE_NATIVE_DRIVER,
      }).start();
    });
  }, [scrubIndex, iconLiftAnims, iconScaleAnims]);

  const measureCapsuleLeft = useCallback(() => {
    const node = capsuleRef.current?.getNode ? capsuleRef.current.getNode() : capsuleRef.current;
    node?.measureInWindow?.((x) => {
      if (Number.isFinite(x)) capsuleLeftRef.current = x;
    });
  }, []);

  const indexFromPageX = useCallback((pageX) => {
    const sw = slotWRef.current;
    const cnt = countRef.current;
    if (sw <= 0) return { x: 0, idx: activeIdxRef.current };
    const localX = pageX - capsuleLeftRef.current - innerPad;
    const maxOffset = Math.max(0, (cnt - 1) * sw);
    let x = localX - sw / 2;
    if (x < 0) x = x * 0.24;
    else if (x > maxOffset) x = maxOffset + (x - maxOffset) * 0.24;
    const idx = Math.max(0, Math.min(cnt - 1, Math.floor(localX / sw)));
    return { x, idx };
  }, []);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gs) =>
          Math.abs(gs.dx) > 5 && Math.abs(gs.dx) > Math.abs(gs.dy),
        onPanResponderGrant: (e) => {
          measureCapsuleLeft();
          setIsPressingDock(true);
          animateDockCushion(true);
          Animated.parallel([
            Animated.spring(lensScaleX, {
              toValue: 1.15,
              stiffness: 380,
              damping: 17,
              useNativeDriver: USE_NATIVE_DRIVER,
            }),
            Animated.spring(lensScaleY, {
              toValue: 1.18,
              stiffness: 380,
              damping: 17,
              useNativeDriver: USE_NATIVE_DRIVER,
            }),
          ]).start();
          const { x, idx } = indexFromPageX(e.nativeEvent.pageX);
          slideX.setValue(x);
          setScrubIndex(idx);
        },
        onPanResponderMove: (e) => {
          const { x, idx } = indexFromPageX(e.nativeEvent.pageX);
          slideX.setValue(x);
          setScrubIndex((prev) => {
            if (prev !== idx) {
              hapticRef.current?.('light');
              return idx;
            }
            return prev;
          });
        },
        onPanResponderRelease: (e) => {
          const { idx } = indexFromPageX(e.nativeEvent.pageX);
          setIsPressingDock(false);
          setScrubIndex(null);
          animateDockCushion(false);

          const routes = routesRef.current;
          const targetRoute = routes[idx];
          const prevIdx = activeIdxRef.current;
          const dist = Math.abs(idx - prevIdx);
          animateToTab(idx, Math.max(1, dist), true);
          animateIconsForFocus(idx);

          if (targetRoute && idx !== prevIdx) {
            hapticRef.current?.('light');
            const emitFn = emitterRef.current?.emit
              ? emitterRef.current.emit.bind(emitterRef.current)
              : navigationRef.current?.emit?.bind(navigationRef.current);
            const event = emitFn?.({
              type: 'tabPress',
              target: targetRoute.key,
              canPreventDefault: true,
            });
            if (!event?.defaultPrevented) {
              prevIdxRef.current = idx;
              if (navigateToTabRef.current) {
                navigateToTabRef.current(targetRoute.key);
              } else {
                navigationRef.current?.navigate?.(targetRoute.name);
              }
            }
          }
        },
        onPanResponderTerminate: () => {
          setIsPressingDock(false);
          setScrubIndex(null);
          animateDockCushion(false);
          animateToTab(activeIdxRef.current, 1, true);
          animateIconsForFocus(activeIdxRef.current);
        },
      }),
    [
      animateDockCushion,
      animateIconsForFocus,
      animateToTab,
      indexFromPageX,
      lensScaleX,
      lensScaleY,
      measureCapsuleLeft,
      slideX,
    ]
  );

  const onCapsuleLayout = (e) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0 && Math.abs(w - capsuleW) > 1) {
      setCapsuleW(w);
      const nextSlot = (w - innerPad * 2) / count;
      slideX.setValue(activeVisibleIdx * nextSlot);
    }
    measureCapsuleLeft();
  };

  const isDark = theme.isDark !== false;
  const accent = theme.accent || '#0A84FF';
  const capsuleBg = isDark
    ? 'rgba(26, 26, 32, 0.78)'
    : 'rgba(255, 255, 255, 0.80)';
  const lensBg = isDark
    ? 'rgba(255, 255, 255, 0.14)'
    : withAlpha(accent, 0.13);
  const lensGlowBg = isDark
    ? 'rgba(255, 255, 255, 0.22)'
    : 'rgba(255, 255, 255, 0.88)';
  const lensBorder = isDark
    ? 'rgba(255, 255, 255, 0.24)'
    : withAlpha(accent, 0.26);
  const lensRimTop = isDark
    ? 'rgba(255, 255, 255, 0.50)'
    : 'rgba(255, 255, 255, 1)';
  const inactiveColor = isDark
    ? 'rgba(235, 235, 245, 0.58)'
    : 'rgba(60, 60, 67, 0.60)';

  const displayedActiveIdx = scrubIndex !== null ? scrubIndex : activeVisibleIdx;
  const capsuleHeight = ui.isSmall ? 60 : 64;
  const timerSlotIdx = visibleRoutes.findIndex((r) => r.name === 'timer');
  const menuRightOffset =
    slotW > 0 && timerSlotIdx >= 0
      ? Math.max(12, (count - 1 - timerSlotIdx) * slotW + 6)
      : 54;

  return (
    <View
      pointerEvents="box-none"
      style={[styles.dockOverlay, { paddingBottom: bottomPad }]}
    >
      {/* Full-screen smooth fading tap-outside catcher while clock menu is open */}
      {clockMenuMounted && (
        <Pressable
          onPress={() => closeClockMenu()}
          style={styles.menuBackdrop}
        >
          <Animated.View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFill,
              {
                backgroundColor: isDark ? 'rgba(0,0,0,0.34)' : 'rgba(0,0,0,0.18)',
                opacity: backdropAnim,
              },
            ]}
          />
        </Pressable>
      )}

      {/* Long-press Apple iOS 26 Liquid Glass Popover expanding directly out of the Timer tab */}
      {clockMenuMounted && (
        <Animated.View
          style={[
            styles.clockPopover,
            Platform.OS === 'web'
              ? {
                  backdropFilter: 'blur(34px) saturate(210%)',
                  WebkitBackdropFilter: 'blur(34px) saturate(210%)',
                  boxShadow: isDark
                    ? '0px 18px 44px rgba(0,0,0,0.62), inset 0px 1px 0px rgba(255,255,255,0.34)'
                    : '0px 14px 36px rgba(0,0,0,0.16), inset 0px 1px 0px rgba(255,255,255,1)',
                }
              : null,
            {
              bottom: bottomPad + capsuleHeight + 14,
              right: menuRightOffset,
              backgroundColor:
                Platform.OS === 'ios'
                  ? 'transparent'
                  : isDark
                    ? 'rgba(32, 32, 40, 0.72)'
                    : 'rgba(255, 255, 255, 0.78)',
              borderColor: isDark ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.88)',
              borderTopColor: isDark ? 'rgba(255,255,255,0.48)' : '#FFFFFF',
              opacity: menuAnim.interpolate({
                inputRange: [0, 0.25, 1],
                outputRange: [0, 0.85, 1],
                extrapolate: 'clamp',
              }),
              transform: [
                {
                  translateY: menuAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [34, 0],
                  }),
                },
                { scaleX: menuScaleX },
                { scaleY: menuScaleY },
              ],
            },
          ]}
        >
          {Platform.OS === 'ios' && (
            <BlurView
              tint={isDark ? 'systemMaterialDark' : 'systemMaterialLight'}
              intensity={82}
              style={StyleSheet.absoluteFill}
            />
          )}
          {/* Multi-stop refractive frosted glass body sheen */}
          <LinearGradient
            pointerEvents="none"
            colors={
              isDark
                ? ['rgba(255,255,255,0.18)', 'rgba(28,28,36,0.46)', 'rgba(0,0,0,0.22)']
                : ['rgba(255,255,255,0.94)', 'rgba(255,255,255,0.56)', 'rgba(242,242,247,0.68)']
            }
            locations={[0, 0.45, 1]}
            start={{ x: 0.1, y: 0 }}
            end={{ x: 0.9, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          {/* Subtle chromatic accent caustic wash */}
          <LinearGradient
            pointerEvents="none"
            colors={[withAlpha(accent, isDark ? 0.22 : 0.11), 'transparent']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          {/* Breathing liquid caustic shimmer overlay */}
          <Animated.View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFill,
              {
                opacity: popoverShimmer.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.12, 0.92],
                }),
              },
            ]}
          >
            <LinearGradient
              colors={[
                'transparent',
                withAlpha(accent, isDark ? 0.18 : 0.12),
                isDark ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.55)',
                'transparent',
              ]}
              locations={[0, 0.38, 0.68, 1]}
              start={{ x: 0, y: 1 }}
              end={{ x: 1, y: 0 }}
              style={StyleSheet.absoluteFill}
            />
          </Animated.View>
          {/* Diagonal optical highlight glint sweeping across the glass */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.popoverGlint,
              {
                opacity: popoverGlintOpacity,
                transform: [{ translateX: popoverGlintX }, { rotate: '20deg' }],
              },
            ]}
          >
            <LinearGradient
              colors={[
                'transparent',
                isDark ? 'rgba(255,255,255,0.38)' : 'rgba(255,255,255,0.92)',
                'transparent',
              ]}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={StyleSheet.absoluteFill}
            />
          </Animated.View>
          {/* Specular top-lip highlight */}
          <LinearGradient
            pointerEvents="none"
            colors={[
              'transparent',
              isDark ? 'rgba(255,255,255,0.62)' : '#FFFFFF',
              'transparent',
            ]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={styles.popoverSpecularTop}
          />
          <View style={styles.popoverInner}>
            {CLOCK_MODES.map((mode, mIdx) => {
              const selected = clockMode === mode.name;
              const itemAnim = popoverItemAnims[mIdx];
              return (
                <Animated.View
                  key={mode.name}
                  style={{
                    opacity: itemAnim,
                    transform: [
                      {
                        translateY: itemAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [14, 0],
                        }),
                      },
                      {
                        scale: itemAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [0.86, 1],
                        }),
                      },
                    ],
                  }}
                >
                  <Pressable
                    testID={`clock-mode-${mode.name}`}
                    onPress={() => selectClockMode(mode.name)}
                    style={({ pressed }) => [
                      styles.popoverPillRow,
                      {
                        backgroundColor: selected
                          ? withAlpha(accent, isDark ? 0.26 : 0.16)
                          : pressed
                            ? isDark
                              ? 'rgba(255,255,255,0.10)'
                              : 'rgba(0,0,0,0.06)'
                            : 'transparent',
                        borderColor: selected
                          ? withAlpha(accent, isDark ? 0.48 : 0.34)
                          : 'transparent',
                        borderTopColor: selected
                          ? 'rgba(255,255,255,0.42)'
                          : 'transparent',
                      },
                    ]}
                  >
                    <Ionicons
                      name={selected ? mode.icon : mode.iconOutline}
                      size={19}
                      color={selected ? accent : isDark ? '#FFFFFF' : '#000000'}
                    />
                    <Text
                      style={[
                        styles.popoverLabel,
                        {
                          color: selected ? accent : isDark ? '#FFFFFF' : '#000000',
                          fontFamily: selected ? 'Ubuntu_700Bold' : 'Ubuntu_500Medium',
                        },
                      ]}
                    >
                      {t(`tabs.${mode.name}`, mode.title)}
                    </Text>
                    {selected && (
                      <Ionicons name="checkmark-circle" size={18} color={accent} />
                    )}
                  </Pressable>
                </Animated.View>
              );
            })}
          </View>
          <Animated.Text
            style={[
              styles.popoverHint,
              {
                color: isDark ? 'rgba(235,235,245,0.52)' : 'rgba(60,60,67,0.56)',
                opacity: popoverItemAnims[CLOCK_MODES.length - 1],
              },
            ]}
          >
            Hold tab anytime to switch
          </Animated.Text>
        </Animated.View>
      )}
      {/* Subtle fading scrim so scrollable content glides softly beneath the floating glass pill */}
      <LinearGradient
        pointerEvents="none"
        colors={[
          'transparent',
          withAlpha(theme.bg || (isDark ? '#000000' : '#F2F2F7'), isDark ? 0.55 : 0.45),
          withAlpha(theme.bg || (isDark ? '#000000' : '#F2F2F7'), isDark ? 0.88 : 0.78),
        ]}
        locations={[0, 0.55, 1]}
        style={[
          styles.bottomFadeScrim,
          { height: capsuleHeight + bottomPad + 28 },
        ]}
      />

      <Animated.View
        ref={capsuleRef}
        onLayout={onCapsuleLayout}
        accessibilityRole="tablist"
        {...panResponder.panHandlers}
        style={[
          styles.capsule,
          Platform.OS === 'web'
            ? {
                backdropFilter: 'blur(34px) saturate(210%)',
                WebkitBackdropFilter: 'blur(34px) saturate(210%)',
                boxShadow: isDark
                  ? '0px 14px 36px rgba(0,0,0,0.58), inset 0px 1px 0px rgba(255,255,255,0.30)'
                  : '0px 12px 32px rgba(0,0,0,0.14), inset 0px 1px 0px rgba(255,255,255,1)',
              }
            : {
                shadowColor: '#000000',
                shadowOpacity: isDark ? 0.58 : 0.16,
              },
          {
            height: capsuleHeight,
            borderRadius: capsuleHeight / 2,
            backgroundColor: Platform.OS === 'ios' ? 'transparent' : capsuleBg,
            borderColor: isDark
              ? isPressingDock
                ? 'rgba(255, 255, 255, 0.30)'
                : 'rgba(255, 255, 255, 0.15)'
              : isPressingDock
                ? withAlpha(accent, 0.28)
                : 'rgba(255, 255, 255, 0.85)',
            borderTopColor: isDark
              ? 'rgba(255, 255, 255, 0.38)'
              : 'rgba(255, 255, 255, 1)',
            transform: [{ scale: capsuleScale }],
          },
        ]}
      >
        {Platform.OS === 'ios' && (
          <BlurView
            tint={isDark ? 'systemMaterialDark' : 'systemMaterialLight'}
            intensity={78}
            style={[StyleSheet.absoluteFill, { borderRadius: capsuleHeight / 2 }]}
          />
        )}
        <LinearGradient
          pointerEvents="none"
          colors={
            isDark
              ? ['rgba(255,255,255,0.12)', 'rgba(28,28,34,0.44)', 'rgba(0,0,0,0.18)']
              : ['rgba(255,255,255,0.88)', 'rgba(255,255,255,0.52)', 'rgba(242,242,247,0.62)']
          }
          start={{ x: 0.2, y: 0 }}
          end={{ x: 0.8, y: 1 }}
          style={[StyleSheet.absoluteFill, { borderRadius: capsuleHeight / 2 }]}
        />

        {/* Sliding & Stretching Mercury Liquid Glass Lens Droplet */}
        {slotW > 0 && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.slidingLens,
              {
                width: slotW,
                borderRadius: (capsuleHeight - 10) / 2,
                backgroundColor: lensBg,
                borderColor: lensBorder,
                borderTopColor: lensRimTop,
                transform: [
                  { translateX: slideX },
                  { scaleX: lensScaleX },
                  { scaleY: lensScaleY },
                ],
              },
            ]}
          >
            <LinearGradient
              pointerEvents="none"
              colors={[
                withAlpha(accent, isDark ? 0.22 : 0.10),
                'transparent',
              ]}
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <Animated.View
              style={[
                StyleSheet.absoluteFill,
                {
                  backgroundColor: lensGlowBg,
                  opacity: lensGlow.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, 0.36],
                  }),
                },
              ]}
            />
            <Animated.View
              style={[
                styles.glintSweep,
                {
                  opacity: glintOpacity,
                  transform: [{ translateX: glintX }, { rotate: '18deg' }],
                },
              ]}
            />
            <View
              style={[
                styles.lensSpecularLip,
                {
                  backgroundColor: isDark
                    ? 'rgba(255, 255, 255, 0.42)'
                    : 'rgba(255, 255, 255, 0.98)',
                },
              ]}
            />
          </Animated.View>
        )}

        {visibleRoutes.map((route, idx) => {
          const isTimerSlot = route.name === 'timer';
          const baseMeta = TAB_MAP[route.name];
          const meta = isTimerSlot ? CLOCK_MODE_MAP[clockMode] || baseMeta : baseMeta;
          const targetRouteObj = isTimerSlot
            ? state.routes.find((r) => r.name === clockMode) || route
            : route;
          const focused = displayedActiveIdx === idx;
          const descriptor = descriptors[targetRouteObj.key];
          const label = t(`tabs.${meta.name}`, meta.title);
          const tint = focused ? accent : inactiveColor;
          const scaleAnim = iconScaleAnims[idx] ?? new Animated.Value(1);
          const liftAnim = iconLiftAnims[idx] ?? new Animated.Value(0);

          const onPressIn = () => {
            setIsPressingDock(true);
            animateDockCushion(true);
            Animated.spring(scaleAnim, {
              toValue: 0.86,
              stiffness: 420,
              damping: 20,
              useNativeDriver: USE_NATIVE_DRIVER,
            }).start();
          };

          const onPressOut = () => {
            if (scrubIndex === null) {
              setIsPressingDock(false);
              animateDockCushion(false);
            }
            Animated.spring(scaleAnim, {
              toValue: focused ? 1.08 : 1,
              stiffness: 340,
              damping: 13,
              useNativeDriver: USE_NATIVE_DRIVER,
            }).start();
          };

          const onPress = () => {
            haptic('light');
            const emitFn = emitter?.emit
              ? emitter.emit.bind(emitter)
              : navigation?.emit?.bind(navigation);
            const event = emitFn?.({
              type: 'tabPress',
              target: targetRouteObj.key,
              canPreventDefault: true,
            });
            if (activeVisibleIdx !== idx && !event?.defaultPrevented) {
              if (navigateToTab) {
                navigateToTab(targetRouteObj.key);
              } else {
                navigation?.navigate?.(targetRouteObj.name);
              }
            } else if (activeVisibleIdx === idx) {
              animateIconsForFocus(idx);
              triggerGlint();
            }
          };

          const onLongPress = () => {
            if (isTimerSlot) {
              openClockMenu();
              return;
            }
            const emitFn = emitter?.emit
              ? emitter.emit.bind(emitter)
              : navigation?.emit?.bind(navigation);
            emitFn?.({
              type: 'tabLongPress',
              target: targetRouteObj.key,
            });
          };

          return (
            <Pressable
              key={route.key}
              testID={`tab-${route.name}`}
              accessibilityRole="tab"
              accessibilityState={activeVisibleIdx === idx ? { selected: true } : {}}
              accessibilityLabel={descriptor?.options?.tabBarAccessibilityLabel ?? label}
              delayLongPress={isTimerSlot ? 260 : 500}
              onPressIn={onPressIn}
              onPressOut={onPressOut}
              onPress={onPress}
              onLongPress={onLongPress}
              style={styles.tabSlot}
            >
              <Animated.View
                style={[
                  styles.tabContent,
                  {
                    transform: [{ translateY: liftAnim }, { scale: scaleAnim }],
                  },
                ]}
              >
                <Ionicons
                  name={focused ? meta.icon : meta.iconOutline}
                  size={ui.isSmall ? 20 : 21}
                  color={tint}
                />
                <Text
                  allowFontScaling={false}
                  numberOfLines={1}
                  style={[
                    styles.label,
                    {
                      color: tint,
                      fontFamily: focused ? 'Ubuntu_700Bold' : 'Ubuntu_500Medium',
                    },
                  ]}
                >
                  {label}
                </Text>
                {/* Subtle Apple-style line indicator below Timer tab showing it can be long-pressed */}
                {isTimerSlot && (
                  <View
                    style={[
                      styles.holdIndicatorLine,
                      {
                        backgroundColor: focused ? accent : inactiveColor,
                        opacity: focused ? 0.9 : 0.5,
                      },
                    ]}
                  />
                )}
              </Animated.View>
            </Pressable>
          );
        })}
      </Animated.View>
    </View>
  );
}

export default function TabsLayout() {
  const { theme } = useAlarmStore();
  const { t } = useTranslation();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        lazy: true,
        freezeOnBlur: true,
        animation: 'fade',
        sceneStyle: { backgroundColor: theme.bg },
        tabBarHideOnKeyboard: true,
      }}
      tabBar={(props) => <AppleLiquidTabBar {...props} />}
    >
      {VISIBLE_TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: t(`tabs.${tab.name}`, tab.title),
            tabBarButtonTestID: `tab-${tab.name}`,
          }}
        />
      ))}
      <Tabs.Screen name="stopwatch" options={{ href: null }} />
      <Tabs.Screen name="world" options={{ href: null }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  dockOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 14,
    zIndex: 50,
  },
  menuBackdrop: {
    position: 'absolute',
    left: -20,
    right: -20,
    bottom: 0,
    height: 1200,
    zIndex: 55,
  },
  clockPopover: {
    position: 'absolute',
    minWidth: 192,
    borderRadius: 28,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    borderTopWidth: 1,
    overflow: 'hidden',
    zIndex: 60,
    shadowColor: '#000000',
    shadowOpacity: 0.48,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: 12 },
    elevation: 20,
  },
  popoverGlint: {
    position: 'absolute',
    top: -40,
    bottom: -40,
    width: 64,
    zIndex: 1,
  },
  popoverSpecularTop: {
    position: 'absolute',
    top: 0,
    left: 22,
    right: 22,
    height: 1.5,
    zIndex: 2,
  },
  popoverInner: {
    padding: 7,
    gap: 4,
  },
  popoverPillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    borderTopWidth: 1,
  },
  popoverLabel: {
    flex: 1,
    fontSize: 15,
    letterSpacing: -0.15,
  },
  popoverHint: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 10.5,
    textAlign: 'center',
    paddingBottom: 9,
    paddingTop: 1,
  },
  holdIndicatorLine: {
    width: 16,
    height: 2,
    borderRadius: 999,
    marginTop: 1,
  },
  bottomFadeScrim: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  capsule: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 5,
    maxWidth: 460,
    width: '100%',
    alignSelf: 'center',
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    borderTopWidth: 1,
    elevation: 16,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    overflow: 'hidden',
  },
  slidingLens: {
    position: 'absolute',
    top: 5,
    bottom: 5,
    left: 5,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    borderTopWidth: 1,
    overflow: 'hidden',
  },
  glintSweep: {
    position: 'absolute',
    top: -12,
    bottom: -12,
    width: 26,
    backgroundColor: 'rgba(255, 255, 255, 0.42)',
  },
  lensSpecularLip: {
    position: 'absolute',
    top: 1,
    left: 16,
    right: 16,
    height: 1.5,
    borderRadius: 1,
  },
  tabSlot: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 0,
    zIndex: 1,
  },
  tabContent: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2.5,
  },
  label: {
    fontSize: 10,
    lineHeight: 12,
    letterSpacing: 0.1,
    includeFontPadding: false,
  },
});
