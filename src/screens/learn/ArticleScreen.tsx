import React, { useEffect, useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { CONTENT_MAX_WIDTH } from '../../theme/layout';
import { ArrowLeft, Bookmark } from 'lucide-react-native';
import { colors } from '../../theme/colors';
import { useResponsiveContentStyle } from '../../theme/responsive';
import { findArticle, findArticleByTitle, LearnArticle } from '../../lib/learnContent';
import { clearContentCache, loadArticle } from '../../lib/contentLibrary';
import { loadSavedContent, saveContent, unsaveContent } from '../../lib/content';

const Section = ({ heading, body }: { heading: string; body: string }) => (
  <View style={s.section}>
    <Text style={s.sectionTitle} accessibilityRole="header">{heading}</Text>
    <Text style={s.sectionBody}>{body}</Text>
  </View>
);

function savedIdFor(article: LearnArticle) {
  return `article-${article.id}`;
}

function isSaved(items: { id: string; slug?: string }[], savedId: string) {
  return items.some((item) => item.id === savedId || item.slug === savedId);
}

export default function ArticleScreen({ navigation, route }: any) {
  const params = route.params || {};
  const [article, setArticle] = useState<LearnArticle | null>(null);
  const [topicTitle, setTopicTitle] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const contentStyle = useResponsiveContentStyle(s.content);

  useEffect(() => {
    let active = true;
    const localMatch = findArticle(params.articleId) || findArticleByTitle(params.title);

    setLoading(true);
    setLoadFailed(false);
    setArticle(null);
    setSaved(false);

    if (reloadKey > 0) clearContentCache();

    (async () => {
      try {
        const fromDb = await loadArticle(params.articleId || params.title || '');
        if (!active) return;

        if (!fromDb && !localMatch) {
          setArticle(null);
          setLoadFailed(true);
          return;
        }

        const nextArticle = fromDb || localMatch!.article;
        const nextTopicTitle = params.category || localMatch?.topic.title || '';

        setArticle(nextArticle);
        setTopicTitle(nextTopicTitle);

        const savedItems = await loadSavedContent();
        if (!active) return;
        setSaved(isSaved(savedItems, savedIdFor(nextArticle)));
      } catch {
        if (!active) return;
        // The embedded article is already verified local content. Use it when
        // the network/saved API fails, but never substitute a different article.
        if (localMatch) {
          setArticle(localMatch.article);
          setTopicTitle(params.category || localMatch.topic.title);
          setLoadFailed(false);
        } else {
          setArticle(null);
          setLoadFailed(true);
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [params.articleId, params.title, params.category, reloadKey]);

  const onToggleSave = async () => {
    if (saving || !article) return;

    const savedId = savedIdFor(article);
    const wasSaved = saved;
    setSaving(true);

    try {
      if (wasSaved) {
        await unsaveContent(savedId);
        setSaved(false);
        Alert.alert('Removed', 'This article was removed from your saved content.');
      } else {
        await saveContent(savedId, {
          title: article.title,
          subtitle: `${topicTitle} Â· ${article.readTime} read`,
          route: 'Article',
          type: 'article',
        });
        setSaved(true);
        Alert.alert('Saved', 'This article was added to your saved content.');
      }
    } catch (e: any) {
      Alert.alert(wasSaved ? 'Could not remove' : 'Could not save', e?.message || 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={s.safe}>
        <View style={s.loading}>
          <ActivityIndicator color={colors.deepTeal} accessibilityLabel="Loading article" />
          <Text style={s.loadingText}>Loading articleâ€¦</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!article) {
    return (
      <SafeAreaView style={s.safe}>
        <ScrollView contentContainerStyle={contentStyle}>
          <Pressable
            style={({ pressed }) => [s.back, pressed && s.pressed]}
            onPress={() => navigation.goBack()}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            hitSlop={8}
          >
            <ArrowLeft size={22} color={colors.text} />
          </Pressable>
          <View style={s.stateCard} accessibilityRole="alert">
            <Text style={s.stateTitle}>
              {loadFailed ? "We couldn't load this article." : 'Article not found.'}
            </Text>
            <Text style={s.stateCopy}>Please try again or go back to your previous screen.</Text>
            <Pressable
              onPress={() => setReloadKey((key) => key + 1)}
              accessibilityRole="button"
              accessibilityLabel="Try again to load article"
              style={({ pressed }) => [s.retry, pressed && s.pressed]}
            >
              <Text style={s.retryText}>Try again</Text>
            </Pressable>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={s.safe}>
      <ScrollView style={{ width: '100%' }} contentContainerStyle={contentStyle}>
        <Pressable
          style={({ pressed }) => [s.back, pressed && s.pressed]}
          onPress={() => navigation.goBack()}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          hitSlop={8}
        >
          <ArrowLeft size={22} color={colors.text} />
        </Pressable>
        <Text style={s.eyebrow}>{topicTitle.toUpperCase()}</Text>
        <Text style={s.title} accessibilityRole="header">{article.title}</Text>
        <Text style={s.meta}>{article.readTime} read</Text>
        <View style={s.summary}>
          <Text style={s.summaryLabel}>IN SHORT</Text>
          <Text style={s.summaryText}>{article.summary}</Text>
        </View>
        {article.sections.map((sec, index) => (
          <Section key={`${sec.heading}-${index}`} heading={sec.heading} body={sec.body} />
        ))}
        <Pressable
          style={({ pressed }) => [s.save, pressed && !saving && s.pressed]}
          onPress={onToggleSave}
          disabled={saving}
          accessibilityRole="button"
          accessibilityLabel={saving ? 'Updating saved article' : saved ? 'Remove saved article' : 'Save Article'}
          accessibilityState={{ disabled: saving, selected: saved }}
        >
          {saving ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Bookmark size={18} color="#fff" fill={saved ? '#fff' : 'none'} />
              <Text style={s.saveText}>{saved ? 'Saved' : 'Save Article'}</Text>
            </>
          )}
        </Pressable>
        <Text style={s.disclaimer}>
          True Diet content is general nutrition education and is not medical advice. Discuss individual
          needs with a qualified professional.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, width: '100%', backgroundColor: colors.softBlue, alignItems: 'center' },
  content: { width: '100%', maxWidth: CONTENT_MAX_WIDTH, alignSelf: 'center', padding: 24, paddingBottom: 50, backgroundColor: colors.background },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  loadingText: { fontFamily: 'Roboto', fontSize: 13, color: colors.textSecondary, marginTop: 10 },
  back: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', marginBottom: 27 },
  eyebrow: { fontFamily: 'Roboto', color: colors.greenInk, fontSize: 10, fontWeight: '700', letterSpacing: 1.4 },
  title: { fontFamily: 'Roboto', fontSize: 30, lineHeight: 40, fontWeight: '700', color: colors.text, marginTop: 9 },
  meta: { fontFamily: 'Roboto', fontSize: 12, color: colors.textSecondary, marginTop: 10 },
  summary: { backgroundColor: colors.softGreen, borderRadius: 20, padding: 20, marginTop: 25 },
  summaryLabel: { fontFamily: 'Roboto', fontSize: 10, letterSpacing: 1.2, fontWeight: '700', color: colors.greenInk },
  summaryText: { fontFamily: 'Roboto', fontSize: 15, lineHeight: 23, color: colors.text, marginTop: 8 },
  section: { marginTop: 30 },
  sectionTitle: { fontFamily: 'Roboto', fontSize: 21, fontWeight: '700', color: colors.text, marginBottom: 9 },
  sectionBody: { fontFamily: 'Roboto', fontSize: 15, lineHeight: 25, color: colors.textSecondary },
  save: { minHeight: 56, paddingVertical: 14, borderRadius: 17, backgroundColor: colors.deepTeal, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 34 },
  saveText: { fontFamily: 'Roboto', fontSize: 15, fontWeight: '700', color: '#fff', marginLeft: 8 },
  pressed: { opacity: 0.82 },
  disclaimer: { fontFamily: 'Roboto', fontSize: 10, lineHeight: 16, color: colors.textSecondary, marginTop: 18 },
  stateCard: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 20, padding: 24, alignItems: 'center' },
  stateTitle: { fontFamily: 'Roboto', fontSize: 18, fontWeight: '700', color: colors.text, textAlign: 'center' },
  stateCopy: { fontFamily: 'Roboto', fontSize: 13, lineHeight: 20, color: colors.textSecondary, textAlign: 'center', marginTop: 8 },
  retry: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, marginTop: 8 },
  retryText: { fontFamily: 'Roboto', fontSize: 13, fontWeight: '700', color: colors.deepTeal },
});
