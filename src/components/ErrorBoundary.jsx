import React from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { LiquidGlass, isLightSurface, withAlpha } from './LiquidGlass';
import { captureException } from '../services/telemetry';

const FALLBACK_THEME = {
  bg: '#0B0E17',
  card: '#141A29',
  cardBorder: 'rgba(148,174,232,0.14)',
  text: '#F1F5FC',
  textSecondary: '#9FB0CC',
  textMuted: '#64748E',
  accent: '#5B8DEF',
  accentGradEnd: '#8B7EF8',
  danger: '#F06A7E',
};

const toSoftDanger = (color) =>
  withAlpha(color, 0.16, 'rgba(240,106,126,0.16)');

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

    const retryShadowStyle =
      Platform.OS === 'web'
        ? {
            boxShadow: `0px 6px 18px ${withAlpha(t.accent, isLight ? 0.28 : 0.42)}`,
          }
        : {
            shadowColor: t.accent,
            shadowOpacity: isLight ? 0.26 : 0.46,
            shadowRadius: 14,
            shadowOffset: { width: 0, height: 6 },
            elevation: 6,
          };

    return (
      <View
        style={[styles.container, { backgroundColor: t.bg }]}
        accessibilityRole="alert"
      >
        {/* Soft atmospheric background orbs for glass depth */}
        <View
          pointerEvents="none"
          style={[
            styles.bgOrbTop,
            {
              backgroundColor: t.danger,
              opacity: isLight ? 0.08 : 0.14,
            },
          ]}
        />
        <View
          pointerEvents="none"
          style={[
            styles.bgOrbBottom,
            {
              backgroundColor: t.accent,
              opacity: isLight ? 0.08 : 0.14,
            },
          ]}
        />

        <LiquidGlass
          tint={t.card}
          intensity="elevated"
          radius={26}
          accentColor={t.danger}
          borderColor={
            isLight
              ? 'rgba(255,255,255,0.88)'
              : withAlpha(t.danger, 0.26, t.cardBorder)
          }
          style={styles.cardWrap}
          contentStyle={styles.errorCard}
        >
          {/* Crisp top specular rim accent */}
          <LinearGradient
            pointerEvents="none"
            colors={[
              'transparent',
              isLight
                ? 'rgba(255,255,255,1)'
                : 'rgba(255,244,248,0.68)',
              withAlpha(t.danger, isLight ? 0.3 : 0.46),
              isLight
                ? 'rgba(255,255,255,1)'
                : 'rgba(255,244,248,0.68)',
              'transparent',
            ]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={styles.specularRim}
          />

          {/* Soft overhead caustic glow */}
          <LinearGradient
            pointerEvents="none"
            colors={[
              withAlpha(t.danger, isLight ? 0.09 : 0.14),
              'rgba(255,255,255,0.00)',
            ]}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={styles.cardCaustic}
          />

          {/* Frosted glass icon badge */}
          <View
            style={[
              styles.iconBadge,
              {
                backgroundColor: toSoftDanger(t.danger),
                borderColor: isLight
                  ? 'rgba(255,255,255,0.86)'
                  : withAlpha(t.danger, 0.36, t.cardBorder),
              },
            ]}
          >
            <LinearGradient
              pointerEvents="none"
              colors={[
                isLight ? 'rgba(255,255,255,0.68)' : 'rgba(255,255,255,0.22)',
                'rgba(255,255,255,0)',
              ]}
              start={{ x: 0.2, y: 0 }}
              end={{ x: 0.8, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <Ionicons name="alert-circle-outline" size={30} color={t.danger} />
          </View>

          <Text style={[styles.title, { color: t.text }]}>Something went wrong</Text>
          <Text style={[styles.message, { color: t.textSecondary }]}>
            {error?.message || 'An unexpected error occurred while rendering this screen.'}
          </Text>

          {/* Crisp luminous Liquid Glass pill retry button */}
          <Pressable
            onPress={this.handleRetry}
            accessibilityRole="button"
            accessibilityLabel="Try again"
            style={({ pressed }) => [
              styles.retryBtnOuter,
              retryShadowStyle,
              {
                transform: [{ scale: pressed ? 0.965 : 1 }],
                opacity: pressed ? 0.9 : 1,
              },
            ]}
          >
            <View style={styles.retryBtn}>
              <LinearGradient
                pointerEvents="none"
                colors={[t.accent, accentEnd]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <LinearGradient
                pointerEvents="none"
                colors={[
                  'rgba(255,255,255,0.34)',
                  'rgba(255,255,255,0.06)',
                  'rgba(255,255,255,0)',
                ]}
                start={{ x: 0.2, y: 0 }}
                end={{ x: 0.65, y: 0.95 }}
                style={StyleSheet.absoluteFill}
              />
              <LinearGradient
                pointerEvents="none"
                colors={['transparent', 'rgba(255,255,255,0.72)', 'transparent']}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={styles.retrySpecularTop}
              />
              <Ionicons name="refresh" size={16} color="#FFFFFF" />
              <Text style={styles.retryBtnText}>Try Again</Text>
            </View>
          </Pressable>

          {isDev && !!stackText && (
            <View style={styles.devSection}>
              <Pressable
                onPress={this.toggleDetails}
                hitSlop={8}
                style={({ pressed }) => [
                  styles.detailsToggle,
                  { opacity: pressed ? 0.55 : 0.85 },
                ]}
              >
                <Text style={[styles.detailsToggleText, { color: t.textMuted }]}>
                  {showDetails ? 'Hide details' : 'Show details'}
                </Text>
                <Ionicons
                  name={showDetails ? 'chevron-up' : 'chevron-down'}
                  size={14}
                  color={t.textMuted}
                />
              </Pressable>

              {showDetails && (
                <ScrollView
                  style={[
                    styles.stackBox,
                    {
                      backgroundColor: withAlpha(t.bg, isLight ? 0.62 : 0.52),
                      borderColor: isLight
                        ? 'rgba(15,23,42,0.09)'
                        : 'rgba(218,232,255,0.14)',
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
        </LiquidGlass>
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
    padding: 24,
    overflow: 'hidden',
  },
  bgOrbTop: {
    position: 'absolute',
    top: '18%',
    left: -60,
    width: 240,
    height: 240,
    borderRadius: 120,
  },
  bgOrbBottom: {
    position: 'absolute',
    bottom: '16%',
    right: -70,
    width: 260,
    height: 260,
    borderRadius: 130,
  },
  cardWrap: {
    width: '100%',
    maxWidth: 344,
  },
  errorCard: {
    paddingHorizontal: 26,
    paddingVertical: 30,
    alignItems: 'center',
  },
  specularRim: {
    position: 'absolute',
    top: 0,
    left: 18,
    right: 18,
    height: 1.5,
  },
  cardCaustic: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 120,
  },
  iconBadge: {
    width: 64,
    height: 64,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
    overflow: 'hidden',
  },
  title: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 19.5,
    marginBottom: 8,
    textAlign: 'center',
    letterSpacing: -0.2,
  },
  message: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13.5,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  retryBtnOuter: {
    borderRadius: 999,
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 30,
    paddingVertical: 13,
    borderRadius: 999,
    minWidth: 168,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    overflow: 'hidden',
  },
  retrySpecularTop: {
    position: 'absolute',
    top: 0,
    left: 20,
    right: 20,
    height: 1.2,
  },
  retryBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
    color: '#FFFFFF',
    letterSpacing: 0.15,
  },
  devSection: {
    width: '100%',
    marginTop: 18,
    alignItems: 'center',
  },
  detailsToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 5,
    paddingHorizontal: 10,
  },
  detailsToggleText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
  },
  stackBox: {
    width: '100%',
    maxHeight: 140,
    marginTop: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  stackText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 10.5,
    lineHeight: 15,
  },
});
