import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { captureException } from '../services/telemetry';

const FALLBACK_THEME = {
  bg: '#13161E',
  card: '#1D222E',
  cardBorder: 'rgba(214,224,245,0.08)',
  text: '#E4E8F0',
  textSecondary: '#9BA5B8',
  textMuted: '#667085',
  textOnAccent: '#0F1420',
  accent: '#7DA4E8',
  danger: '#D4848B',
};

const toSoftDanger = (color) =>
  typeof color === 'string' && /^#[0-9A-Fa-f]{6}$/.test(color)
    ? `${color}1A`
    : 'rgba(239,68,68,0.14)';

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
    const isDev = typeof __DEV__ !== 'undefined' && __DEV__;
    const stackText = errorInfo?.componentStack?.trim() || error?.stack?.trim();

    return (
      <View
        style={[styles.container, { backgroundColor: t.bg }]}
        accessibilityRole="alert"
      >
        <View
          style={[
            styles.errorCard,
            { backgroundColor: t.card, borderColor: t.cardBorder },
          ]}
        >
          <View
            style={[
              styles.iconBadge,
              { backgroundColor: toSoftDanger(t.danger), borderColor: t.cardBorder },
            ]}
          >
            <Ionicons name="alert-circle-outline" size={30} color={t.danger} />
          </View>

          <Text style={[styles.title, { color: t.text }]}>Something went wrong</Text>
          <Text style={[styles.message, { color: t.textSecondary }]}>
            {error?.message || 'An unexpected error occurred while rendering this screen.'}
          </Text>

          <Pressable
            onPress={this.handleRetry}
            accessibilityRole="button"
            accessibilityLabel="Try again"
            style={({ pressed }) => [
              styles.retryBtn,
              {
                backgroundColor: t.accent,
                transform: [{ scale: pressed ? 0.97 : 1 }],
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <Ionicons name="refresh" size={16} color={t.textOnAccent || '#0F1420'} />
            <Text style={[styles.retryBtnText, { color: t.textOnAccent || '#0F1420' }]}>Try Again</Text>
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
                    { backgroundColor: t.bg, borderColor: t.cardBorder },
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
    padding: 24,
  },
  errorCard: {
    width: '100%',
    maxWidth: 340,
    borderRadius: 20,
    paddingHorizontal: 24,
    paddingVertical: 28,
    alignItems: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
  iconBadge: {
    width: 60,
    height: 60,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 19,
    marginBottom: 8,
    textAlign: 'center',
  },
  message: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 13.5,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 22,
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 28,
    paddingVertical: 13,
    borderRadius: 999,
    minWidth: 160,
  },
  retryBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
    color: '#FFFFFF',
  },
  devSection: {
    width: '100%',
    marginTop: 16,
    alignItems: 'center',
  },
  detailsToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
  },
  detailsToggleText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 12,
  },
  stackBox: {
    width: '100%',
    maxHeight: 140,
    marginTop: 8,
    padding: 10,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
  },
  stackText: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 10.5,
    lineHeight: 15,
  },
});