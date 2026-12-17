import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../theme/colors';
import { FONT_ALIASES } from '../theme/typography';

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
}

/**
 * Catches render and lifecycle errors so a broken subtree shows a recovery
 * screen instead of a blank app.
 *
 * Only a boolean is kept in state - never props, user data or tokens - and the
 * log line carries the error message only. Authentication state lives in the
 * providers above this boundary and survives a retry.
 */
export class ErrorBoundary extends React.Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    // Name only: a message can accidentally embed user data, a token or a
    // request body, so it is never logged.
    console.error('Unhandled UI error:', error?.name || 'Error');
  }

  retry = (): void => {
    this.setState({ hasError: false });
  };

  render(): React.ReactNode {
    if (!this.state.hasError) return this.props.children;
    return (
      <SafeAreaView style={s.safe}>
        <View style={s.card} accessibilityRole="alert">
          <Text style={s.title}>Something went wrong.</Text>
          <Text style={s.copy}>
            True Diet hit an unexpected problem. Your account and saved data are safe.
          </Text>
          <Pressable
            style={({ pressed }) => [s.cta, pressed && s.pressed]}
            onPress={this.retry}
            accessibilityRole="button"
            accessibilityLabel="Try again"
          >
            <Text style={s.ctaText}>Try again</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }
}

const s = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.softBlue,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
  },
  title: {
    fontFamily: FONT_ALIASES.pliant[700],
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
  },
  copy: {
    fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400',
    fontSize: 13,
    lineHeight: 20,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 8,
  },
  cta: {
    minHeight: 48,
    minWidth: 160,
    borderRadius: 16,
    backgroundColor: colors.deepTeal,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    marginTop: 20,
  },
  pressed: { opacity: 0.85 },
  ctaText: { fontFamily: FONT_ALIASES.sofia[700], fontSize: 15, fontWeight: '700', color: '#fff' },
});
