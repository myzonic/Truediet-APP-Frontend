import React, { useEffect, useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { CONTENT_MAX_WIDTH } from '../../theme/layout';
import { ArrowLeft, ChevronRight } from 'lucide-react-native';
import { colors } from '../../theme/colors';
import { loadTopics, LearnArticle } from '../../lib/contentLibrary';

const stateStyles = StyleSheet.create({
  state: { alignItems: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: 18, backgroundColor: colors.surface, padding: 20, marginTop: 18 },
  stateText: { fontFamily: 'Roboto', fontSize: 13, lineHeight: 20, color: colors.textSecondary, textAlign: 'center' },
  retry: { minHeight: 44, paddingHorizontal: 18, borderRadius: 14, backgroundColor: colors.deepTeal, alignItems: 'center', justifyContent: 'center', marginTop: 12 },
  retryText: { fontFamily: 'Roboto', fontSize: 13, fontWeight: '700', color: '#fff' },
});

export default function TopicScreen({ navigation, route }: any) {
  const title = route.params?.title || route.params?.category || 'Nutrition Basics';
  const [topic, setTopic] = useState<{ title: string; intro: string; articles: LearnArticle[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true);
    setError('');
    let active = true;
    loadTopics()
      .then((loaded) => {
        if (!active) return;
        const match =
          loaded.find((t) => t.title === title) ||
          loaded.find((t) => t.title === route.params?.category);
        if (match) setTopic({ title: match.title, intro: match.intro, articles: match.articles });
        else setError('This topic is not available. Return to Learn and choose another topic.');
      })
      .catch(() => {
        if (active) setError('We could not load this topic. Check your connection and try again.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  };

  useEffect(() => load(), [title, route.params?.category]);

  const articles = topic?.articles ?? [];

  return (
    <SafeAreaView style={s.safe}>
      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        <Pressable style={s.back} onPress={() => navigation.goBack()}>
          <ArrowLeft size={22} color={colors.text} />
        </Pressable>
        <Text style={s.eyebrow}>LEARN</Text>
        <Text style={s.title}>{topic?.title ?? title}</Text>
        {loading ? <View style={stateStyles.state}><ActivityIndicator color={colors.deepTeal} /><Text style={stateStyles.stateText}>Loading this topic…</Text></View> : null}
        {!loading && error ? <View style={stateStyles.state}><Text style={stateStyles.stateText}>{error}</Text><Pressable style={stateStyles.retry} onPress={load}><Text style={stateStyles.retryText}>Try again</Text></Pressable></View> : null}
        {!loading && !error ? <Text style={s.copy}>{topic?.intro ?? 'Practical, evidence-based nutrition education.'}</Text> : null}
        {!loading && !error ? <Text style={s.section}>
          {articles.length} {articles.length === 1 ? 'Article' : 'Articles'}
        </Text> : null}
        {!loading && !error && articles.length === 0 ? (
          <View style={s.empty}>
            <Text style={s.emptyTitle}>No articles in this topic yet</Text>
            <Text style={s.emptyText}>
              New education is added regularly. Explore another topic from the Learn tab in the meantime.
            </Text>
          </View>
        ) : null}
        {!loading && !error && articles.map((a) => (
          <Pressable
            key={a.id}
            style={s.card}
            onPress={() => navigation.navigate('Article', { articleId: a.id, title: a.title })}
          >
            <View style={s.cardHead}>
              <Text style={s.readTime}>{a.readTime}</Text>
              <ChevronRight size={18} color={colors.muted} />
            </View>
            <Text style={s.cardTitle}>{a.title}</Text>
            <Text style={s.cardSummary}>{a.summary}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
const s = StyleSheet.create({ safe: { flex: 1, backgroundColor: colors.softBlue, alignItems: 'center' }, content: { width: '100%', maxWidth:CONTENT_MAX_WIDTH, padding: 24, paddingBottom: 40, backgroundColor: colors.background }, back: { width: 42, height: 42, borderRadius: 21, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', marginBottom: 25 }, eyebrow: { fontFamily: 'Roboto', color: colors.green, fontSize: 10, fontWeight: '700', letterSpacing: 1.4 }, title: { fontFamily: 'Roboto', fontSize: 30, lineHeight: 38, fontWeight: '700', color: colors.text, marginTop: 8 }, copy: { fontFamily: 'Roboto', fontSize: 14, lineHeight: 22, color: colors.textSecondary, marginTop: 9 }, section: { fontFamily: 'Roboto', fontSize: 13, fontWeight: '700', color: colors.textSecondary, marginTop: 26, marginBottom: 14, letterSpacing: 0.4 }, card: { backgroundColor: colors.surface, borderRadius: 20, borderWidth: 1, borderColor: colors.border, padding: 18, marginBottom: 12 }, cardHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, readTime: { fontFamily: 'Roboto', color: colors.green, fontSize: 10, letterSpacing: 1.1, fontWeight: '700' }, cardTitle: { fontFamily: 'Roboto', fontSize: 17, lineHeight: 24, fontWeight: '700', color: colors.text, marginTop: 10 }, cardSummary: { fontFamily: 'Roboto', fontSize: 13, lineHeight: 20, color: colors.textSecondary, marginTop: 7 }, empty: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 20, padding: 22 }, emptyTitle: { fontFamily: 'Roboto', fontSize: 16, fontWeight: '700', color: colors.text }, emptyText: { fontFamily: 'Roboto', fontSize: 13, lineHeight: 20, color: colors.textSecondary, marginTop: 7 } });
