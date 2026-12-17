import React, { useEffect, useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { CONTENT_MAX_WIDTH } from '../../theme/layout';
import { ArrowLeft, ChevronRight } from 'lucide-react-native';
import { colors } from '../../theme/colors';
import { useResponsiveContentStyle } from '../../theme/responsive';
import { loadTopics, LearnArticle } from '../../lib/contentLibrary';
import { FONT_ALIASES } from '../../theme/typography';

export default function TopicScreen({ navigation, route }: any) {
  const title = route.params?.title || route.params?.category || 'Nutrition Basics';
  const [topic, setTopic] = useState<{ title: string; intro: string; articles: LearnArticle[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const contentStyle = useResponsiveContentStyle(s.content);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError('');
    loadTopics()
      .then((loaded) => {
        if (!active) return;
        const match =
          loaded.find((t) => t.title === title) ||
          loaded.find((t) => t.title === route.params?.category);
        if (match) setTopic({ title: match.title, intro: match.intro, articles: match.articles });
        else setTopic(null);
      })
      .catch(() => {
        if (!active) return;
        setLoadError('We could not load this topic. Please try again.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [title, route.params?.category, reloadKey]);

  const articles = topic?.articles ?? [];

  return (
    <SafeAreaView style={s.safe}>
      <ScrollView style={{ width: '100%' }} contentContainerStyle={contentStyle} showsVerticalScrollIndicator={false}>
        <Pressable
          style={({ pressed }) => [s.back, pressed && s.pressed]}
          onPress={() => navigation.goBack()}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          hitSlop={8}
        >
          <ArrowLeft size={22} color={colors.text} />
        </Pressable>
        <Text style={s.eyebrow}>LEARN</Text>
        <Text style={s.title}>{topic?.title ?? title}</Text>
        <Text style={s.copy}>{topic?.intro ?? 'Practical, evidence-based nutrition education.'}</Text>

        {loading ? (
          <View style={s.state}>
            <ActivityIndicator color={colors.deepTeal} accessibilityLabel="Loading topic articles" />
            <Text style={s.stateText}>Loading articles…</Text>
          </View>
        ) : loadError ? (
          <View style={[s.empty, s.state]}>
            <Text style={s.emptyText} accessibilityRole="alert">
              {loadError}
            </Text>
            <Pressable
              onPress={() => setReloadKey((key) => key + 1)}
              style={({ pressed }) => [s.retry, pressed && s.pressed]}
              accessibilityRole="button"
              accessibilityLabel="Try again to load this topic"
            >
              <Text style={s.retryText}>Try again</Text>
            </Pressable>
          </View>
        ) : (
          <>
            <Text style={s.section} accessibilityRole="header">
              {articles.length} {articles.length === 1 ? 'Article' : 'Articles'}
            </Text>
            {articles.length === 0 ? (
              <View style={s.empty}>
                <Text style={s.emptyTitle}>No articles in this topic yet</Text>
                <Text style={s.emptyText}>
                  New education is added regularly. Explore another topic from the Learn tab in the meantime.
                </Text>
              </View>
            ) : null}
            {articles.map((a) => (
              <Pressable
                key={a.id}
                style={({ pressed }) => [s.card, pressed && s.pressed]}
                onPress={() =>
                  navigation.navigate('Article', {
                    articleId: a.id,
                    title: a.title,
                    category: topic?.title ?? title,
                  })
                }
                accessibilityRole="button"
                accessibilityLabel={`${a.title}. ${a.readTime}`}
                accessibilityHint="Opens this article"
              >
                <View style={s.cardHead}>
                  <Text style={s.readTime}>{a.readTime}</Text>
                  <ChevronRight size={18} color={colors.muted} />
                </View>
                <Text style={s.cardTitle}>{a.title}</Text>
                <Text style={s.cardSummary}>{a.summary}</Text>
              </Pressable>
            ))}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
  safe: { flex: 1, width: '100%', backgroundColor: colors.softBlue, alignItems: 'center' },
  content: { width: '100%', maxWidth: CONTENT_MAX_WIDTH, alignSelf: 'center', padding: 24, paddingBottom: 40, backgroundColor: colors.background },
  back: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', marginBottom: 25 },
  eyebrow: { fontFamily: FONT_ALIASES.chivo[700], color: colors.greenInk, fontSize: 10, fontWeight: '700', letterSpacing: 1.4 },
  title: { fontFamily: FONT_ALIASES.pliant[700], fontSize: 30, lineHeight: 38, fontWeight: '700', color: colors.text, marginTop: 8 },
  copy: { fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400', fontSize: 14, lineHeight: 22, color: colors.textSecondary, marginTop: 9 },
  state: { alignItems: 'center', marginTop: 26 },
  stateText: { fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400', fontSize: 13, lineHeight: 20, color: colors.textSecondary, marginTop: 10 },
  section: { fontFamily: FONT_ALIASES.chivo[700], fontSize: 13, fontWeight: '700', color: colors.textSecondary, marginTop: 26, marginBottom: 14, letterSpacing: 0.4 },
  card: { backgroundColor: colors.surface, borderRadius: 20, borderWidth: 1, borderColor: colors.border, padding: 18, marginBottom: 12 },
  cardHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  readTime: { fontFamily: FONT_ALIASES.sofia[700], color: colors.greenInk, fontSize: 10, letterSpacing: 1.1, fontWeight: '700' },
  cardTitle: { fontFamily: FONT_ALIASES.chivo[700], fontSize: 17, lineHeight: 24, fontWeight: '700', color: colors.text, marginTop: 10 },
  cardSummary: { fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400', fontSize: 13, lineHeight: 20, color: colors.textSecondary, marginTop: 7 },
  empty: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 20, padding: 22 },
  emptyTitle: { fontFamily: FONT_ALIASES.pliant[700], fontSize: 16, fontWeight: '700', color: colors.text },
  emptyText: { fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400', fontSize: 13, lineHeight: 20, color: colors.textSecondary, marginTop: 7 },
  retry: { minHeight: 44, justifyContent: 'center', marginTop: 4, paddingHorizontal: 10, alignSelf: 'flex-start' },
  retryText: { fontFamily: FONT_ALIASES.sofia[700], fontSize: 13, fontWeight: '700', color: colors.deepTeal },
  pressed: { opacity: 0.82 },
});
