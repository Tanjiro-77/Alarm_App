import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { captureException } from '../services/telemetry';

export class ErrorBoundary extends React.Component {
  state = { hasError: false, error: null, errorInfo: null };

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught:', error, errorInfo);
    captureException(error, { componentStack: errorInfo?.componentStack });
    this.setState({ errorInfo });
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
  };

  render() {
    const theme = this.props.theme || {};
    const { hasError, error } = this.state;

    if (hasError) {
      return (
        <View style={[styles.container, { backgroundColor: theme?.bg || '#090B10' }]}>
          <View style={styles.errorCard}>
            <Ionicons name="alert-circle-outline" size={48} color={theme?.danger || '#EF4444'} />
            <Text style={[styles.title, { color: theme?.text || '#FFFFFF' }]}>Something went wrong</Text>
            <Text style={[styles.message, { color: theme?.textSecondary || '#94A3B8' }]}>
              {error?.message || 'An unexpected error occurred'}
            </Text>
            <Pressable
              onPress={this.handleRetry}
              style={[styles.retryBtn, { backgroundColor: theme?.accent || '#FF3B5C' }]}
            >
              <Text style={styles.retryBtnText}>Try Again</Text>
            </Pressable>
          </View>
        </View>
      );
    }

    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  errorCard: {
    backgroundColor: '#151924',
    borderRadius: 20,
    padding: 32,
    alignItems: 'center',
    maxWidth: 320,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  title: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 20,
    marginTop: 16,
    marginBottom: 8,
    textAlign: 'center',
  },
  message: {
    fontFamily: 'Ubuntu_400Regular',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  retryBtn: {
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 12,
  },
  retryBtnText: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 15,
    color: '#FFFFFF',
  },
});

export function withErrorBoundary(Component) {
  return function WithErrorBoundary(props) {
    return (
      <ErrorBoundary>
        <Component {...props} />
      </ErrorBoundary>
    );
  };
}