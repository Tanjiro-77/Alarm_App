import React from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { isLightSurface, withAlpha } from './LiquidGlass';
import { captureException } from '../services/telemetry';

const FALLBACK_THEME = {
  isDark: true,
  bg: '#000000',
  card: '#1C1C1E',
  cardElevated: '#2C2C2E',
  cardBorder: 'rgba(255,255,255,0.095)',
  surfaceSunken: '#0C0C0E',
  text: '#FAFAF9',
  textSecondary: '#B4B4BF',
  textMuted: '#72727F',
  textOnAccent: '#FFFFFF',
  accent: '#0A84FF',
  accentGradEnd: '#64D2FF',
  danger: '#FF453A',
};

const MONO_FONT = Platform.select({
  ios: 'Menlo',
  android: 'monospace',
  default: 'monospace',
});

export class ErrorBoundary extends React.Component {
  state = {
    hasError: false,
    error: null,
    errorInfo: null,
    showDetails: false,
  };

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught:', error, errorInfo);
    try {
      captureException?.(error, { componentStack: errorInfo?.componentStack });
    } catch {
      // Never let telemetry failures break the fallback UI
    }
    this.setState({ errorInfo });
    this.props.onError?.(error, errorInfo);
  }

  handleRetry = () => {
    this.props.onReset?.();
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
      showDetails: false,
    });
  };

  toggleDetails = () => {
    this.setState((prev) => ({ showDetails: !prev.showDetails }));
  };

  render() {
    const { hasError, error, errorInfo, showDetails } = this.state;
    const { children, fallback, theme } = this.props;

    if (!hasError) {
      return children;
    }

    if (typeof fallback === 'function') {
      return fallback({ error, errorInfo, reset: this.handleRetry });
    }
    if (fallback) {
      return fallback;
    }

    const t = { ...FALLBACK_THEME, ...(theme || {}) };
    const isLight =
      typeof t.isDark === 'boolean'
        ? !t.isDark
        : isLightSurface(t.card || t.bg);
    const isDev = typeof __DEV__ !== 'undefined' && __DEV__;
    const stackText = errorInfo?.componentStack?.trim() || error?.stack?.trim();
    const accentEnd = t.accentGradEnd || t.accent;
    const onAccent = t.textOnAccent || (isLightSurface(t.accent) ? '#000000' : '#FFFFFF');
    const borderCol =
      t.cardBorder || (isLight ? 'rgba(60, 60, 67, 0.12)' : 'rgba(255,255,255,0.095)');
    const wellBg =
      t.surfaceSunken || (isLight ? 'rgba(118,118,128,0.12)' : '#0C0C0E');
    const tickCol = withAlpha(t.danger, isLight ? 0.72 : 0.85);

    return (
      <View
        style={[styles.container, { backgroundColor: t.bg }]}
        accessibilityRole="alert"
      >
        <View
          style={[
            styles.card,
            {
              backgroundColor: isLight ? '#FFFFFF' : t.card,
              borderColor: borderCol,
            },
          ]}
        >
          {/* Top fault signal rail */}
          <LinearGradient
            pointerEvents="none"
            colors={[t.danger, '#FF7A59']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.topRail}
          />

          {/* Diagnostic telemetry header */}
          <View style={styles.headerStrip}>
            <View style={styles.eyebrowRow}>
              <View style={[styles.ledDot, { backgroundColor: t.danger }]} />
              <Text style={[styles.eyebrowText, { color: t.danger }]}>
                ERR · SYSTEM FAULT
              </Text>
            </View>
            <Text style={[styles.codeTag, { color: t.textMuted }]}>01</Text>
          </View>

          <View style={[styles.divider, { backgroundColor: borderCol }]} />

          {/* Corner-ticked error emblem */}
          <View
            style={[
              styles.emblemFrame,
              {
                backgroundColor: withAlpha(t.danger, isLight ? 0.09 : 0.14),
                borderColor: withAlpha(t.danger, isLight ? 0.28 : 0.36),
              },
            ]}
          >
            <View pointerEvents="none" style={[styles.tick, styles.tickTL, { borderColor: tickCol }]} />
            <View pointerEvents="none" style={[styles.tick, styles.tickTR, { borderColor: tickCol }]} />
            <View pointerEvents="none" style={[styles.tick, styles.tickBL, { borderColor: tickCol }]} />
            <View pointerEvents="none" style={[styles.tick, styles.tickBR, { borderColor: tickCol }]} />
            <Ionicons name="warning-outline" size={26} color={t.danger} />
          </View>

          <Text style={[styles.title, { color: t.text }]}>Something went wrong</Text>

          {/* Monospace diagnostic message box */}
          <View
            style={[
              styles.diagBox,
              {
                backgroundColor: wellBg,
                borderColor: borderCol,
              },
            ]}
          >
            <View style={[styles.diagRail, { backgroundColor: t.danger }]} />
            <Text style={[styles.message, { color: t.textSecondary }]}>
              {error?.message || 'An unexpected error occurred while rendering this screen.'}
            </Text>
          </View>

          {/* Tactile hardware retry button */}
          <Pressable
            onPress={this.handleRetry}
            accessibilityRole="button"
            accessibilityLabel="Try again"
            style={({ pressed }) => [
              styles.retryBtnOuter,
              {
                transform: [{ scale: pressed ? 0.97 : 1 }],
                opacity: pressed ? 0.88 : 1,
              },
            ]}
          >
            <LinearGradient
              colors={[t.accent, accentEnd]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.retryBtn}
            >
              <View
                pointerEvents="none"
                style={[styles.retryHighlight, { backgroundColor: 'rgba(255,255,255,0.28)' }]}
              />
              <Ionicons name="refresh" size={16} color={onAccent} />
              <Text style={[styles.retryBtnText, { color: onAccent }]}>Try Again</Text>
            </LinearGradient>
          </Pressable>

          {isDev && !!stackText && (
            <View style={styles.devSection}>
              <Pressable
                onPress={this.toggleDetails}
                hitSlop={8}
                style={({ pressed }) => [
                  styles.detailsToggle,
                  {
                    backgroundColor: wellBg,
                    borderColor: borderCol,
                    opacity: pressed ? 0.65 : 1,
                  },
                ]}
              >
                <Text style={[styles.detailsToggleText, { color: t.textMuted }]}>
                  {showDetails ? 'Hide details' : 'Show details'}
                </Text>
                <Ionicons
                  name={showDetails ? 'chevron-up' : 'chevron-down'}
                  size={13}
                  color={t.textMuted}
                />
              </Pressable>

              {showDetails && (
                <ScrollView
                  style={[
                    styles.stackBox,
                    {
                      backgroundColor: wellBg,
                      borderColor: borderCol,
                    },
                  ]}
                  showsVerticalScrollIndicator={false}
                >
                  <Text style={[styles.stackText, { color: t.textMuted }]}>
                    {stackText}
                  </Text>
                </ScrollView>
              )}
            </View>
          )}
        </View>
      </View>
    );
  }
}

