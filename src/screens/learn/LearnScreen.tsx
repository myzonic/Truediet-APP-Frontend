import React, { useCallback, useEffect, useRef, useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import {
  BookOpen,
  Calendar,
  ChevronRight,
  Headphones,
  Heart,
  Play,
  Search,
} from 'lucide-react-native';
import { colors } from '../../theme/colors';
import { ScreenContainer } from '../../components/ScreenContainer';
import { ScreenHeader } from '../../components/ScreenHeader';
import { dimensions, radius, spacing } from '../../theme/tokens';
import { useLayoutMetrics } from '../../theme/responsive';
import { loadTopics } from '../../lib/contentLibrary';
import { FONT_ALIASES } from '../../theme/typography';

interface TopicSummary {
  title: string;
  subtitle: string;
}

export default function LearnScreen({ navigation }: any) {
  const [topics, setTopics] = useState<TopicSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const opening = useRef(false);
  const { gutter, columnsFor, gridItemWidth } = useLayoutMetrics();
  const mediaColumns = columnsFor(3, 104);

  const open = (route: string, params?: any) => {
    // A rapid double tap must not push the same destination twice. The guard is
    // released when the Learn tab regains focus.
    if (opening.current) return;
    opening.current = true;
    try {
      navigation.navigate(route, params);
    } catch {
      opening.current = false;
    }
  };

  useFocusEffect(
    useCallback(() => {
      opening.current = false;
    }, [])
  );

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError('');
    loadTopics()
      .then((loadedTopics) => {
        if (!active) return;
        setTopics(loadedTopics.map((topic) => ({ title: topic.title, subtitle: topic.subtitle })));
      })
      .catch(() => {
        if (!active) return;
        setTopics([]);
        setLoadError('We could not load education topics. Please try again.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  return (
    <SafeAreaView style={s.safe}>
      <ScreenContainer>
        <ScreenHeader eyebrow="LEARN" title="Understand nutrition." />
        <Text style={s.subtitle}>
          Clear, practical nutrition education built around evidence — not trends or food rules.
        </Text>

        <Pressable
          style={({ pressed }) => [s.searchBar, pressed && s.pressed]}
          onPress={() => open('SearchScreen')}
          accessibilityRole="button"
          accessibilityLabel="Search nutrition topics"
          accessibilityHint="Opens the education search screen"
        >
          <Search size={19} color={colors.muted} />
          <Text style={s.searchText}>Search nutrition topics</Text>
        </Pressable>

        {/* Resources Hub Entry Point (preserves ResourceHub route without a 6th bottom tab) */}
        <Pressable
          style={({ pressed }) => [s.resourcesHub, pressed && s.pressed]}
          onPress={() => open('Resources')}
          accessibilityRole="button"
          accessibilityLabel="Resources Hub. Meal plans, grocery lists, worksheets, checklists, templates and nutrition reference."
          accessibilityHint="Opens the resources hub"
        >
          <View style={s.resourcesHubIcon}>
            <BookOpen size={22} color={colors.deepTeal} />
          </View>
          <View style={s.resourcesHubText}>
            <Text style={s.resourcesHubTitle}>Resources Hub</Text>
            <Text style={s.resourcesHubSub}>
              Meal plans, grocery lists, worksheets, checklists, templates & nutrition reference.
            </Text>
          </View>
          <ChevronRight size={20} color={colors.muted} />
        </Pressable>

        {/* Media & Live Learning Shortcuts */}
        <View style={[s.mediaGrid, { gap: gutter }]}>
          <Pressable
            style={({ pressed }) => [s.mediaTile, { width: gridItemWidth(mediaColumns) }, pressed && s.pressed]}
            onPress={() => open('Blog')}
            accessibilityRole="button"
            accessibilityLabel="Articles"
            accessibilityHint="Opens education articles"
          >
            <BookOpen size={19} color={colors.deepTeal} />
            <Text style={s.mediaTileTitle}>Articles</Text>
          </Pressable>
          <Pressable
            style={({ pressed }) => [s.mediaTile, { width: gridItemWidth(mediaColumns) }, pressed && s.pressed]}
            onPress={() => open('Webinars')}
            accessibilityRole="button"
            accessibilityLabel="Webinars"
            accessibilityHint="Opens live and recorded webinars"
          >
            <Play size={19} color={colors.green} />
            <Text style={s.mediaTileTitle}>Webinars</Text>
          </Pressable>
          <Pressable
            style={({ pressed }) => [s.mediaTile, { width: gridItemWidth(mediaColumns) }, pressed && s.pressed]}
            onPress={() => open('RecordedClasses')}
            accessibilityRole="button"
            accessibilityLabel="Classes"
            accessibilityHint="Opens recorded classes"
          >
            <Play size={19} color={colors.orange} />
            <Text style={s.mediaTileTitle}>Classes</Text>
          </Pressable>
          <Pressable
            style={({ pressed }) => [s.mediaTile, { width: gridItemWidth(mediaColumns) }, pressed && s.pressed]}
            onPress={() => open('Podcast')}
            accessibilityRole="button"
            accessibilityLabel="Podcast"
            accessibilityHint="Opens podcast episodes"
          >
            <Headphones size={19} color={colors.deepTeal} />
            <Text style={s.mediaTileTitle}>Podcast</Text>
          </Pressable>
          <Pressable
            style={({ pressed }) => [s.mediaTile, { width: gridItemWidth(mediaColumns) }, pressed && s.pressed]}
            onPress={() => open('SavedContent')}
            accessibilityRole="button"
            accessibilityLabel="Saved"
            accessibilityHint="Opens your saved education content"
          >
            <Heart size={19} color={colors.green} />
            <Text style={s.mediaTileTitle}>Saved</Text>
          </Pressable>
          <Pressable
            style={({ pressed }) => [s.mediaTile, { width: gridItemWidth(mediaColumns) }, pressed && s.pressed]}
            onPress={() => open('MyResources')}
            accessibilityRole="button"
            accessibilityLabel="History"
            accessibilityHint="Opens your learning history"
          >
            <Calendar size={19} color={colors.deepTeal} />
            <Text style={s.mediaTileTitle}>History</Text>
          </Pressable>
        </View>

        <Text style={s.sectionLabel} accessibilityRole="header">
          Explore Topics
        </Text>
        {loading ? (
          <View style={s.topicsState}>
            <ActivityIndicator color={colors.deepTeal} accessibilityLabel="Loading education topics" />
            <Text style={s.topicsStateText}>Loading topics…</Text>
          </View>
        ) : loadError || topics.length === 0 ? (
          <View style={s.topicsState}>
            <Text style={s.topicsStateText} accessibilityRole="alert">
              {loadError || 'Education topics are unavailable right now. Please try again.'}
            </Text>
            <Pressable
              onPress={() => setReloadKey((key) => key + 1)}
              hitSlop={8}
              style={({ pressed }) => [s.topicsRetry, pressed && s.pressed]}
              accessibilityRole="button"
              accessibilityLabel="Try again to load education topics"
            >
              <Text style={s.topicsRetryText}>Try again</Text>
            </Pressable>
          </View>
        ) : (
          topics.map((topic) => (
            <Pressable
              key={topic.title}
              style={({ pressed }) => [s.categoryRow, pressed && s.pressed]}
              onPress={() => open('Topic', { category: topic.title, title: topic.title })}
              accessibilityRole="button"
              accessibilityLabel={`${topic.title}. ${topic.subtitle}`}
              accessibilityHint="Opens the articles in this topic"
            >
              <View style={s.categoryIcon}>
                <BookOpen size={21} color={colors.deepTeal} />
              </View>
              <View style={s.categoryText}>
                <Text style={s.categoryTitle}>{topic.title}</Text>
                <Text style={s.categorySub}>{topic.subtitle}</Text>
              </View>
              <ChevronRight size={19} color={colors.muted} />
            </Pressable>
          ))
        )}

        <Pressable
          style={({ pressed }) => [s.banner, pressed && s.pressed]}
          onPress={() => open('Myths')}
          accessibilityRole="button"
          accessibilityLabel="Nutrition myths and facts. Heard a nutrition claim you're not sure about?"
          accessibilityHint="Opens the evidence-based nutrition myths section"
        >
          <Text style={s.bannerEyebrow}>NUTRITION TRUTH · MYTHS & FACTS</Text>
          <Text style={s.bannerTitle}>Heard a nutrition claim you're not sure about?</Text>
          <Text style={s.bannerCopy}>
            Look beyond the headline and see what the evidence actually says.
          </Text>
          <Text style={s.bannerAction}>Explore nutrition myths →</Text>
        </Pressable>
      </ScreenContainer>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background, alignItems: 'center' },
  subtitle: { fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400', fontSize: 14, lineHeight: 21, color: colors.textSecondary, marginTop: 8 },
  searchBar: {
    minHeight: dimensions.inputHeight,
    paddingVertical: 8,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    marginTop: spacing.lg,
  },
  searchText: { fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400', fontSize: 14, color: colors.textSecondary, flex: 1, marginLeft: 10 },
  resourcesHub: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.softGreen,
    borderRadius: radius.lg,
    padding: spacing.cardPadding,
    marginTop: spacing.md,
  },
  resourcesHubIcon: {
    width: 46,
    height: 46,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resourcesHubText: { flex: 1, minWidth: 0, marginHorizontal: 12 },
  resourcesHubTitle: { fontFamily: FONT_ALIASES.chivo[600], fontSize: 16, fontWeight: '600', color: colors.text },
  resourcesHubSub: { fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400', fontSize: 12, lineHeight: 17, color: colors.textSecondary, marginTop: 2 },
  mediaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: spacing.md,
  },
  mediaTile: {
    minHeight: 44,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  mediaTileTitle: { fontFamily: FONT_ALIASES.chivo[600], fontSize: 12, fontWeight: '600', color: colors.text, flexShrink: 1 },
  sectionLabel: { fontFamily: FONT_ALIASES.chivo[700], fontSize: 18, fontWeight: '700', color: colors.text, marginTop: spacing.xl, marginBottom: spacing.md },
  topicsState: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.cardPadding,
    alignItems: 'center',
  },
  topicsStateText: {
    fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400',
    fontSize: 13,
    lineHeight: 19,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  topicsRetry: {
    minHeight: 44,
    justifyContent: 'center',
    marginTop: spacing.xs,
    paddingHorizontal: spacing.sm,
  },
  topicsRetryText: { fontFamily: FONT_ALIASES.sofia[700], fontSize: 13, fontWeight: '700', color: colors.deepTeal },
  categoryRow: {
    minHeight: 74,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.cardPadding,
    marginBottom: spacing.sm,
  },
  categoryIcon: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    backgroundColor: colors.softBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryText: { flex: 1, minWidth: 0, marginLeft: 12, marginRight: 8 },
  categoryTitle: { fontFamily: FONT_ALIASES.chivo[700], fontSize: 14.5, lineHeight: 20, fontWeight: '700', color: colors.text },
  categorySub: { fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400', fontSize: 12, lineHeight: 17, color: colors.textSecondary, marginTop: 2 },
  banner: { backgroundColor: colors.softGreen, padding: spacing.cardPadding, borderRadius: radius.lg, marginTop: spacing.md, marginBottom: spacing.sm },
  bannerEyebrow: { fontFamily: FONT_ALIASES.sofia[700], fontSize: 10, fontWeight: '700', letterSpacing: 1.4, color: colors.greenInk },
  bannerTitle: { fontFamily: FONT_ALIASES.pliant[700], fontSize: 19, lineHeight: 26, fontWeight: '700', color: colors.text, marginTop: spacing.sm },
  bannerCopy: { fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400', fontSize: 13.5, lineHeight: 20, color: colors.textSecondary, marginTop: spacing.sm },
  bannerAction: { fontFamily: FONT_ALIASES.sofia[700], fontSize: 13, fontWeight: '700', color: colors.deepTeal, marginTop: spacing.sm },
  pressed: { opacity: 0.82 },
});
