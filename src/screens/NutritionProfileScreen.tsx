import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { CONTENT_MAX_WIDTH } from '../theme/layout';
import { BookOpen, ChevronRight, HeartPulse, Leaf, Target } from 'lucide-react-native';
import { useOnboarding } from '../context/OnboardingContext';
import { useAuth } from '../context/AuthContext';
import { loadProfile, ProfileRecord } from '../lib/profile';
import { friendlyAuthError } from '../lib/auth-errors';
import { colors } from '../theme/colors';
import { useLayoutMetrics } from '../theme/responsive';
import { spacing } from '../theme/tokens';
import { FONT_ALIASES } from '../theme/typography';

type DisplayValues = {
  goal: string;
  dietaryPreferences: string[];
  allergies: string[];
};

function contextValues(data: {
  goal: string;
  dietaryPreferences: string[];
  allergies: string[];
}): DisplayValues {
  return {
    goal: data.goal,
    dietaryPreferences: data.dietaryPreferences,
    allergies: data.allergies,
  };
}

function valuesFromProfile(profile: ProfileRecord | null): DisplayValues | null {
  if (!profile) return null;
  const strings = (value: unknown): string[] =>
    Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string' && item.trim().length > 0) : [];
  return {
    goal: typeof profile.goal === 'string' ? profile.goal : '',
    dietaryPreferences: strings(profile.dietaryPreferences),
    allergies: strings(profile.allergies),
  };
}

/** Decorative icons must not add noise to the screen-reader tree. */
function Decorative({ children }: { children: React.ReactNode }) {
  return (
    <View importantForAccessibility="no-hide-descendants" aria-hidden={true}>
      {children}
    </View>
  );
}

function SummaryRow({ icon: Icon, label, value }: { icon: any; label: string; value: string }) {
  return (
    <View style={s.summary} accessible accessibilityLabel={`${label}: ${value || 'Not selected'}`}>
      <Decorative>
        <Icon size={20} color={colors.green} />
      </Decorative>
      <View style={s.summaryBody}>
        <Text style={s.small}>{label}</Text>
        <Text style={s.value}>{value || 'Not selected'}</Text>
      </View>
    </View>
  );
}

const RECOMMENDATIONS = [
  ['Understanding food labels', 'LabelReading'],
  ['Evidence behind nutrition claims', 'Myths'],
  ['Mindful eating tools', 'Tools'],
] as const;