export function withErrorBoundary(Component, boundaryProps = {}) {
  function WithErrorBoundary(props) {
    return (
      <ErrorBoundary {...boundaryProps}>
        <Component {...props} />
      </ErrorBoundary>
    );
  }

  WithErrorBoundary.displayName = `withErrorBoundary(${
    Component.displayName || Component.name || 'Component'
  })`;

  return WithErrorBoundary;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 22,
    paddingTop: 18,
    paddingBottom: 24,
    overflow: 'hidden',
    position: 'relative',
  },
  topRail: {
    width: 0,
    height: 0,
    opacity: 0,
    borderWidth: 0,
  },
  headerStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  ledDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  eyebrowText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  codeTag: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10,
    letterSpacing: 1.2,
    fontVariant: ['tabular-nums'],
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginTop: 12,
    marginBottom: 20,
  },
  emblemFrame: {
    width: 58,
    height: 58,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 16,
    position: 'relative',
  },
  tick: {
    width: 0,
    height: 0,
    opacity: 0,
    borderWidth: 0,
  },
  tickTL: {
    width: 0,
    height: 0,
    opacity: 0,
    borderWidth: 0,
  },
  tickTR: {
    width: 0,
    height: 0,
    opacity: 0,
    borderWidth: 0,
  },
  tickBL: {
    width: 0,
    height: 0,
    opacity: 0,
    borderWidth: 0,
  },
  tickBR: {
    width: 0,
    height: 0,
    opacity: 0,
    borderWidth: 0,
  },
  title: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 20,
    marginBottom: 12,
    textAlign: 'center',
    letterSpacing: -0.5,
  },
  diagBox: {
    width: '100%',
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    paddingLeft: 14,
    paddingRight: 12,
    paddingVertical: 12,
    marginBottom: 20,
    overflow: 'hidden',
    position: 'relative',
  },
  diagRail: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 3,
  },
  message: {
    fontFamily: MONO_FONT,
    fontSize: 12,
    lineHeight: 18,
  },
  retryBtnOuter: {
    width: '100%',
    borderRadius: 18,
    overflow: 'hidden',
  },
  retryBtn: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 18,
    position: 'relative',
  },
  retryHighlight: {
    position: 'absolute',
    top: 0,
    left: 14,
    right: 14,
    height: 1,
  },
  retryBtnText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 12.5,
    letterSpacing: 1.0,
    textTransform: 'uppercase',
  },
  devSection: {
    width: '100%',
    marginTop: 14,
    alignItems: 'center',
  },
  detailsToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  detailsToggleText: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 10.5,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  stackBox: {
    width: '100%',
    maxHeight: 144,
    marginTop: 10,
    padding: 12,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
  },
  stackText: {
    fontFamily: MONO_FONT,
    fontSize: 10.5,
    lineHeight: 15,
  },
});
