import React, { useCallback, useEffect, useRef, useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import {
  Activity,
  Bell,
  BookOpen,
  Brain,
  CalendarDays,
  ChevronRight,
  Heart,
  MessageCircle,
  Mic,
  ScanLine,
  ShieldCheck,
  Utensils,
} from 'lucide-react-native';
import { colors } from '../../theme/colors';
import { radius, spacing } from '../../theme/tokens';
import { useLayoutMetrics } from '../../theme/responsive';
import { Pill, PillGroup } from '../../components/Pill';
import { ScreenContainer } from '../../components/ScreenContainer';
import { ScreenHeader } from '../../components/ScreenHeader';
import { BaseCard } from '../../components/BaseCard';
import { useAuth } from '../../context/AuthContext';
import { findArticle } from '../../lib/learnContent';
import { loadProfile } from '../../lib/profile';
import { loadTopics, loadRecipes } from '../../lib/contentLibrary';
import { loadMeals, loadProgress, MealLog, Progress } from '../../lib/track';
import { recipes as defaultRecipes, Recipe } from '../../lib/recipeContent';
import { FONT_ALIASES } from '../../theme/typography';

interface Insight {
  topicTitle: string;
  title: string;
  summary: string;
  readTime: string;
  articleId: string;
}

const PROFILE_OWNERSHIP_ERROR = 'We could not confirm this profile belongs to your account. Please try again.';

function strings(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string' && item.trim().length > 0).map((item) => item.trim())
    : [];
}

export default function HomeScreen({ navigation }: any) {
  const { user } = useAuth();
  const userId = user?.id ?? '';
  const { innerWidth, columnsFor, gridItemWidth, gutter } = useLayoutMetrics();
  const summaryCols = columnsFor(3, 96);
  const summaryWidth = gridItemWidth(summaryCols);
  const hour = new Date().getHours();
  const baseGreeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const firstName = user?.name ? user.name.trim().split(/\s+/)[0] : '';
  const greeting = firstName ? `${baseGreeting}, ${firstName}` : baseGreeting;
  const opening = useRef(false);
  const profileInFlight = useRef<string | null>(null);
  const profileSequence = useRef(0);
  const open = (route: string, params?: any) => {
    // A rapid double tap must not push the same destination twice. The guard is
    // released when Home regains focus (see useFocusEffect below).
    if (opening.current) return;
    opening.current = true;
    try {
      navigation.navigate(route, params);
    } catch {
      opening.current = false;
    }
  };

  const [goal, setGoal] = useState('');
  const [prefs, setPrefs] = useState<string[]>([]);
  const [allergies, setAllergies] = useState<string[]>([]);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState('');
  const [insight, setInsight] = useState<Insight | null>(null);
  const [insightLoading, setInsightLoading] = useState(true);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [recentMeals, setRecentMeals] = useState<MealLog[]>([]);
  const [recommendedRecipes, setRecommendedRecipes] = useState<Recipe[]>(defaultRecipes.slice(0, 3));

  const reloadProfile = useCallback(async () => {
    // No authenticated member means no profile request and no displayed member data.
    if (!userId) {
      profileSequence.current += 1;
      profileInFlight.current = null;
      setGoal('');
      setPrefs([]);
      setAllergies([]);
      setProfileError('');
      setProfileLoading(false);
      return;
    }
    // Prevent focus events and repeated retry taps from issuing duplicate reads.
    if (profileInFlight.current === userId) return;

    const sequence = ++profileSequence.current;
    profileInFlight.current = userId;
    setProfileLoading(true);
    setProfileError('');
    setGoal('');
    setPrefs([]);
    setAllergies([]);

    try {
      const res = await loadProfile();
      if (sequence !== profileSequence.current) return;
      const p = res?.profile ?? null;
      if (!res?.user?.id || res.user.id !== userId) throw new Error(PROFILE_OWNERSHIP_ERROR);
      if (p && p.userId !== userId) throw new Error(PROFILE_OWNERSHIP_ERROR);
      // Home displays server-confirmed data only. Never restore stale onboarding context.
      setGoal(typeof p?.goal === 'string' ? p.goal : '');
      setPrefs(strings(p?.dietaryPreferences));
      setAllergies(strings(p?.allergies));
    } catch (error: any) {
      if (sequence !== profileSequence.current) return;
      setGoal('');
      setPrefs([]);
      setAllergies([]);
      setProfileError(
        error?.status === 401 || error?.status === 403
          ? 'Your session expired. Please sign in again.'
          : error?.message === PROFILE_OWNERSHIP_ERROR
            ? PROFILE_OWNERSHIP_ERROR
            : 'We could not load your nutrition profile. Please try again.'
      );
    } finally {
      if (sequence === profileSequence.current) {
        profileInFlight.current = null;
        setProfileLoading(false);
      }
    }
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      opening.current = false;
      void reloadProfile();

      if (userId) {
        Promise.all([loadProgress(), loadMeals()])
          .then(([p, m]) => {
            if (!active) return;
            setProgress(p);
            setRecentMeals(m.filter((meal) => meal.userId === userId).slice(0, 3));
          })
          .catch(() => {
            if (!active) return;
            setProgress(null);
            setRecentMeals([]);
          });
      } else {
        setProgress(null);
        setRecentMeals([]);
      }

      return () => {
        active = false;
      };
    }, [reloadProfile, userId])
  );

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [topics, loadedRecipes] = await Promise.all([
          loadTopics(),
          loadRecipes().catch(() => defaultRecipes),
        ]);
        if (!active) return;
        if (loadedRecipes?.length) setRecommendedRecipes(loadedRecipes.slice(0, 3));
        const articles = topics.find((t) => t.title === 'Nutrition Basics')?.articles || [];
        const match = articles.find((a) => a.id === 'nb-2') || articles[0];
        if (match) {
          setInsight({
            topicTitle: 'Nutrition Basics',
            title: match.title,
            summary: match.summary,
            readTime: match.readTime,
            articleId: match.id,
          });
          setInsightLoading(false);
          return;
        }
      } catch {
        // fall through to embedded copy
      }
      if (!active) return;
      const featured = findArticle('nb-2') || findArticle('nb-1');
      if (featured) {
        setInsight({
          topicTitle: featured.topic.title,
          title: featured.article.title,
          summary: featured.article.summary,
          readTime: featured.article.readTime,
          articleId: featured.article.id,
        });
      }
      setInsightLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  const Tool = ({
    icon: Icon,
    title,
    subtitle,
    onPress,
    width,
  }: {
    icon: any;
    title: string;
    subtitle: string;
    onPress: () => void;
    width: number;
  }) => (
    <Pressable
      style={({ pressed }) => [s.tool, { width }, pressed && s.pressed]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${subtitle}`}
    >
      <View style={s.toolIcon}>
        <Icon size={21} color={colors.deepTeal} />
      </View>
      <Text style={s.toolTitle}>
        {title}
      </Text>
      <Text style={s.toolSub}>
        {subtitle}
      </Text>
    </Pressable>
  );

  return (
    <SafeAreaView style={s.safe}>
      <ScreenContainer keyboardShouldPersistTaps="handled">
        <View style={s.headerRow}>
          <Image
            source={require('../../../assets/truediet-logo.png')}
            style={s.logo}
            resizeMode="contain"
            accessibilityLabel="True Diet"
          />
          <View style={s.headerCopy}>
            <ScreenHeader
              eyebrow="TRUE DIET"
              title={greeting}
              subtitle="Your personalized nutrition hub."
            />
          </View>
          <Pressable
            onPress={() => open('Notifications')}
            hitSlop={8}
            style={({ pressed }) => [s.notificationButton, pressed && s.pressed]}
            accessibilityRole="button"
            accessibilityLabel="Notifications"
            accessibilityHint="Opens your notifications"
          >
            <Bell size={22} color={colors.text} />
          </Pressable>
        </View>

        {/* Personalized Nutrition Overview & Goal */}
        <BaseCard variant="green" style={s.focusCard}>
          <Text style={s.eyebrow}>YOUR NUTRITION FOCUS</Text>
          {profileLoading ? (
            <ActivityIndicator color={colors.deepTeal} style={{ marginTop: 6 }} accessibilityLabel="Loading your nutrition profile" />
          ) : profileError ? (
            <View accessible accessibilityRole="alert">
              <Text style={s.profileErrorText}>{profileError}</Text>
              <Pressable
                onPress={() => void reloadProfile()}
                disabled={profileLoading}
                hitSlop={8}
                style={({ pressed }) => [s.profileRetry, pressed && s.pressed]}
                accessibilityRole="button"
                accessibilityLabel="Try again to load your nutrition profile"
                accessibilityState={{ disabled: profileLoading }}
              >
                <Text style={s.profileRetryText}>Try again</Text>
              </Pressable>
            </View>
          ) : (
            <Text style={s.focusTitle}>{goal || 'Understand nutrition better'}</Text>
          )}
          <Text style={s.copy}>
            Your recommendations are personalized around the goals and preferences you selected.
          </Text>
          {(prefs.length > 0 || allergies.length > 0) ? (
            <PillGroup style={{ marginTop: spacing.md }}>
              {prefs.slice(0, 3).map((p) => (
                <Pill key={p} label={p} tone="teal" />
              ))}
              {allergies.slice(0, 2).map((a) => (
                <Pill key={a} label={`Avoid: ${a}`} tone="orange" />
              ))}
            </PillGroup>
          ) : null}
          <Pressable
            onPress={() => open('NutritionProfileSettings')}
            style={({ pressed }) => [s.inlineLink, pressed && s.pressed]}
            accessibilityRole="button"
            accessibilityLabel="Edit goal and preferences"
            accessibilityHint="Opens nutrition profile settings"
          >
            <Text style={s.inlineText}>Edit goal &amp; preferences</Text>
            <ChevronRight size={17} color={colors.deepTeal} />
          </Pressable>
        </BaseCard>

        {/* Daily Summary & Recent Activity */}
        <ScreenHeader
          size="section"
          title="Daily Summary"
          actionText="Open Track"
          onAction={() => open('Track')}
        />
        <View style={[s.summaryRow, { flexWrap: 'wrap', gap: gutter }]}>
          <Pressable
            style={({ pressed }) => [s.summaryCard, { width: summaryWidth, flex: 0, flexBasis: 'auto', flexGrow: 0 }, pressed && s.pressed]}
            onPress={() => open('MealLog')}
            accessibilityRole="button"
            accessibilityLabel={`Meals today, ${progress?.today.meals ?? recentMeals.length}`}
          >
            <Text style={s.summaryValue}>{progress?.today.meals ?? recentMeals.length}</Text>
            <Text style={s.summaryLabel}>Meals today</Text>
          </Pressable>
          <Pressable
            style={({ pressed }) => [s.summaryCard, { width: summaryWidth, flex: 0, flexBasis: 'auto', flexGrow: 0 }, pressed && s.pressed]}
            onPress={() => open('HungerFullness')}
            accessibilityRole="button"
            accessibilityLabel={`Check-ins today, ${progress?.today.checkins ?? 0}`}
          >
            <Text style={s.summaryValue}>{progress?.today.checkins ?? 0}</Text>
            <Text style={s.summaryLabel}>Check-ins today</Text>
          </Pressable>
          <Pressable
            style={({ pressed }) => [s.summaryCard, { width: summaryCols === 2 ? innerWidth : summaryWidth, flex: 0, flexBasis: 'auto', flexGrow: 0 }, pressed && s.pressed]}
            onPress={() => open('ProgressPatterns')}
            accessibilityRole="button"
            accessibilityLabel={`Meals this week, ${progress?.week.meals ?? 0}`}
          >
            <Text style={s.summaryValue}>{progress?.week.meals ?? 0}</Text>
            <Text style={s.summaryLabel}>Meals this week</Text>
          </Pressable>
        </View>

        {recentMeals.length > 0 ? (
          <BaseCard style={s.recentCard}>
            <Text style={s.recentTitle}>Today’s Recent Activity</Text>
            {recentMeals.map((m) => (
              <View key={m.id} style={s.recentItem}>
                <Utensils size={15} color={colors.green} />
                <Text style={s.recentText}>
                  <Text style={{ fontWeight: '700', textTransform: 'capitalize' }}>{m.mealType}: </Text>
                  {m.description}
                </Text>
              </View>
            ))}
          </BaseCard>
        ) : null}

        {/* Today's Insight */}
        <ScreenHeader
          size="section"
          title="Today's Insight"
          actionText="See all"
          onAction={() => open('Learn')}
        />
        {insightLoading && !insight ? (
          <View style={[s.insight, s.insightLoading]}>
            <ActivityIndicator color={colors.deepTeal} />
          </View>
        ) : (
          <Pressable
            style={({ pressed }) => [s.insight, pressed && s.pressed]}
            onPress={() =>
              open('Article', {
                articleId: insight?.articleId,
                title: insight?.title,
                category: insight?.topicTitle,
              })
            }
            accessibilityRole="button"
            accessibilityLabel={`Read ${insight?.title || 'Building a balanced plate'}`}
          >
            <View style={s.articleIcon}>
              <BookOpen size={22} color={colors.green} />
            </View>
            <Text style={s.eyebrow}>{(insight?.topicTitle || 'Nutrition Basics').toUpperCase()}</Text>
            <Text style={s.insightTitle}>{insight?.title || 'Building a balanced plate'}</Text>
            <Text style={s.copy}>
              {insight?.summary || 'Learn how foods work together to support energy and wellbeing.'}
            </Text>
            <View style={s.read}>
              <Text style={s.meta}>{insight?.readTime || '5 min'} read</Text>
              <Text style={s.inlineText}>Read →</Text>
            </View>
          </Pressable>
        )}

        {/* Quick Tools & Personalized Actions */}
        <ScreenHeader
          size="section"
          title="Quick Tools & Guidance"
          actionText="All tools"
          onAction={() => open('Tools')}
        />
        <View style={[s.grid, { gap: gutter }]}>
          <Tool width={gridItemWidth(2)} icon={Mic} title="Voice Food Log" subtitle="Speak your meal" onPress={() => open('VoiceFoodLog')} />
          <Tool width={gridItemWidth(2)} icon={Utensils} title="Balanced Meal" subtitle="Build your plate" onPress={() => open('BalancedMeal')} />
          <Tool width={gridItemWidth(2)} icon={ScanLine} title="Label Reading" subtitle="Understand labels" onPress={() => open('LabelReading')} />
          <Tool width={gridItemWidth(2)} icon={ShieldCheck} title="Health Conditions" subtitle="Condition guidance" onPress={() => open('HealthConditions')} />
          <Tool width={gridItemWidth(2)} icon={Activity} title="Hunger Scale" subtitle="Body check-in" onPress={() => open('HungerFullness')} />
          <Tool width={gridItemWidth(2)} icon={Brain} title="Myths & Facts" subtitle="Check evidence" onPress={() => open('Myths')} />
          <Tool width={gridItemWidth(2)} icon={Heart} title="Resources Hub" subtitle="Plans, lists & guides" onPress={() => open('Resources')} />
          <Tool width={gridItemWidth(2)} icon={MessageCircle} title="Ask Dietitian" subtitle="Secure support" onPress={() => open('Dietitian')} />
          <Tool width={gridItemWidth(2)} icon={CalendarDays} title="Telehealth" subtitle="Book a visit" onPress={() => open('Telehealth')} />
        </View>

        {/* Recommended Recipes */}
        <ScreenHeader
          size="section"
          title="Recommended Recipes"
          actionText="Browse all"
          onAction={() => open('Recipes')}
        />
        <View style={s.recipeList}>
          {recommendedRecipes.map((r) => (
            <Pressable
              key={r.id}
              style={({ pressed }) => [s.recipeRow, pressed && s.pressed]}
              onPress={() => open('RecipeDetail', { recipeId: r.id, title: r.title })}
              accessibilityRole="button"
              accessibilityLabel={`${r.title}. ${r.time}. ${r.category}`}
            >
              <View style={s.recipeIcon}>
                <Utensils size={18} color={colors.green} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={s.recipeTitle}>{r.title}</Text>
                <Text style={s.recipeMeta}>{r.time} · {r.category}</Text>
              </View>
              <ChevronRight size={18} color={colors.muted} />
            </Pressable>
          ))}
        </View>
      </ScreenContainer>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  headerRow: { flexDirection: 'row', alignItems: 'center', width: '100%', minHeight: 44 },
  headerCopy: { flex: 1, minWidth: 0 },
  logo: { width: 82, height: 34, marginRight: spacing.sm },
  notificationButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md },
  focusCard: {
    backgroundColor: colors.softGreen,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.softGreen,
    padding: spacing.cardPadding,
    marginBottom: spacing.lg,
  },
  eyebrow: { fontFamily: FONT_ALIASES.chivo[700], fontSize: 10, fontWeight: '700', letterSpacing: 1.1, color: colors.greenInk, marginBottom: 6 },
  focusTitle: { fontFamily: FONT_ALIASES.pliant[700], fontSize: 22, fontWeight: '700', color: colors.text, marginBottom: 6 },
  profileErrorText: { fontFamily: FONT_ALIASES.pliant[800], fontSize: 16, lineHeight: 23, fontWeight: '800', color: colors.text, marginBottom: 6 },
  profileRetry: { minHeight: 44, alignSelf: 'flex-start', justifyContent: 'center', paddingRight: spacing.sm },
  profileRetryText: { fontFamily: FONT_ALIASES.sofia[700], fontSize: 13, fontWeight: '700', color: colors.deepTeal },
  pressed: { opacity: 0.82 },
  copy: { fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400', fontSize: 14, lineHeight: 21, color: colors.textSecondary },
  inlineLink: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: spacing.md, alignSelf: 'flex-start', minHeight: 44, paddingVertical: 4 },
  inlineText: { fontFamily: FONT_ALIASES.sofia[700], fontSize: 13, fontWeight: '700', color: colors.deepTeal },
  summaryRow: { flexDirection: 'row', marginBottom: spacing.lg },
  summaryCard: {
    flex: 1,
    minWidth: 0,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    padding: spacing.cardPadding,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryValue: { fontFamily: FONT_ALIASES.encode[700], fontSize: 22, fontWeight: '700', color: colors.deepTeal },
  summaryLabel: { fontFamily: FONT_ALIASES.chivo[600], fontWeight: '600', fontSize: 11.5, color: colors.textSecondary, marginTop: 3, textAlign: 'center' },
  recentCard: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    padding: spacing.cardPadding,
    marginBottom: spacing.xl,
    gap: 8,
  },
  recentTitle: { fontFamily: FONT_ALIASES.sofia[700], fontSize: 13, fontWeight: '700', color: colors.text },
  recentItem: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  recentText: { flex: 1, fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400', fontSize: 13, color: colors.textSecondary },
  section: { fontFamily: FONT_ALIASES.chivo[700], fontSize: 19, fontWeight: '700', color: colors.text },
  insight: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.cardPadding, borderWidth: 1, borderColor: colors.border, marginBottom: spacing.xl },
  insightLoading: { alignItems: 'center', justifyContent: 'center', minHeight: 150 },
  articleIcon: { width: 44, height: 44, borderRadius: radius.md, backgroundColor: colors.softGreen, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md },
  insightTitle: { fontFamily: FONT_ALIASES.pliant[700], fontSize: 19, lineHeight: 26, fontWeight: '700', color: colors.text, marginBottom: 8 },
  read: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: spacing.md },
  meta: { fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400', fontSize: 12, color: colors.textSecondary },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: spacing.xl },
  tool: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.cardPadding,
    borderWidth: 1,
    borderColor: colors.border,
  },
  toolIcon: { width: 40, height: 40, borderRadius: radius.sm, backgroundColor: colors.softBlue, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md },
  toolTitle: { fontFamily: FONT_ALIASES.chivo[700], fontSize: 14.5, fontWeight: '700', color: colors.text },
  toolSub: { fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400', fontSize: 12, color: colors.textSecondary, marginTop: 3 },
  recipeList: { gap: 10, marginTop: 4 },
  recipeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    padding: spacing.cardPadding,
  },
  recipeIcon: { width: 40, height: 40, borderRadius: radius.sm, backgroundColor: colors.softGreen, alignItems: 'center', justifyContent: 'center' },
  recipeTitle: { fontFamily: FONT_ALIASES.sofia[700], fontSize: 14.5, fontWeight: '700', color: colors.text },
  recipeMeta: { fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400', fontSize: 12, color: colors.textSecondary, marginTop: 2 },
});