export default function NutritionProfileScreen({ navigation }: { navigation: any }) {
  const { data, updateData, hydrated: onboardingHydrated } = useOnboarding();
  const { user, isLoading: authLoading } = useAuth();
  const [hydrating, setHydrating] = useState(true);
  const [loadError, setLoadError] = useState('');
  // Authenticated users only ever see server-confirmed values. Local onboarding
  // context is used only when there is no signed-in user to own the data.
  const [values, setValues] = useState<DisplayValues | null>(null);
  const { contentWidth, horizontalPadding } = useLayoutMetrics();

  const loadBusyRef = useRef(false);
  const mountedRef = useRef(true);
  const dataRef = useRef(data);
  dataRef.current = data;
  const updateDataRef = useRef(updateData);
  updateDataRef.current = updateData;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  /**
   * Always hydrate from the authenticated user's saved profile on focus.
   * Onboarding context remains a fallback only when the server has no profile.
   */
  const runLoad = useCallback(
    async (isActive: () => boolean) => {
      if (loadBusyRef.current || authLoading || !onboardingHydrated) return;
      if (!user) {
        if (isActive()) {
          setValues(contextValues(dataRef.current));
          setHydrating(false);
        }
        return;
      }

      loadBusyRef.current = true;
      if (isActive()) {
        setHydrating(true);
        setLoadError('');
      }

      try {
        const res = await loadProfile();
        if (!isActive()) return;

        if (res?.user?.id && user.id && res.user.id !== user.id) {
          setValues(null);
          setLoadError('We could not confirm this profile belongs to your account. Please try again.');
          return;
        }

        const fromServer = valuesFromProfile(res?.profile ?? null);
        if (fromServer) {
          setValues(fromServer);
          updateDataRef.current(fromServer);
        } else {
          setValues({ goal: '', dietaryPreferences: [], allergies: [] });
        }
      } catch (e: any) {
        if (isActive()) {
          const message =
            e?.status === 401 || e?.status === 403
              ? 'Your session expired — sign in again to load your profile.'
              : friendlyAuthError(e?.message) || 'We could not load your profile. Check your connection and try again.';
          setLoadError(message);
        }
      } finally {
        loadBusyRef.current = false;
        if (isActive()) setHydrating(false);
      }
    },
    [authLoading, onboardingHydrated, user?.id]
  );

  useFocusEffect(
    useCallback(() => {
      let active = true;
      void runLoad(() => active && mountedRef.current);
      return () => {
        active = false;
      };
    }, [runLoad])
  );

  const retryLoad = () => {
    void runLoad(() => mountedRef.current);
  };

  return (
    <SafeAreaView style={s.safe}>
      <View style={[s.phone, { maxWidth: contentWidth }]}>
        <Image
          source={require('../../assets/truediet-logo.png')}
          style={s.logo}
          resizeMode="contain"
          accessible
          accessibilityRole="image"
          accessibilityLabel="True Diet"
        />
        <ScrollView contentContainerStyle={[s.wrap, { paddingHorizontal: horizontalPadding }]} showsVerticalScrollIndicator={false}>
          <Text style={s.eyebrow} accessibilityRole="header">PERSONALIZED EDUCATION</Text>
          <Text style={s.title} accessibilityRole="header">A clearer path starts here.</Text>
          <Text style={s.copy}>
            Your profile guides the education and practical tools True Diet highlights for you.
          </Text>
          {hydrating ? (
            <Text style={s.status} accessibilityLiveRegion="polite">Loading your profile…</Text>
          ) : null}
          {loadError ? (
            <View style={s.errorBox} accessible accessibilityRole="alert">
              <Text style={s.errorText}>{loadError}</Text>
              <Pressable
                onPress={retryLoad}
                hitSlop={8}
                style={s.retry}
                accessibilityRole="button"
                accessibilityLabel="Try again"
              >
                <Text style={s.retryText}>Try again</Text>
              </Pressable>
            </View>
          ) : null}
          {values ? (
            <>
              <SummaryRow icon={Target} label="Your focus" value={values.goal} />
              <SummaryRow
                icon={Leaf}
                label="Dietary preferences"
                value={values.dietaryPreferences.join(', ')}
              />
              <SummaryRow
                icon={HeartPulse}
                label="Allergy considerations"
                value={values.allergies.join(', ')}
              />
            </>
          ) : null}
          <Text style={s.section} accessibilityRole="header">Recommended to explore</Text>
          {RECOMMENDATIONS.map(([label, route]) => (
            <Pressable
              key={label}
              style={({ pressed }) => [s.rec, pressed && s.pressed]}
              onPress={() =>
                navigation.getParent('Root')?.replace('Main', { screen: route, initial: false })
              }
              accessibilityRole="button"
              accessibilityLabel={label}
              accessibilityHint="Opens True Diet guidance"
            >
              <Decorative>
                <BookOpen size={19} color={colors.teal} />
              </Decorative>
              <Text style={s.recText}>{label}</Text>
              <Decorative>
                <ChevronRight size={19} color={colors.teal} />
              </Decorative>
            </Pressable>
          ))}
          <View style={s.notice} accessible>
            <Text style={s.noticeText}>
              True Diet provides education, not diagnosis or medical nutrition therapy.
            </Text>
          </View>
          <Pressable
            onPress={() => navigation.getParent('Root')?.replace('Main')}
            style={({ pressed }) => [s.button, pressed && s.pressed]}
            accessibilityRole="button"
            accessibilityLabel="Go to Home"
          >
            <Text style={s.buttonText}>Go to Home</Text>
          </Pressable>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.paleBlue, alignItems: 'center' },
  phone: { width: '100%', maxWidth: CONTENT_MAX_WIDTH, flex: 1, backgroundColor: '#fff' },
  logo: { width: 94, height: 40, alignSelf: 'center', marginTop: spacing.md },
  wrap: { paddingHorizontal: spacing.xl, paddingTop: spacing.lg, paddingBottom: spacing.xxl },
  eyebrow: {
    fontFamily: FONT_ALIASES.chivo[700],
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    color: colors.orange,
    textAlign: 'center',
  },
  title: {
    marginTop: spacing.sm,
    fontFamily: FONT_ALIASES.pliant[800],
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '800',
    color: colors.teal,
    textAlign: 'center',
  },
  copy: {
    marginTop: spacing.md,
    fontFamily: FONT_ALIASES.sofia['400 italic'], fontWeight: '400',
    fontStyle: 'italic' as const,
    fontSize: 15,
    lineHeight: 22,
    color: colors.muted,
    textAlign: 'center',
  },
  errorBox: {
    marginTop: spacing.md,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.orange,
    backgroundColor: colors.softOrange,
  },
  errorText: { fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400', fontSize: 13, lineHeight: 19, color: colors.charcoal },
  retry: {
    marginTop: 10,
    minHeight: 44,
    alignSelf: 'flex-start',
    paddingHorizontal: 16,
    borderRadius: 10,
    backgroundColor: colors.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  retryText: { fontFamily: FONT_ALIASES.sofia[700], color: '#fff', fontSize: 13, fontWeight: '700' },
  summary: {
    marginTop: spacing.md,
    padding: 15,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  summaryBody: { flex: 1, minWidth: 0 },
  small: { fontFamily: FONT_ALIASES.sofia[700], fontSize: 11, lineHeight: 16, fontWeight: '700', color: colors.muted },
  status: { marginTop: spacing.md, fontFamily: FONT_ALIASES.sofia[700], fontSize: 11, lineHeight: 16, fontWeight: '700', color: colors.muted },
  value: { marginTop: 3, fontFamily: FONT_ALIASES.sofia[700], fontSize: 14, lineHeight: 20, fontWeight: '700', color: colors.charcoal },
  section: {
    marginTop: spacing.xl,
    fontFamily: FONT_ALIASES.chivo[700],
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '700',
    color: colors.teal,
  },
  rec: {
    marginTop: 10,
    padding: 15,
    borderRadius: 14,
    backgroundColor: colors.offWhite,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    borderWidth: 1,
    borderColor: colors.border,
  },
  recText: {
    flex: 1,
    minWidth: 0,
    fontFamily: FONT_ALIASES.sofia[700],
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '700',
    color: colors.charcoal,
  },
  notice: { marginTop: spacing.lg, padding: 14, borderRadius: 14, backgroundColor: colors.paleBlue },
  noticeText: { fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400', fontSize: 12, lineHeight: 18, color: colors.teal },
  pressed: { opacity: 0.85 },
  button: {
    minHeight: 56,
    marginTop: spacing.xl,
    borderRadius: 14,
    backgroundColor: colors.deepBlue,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  buttonText: { fontFamily: FONT_ALIASES.sofia[700], color: '#fff', fontSize: 16, fontWeight: '700' },
});
