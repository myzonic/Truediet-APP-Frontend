import React, { useEffect, useRef, useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { CONTENT_MAX_WIDTH } from '../../theme/layout';
import { ArrowLeft, Bookmark, LockKeyhole } from 'lucide-react-native';
import { colors } from '../../theme/colors';
import { useResponsiveContentStyle } from '../../theme/responsive';
import { findArticle, findArticleByTitle, LearnArticle } from '../../lib/learnContent';
import { loadArticleDetail } from '../../lib/contentLibrary';
import { loadSavedContent, saveContent, unsaveContent } from '../../lib/content';
import { FONT_ALIASES } from '../../theme/typography';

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
  const [notFound, setNotFound] = useState(false);
  const [locked, setLocked] = useState(false);
  const [offlineCopy, setOfflineCopy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const savingRef = useRef(false);
  const contentStyle = useResponsiveContentStyle(s.content);

  useEffect(() => {
    let active = true;
    const localMatch = findArticle(params.articleId) || findArticleByTitle(params.title);

    setLoading(true);
    setLoadFailed(false);
    setNotFound(false);
    setLocked(false);
    setOfflineCopy(false);
    setArticle(null);
    setSaved(false);

    (async () => {
      try {
        const result = await loadArticleDetail(params.articleId || params.title || '');
        if (!active) return;

        // 403 from the detail endpoint: the body stays on the server. Never
        // fall back to the embedded copy here, or entitlement would be bypassed.
        if (result.status === 'locked') {
          setLocked(true);
          setTopicTitle(params.title || localMatch?.article.title || '');
          return;
        }

        // 404 or a network/server failure may fall back to the verified
        // embedded article, but only when one exists for these params.
        const nextArticle =
          result.status === 'loaded'
            ? result.article
            : localMatch?.article ?? null;

        if (!nextArticle) {
          if (result.status === 'not_found') setNotFound(true);
          else setLoadFailed(true);
          return;
        }

        setArticle(nextArticle);
        setTopicTitle(
          params.category ||
          (result.status === 'loaded' ? result.category : localMatch?.topic.title) ||
          ''
        );
        if (result.status === 'error') setOfflineCopy(true);

        const savedItems = await loadSavedContent().catch(() => []);
        if (active) setSaved(isSaved(savedItems, savedIdFor(nextArticle)));
      } catch {
        if (!active) return;
        if (localMatch) {
          setArticle(localMatch.article);
          setTopicTitle(params.category || localMatch.topic.title);
          setOfflineCopy(true);
        } else {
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
    // The ref blocks a second tap that lands before React re-renders the
    // disabled button, so one article can never be saved twice.
    if (savingRef.current || !article) return;
    savingRef.current = true;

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
          subtitle: `${topicTitle} · ${article.readTime} read`,
          route: 'Article',
          type: 'article',
        });
        setSaved(true);
        Alert.alert('Saved', 'This article was added to your saved content.');
      }
    } catch (e: any) {
      Alert.alert(wasSaved ? 'Could not remove' : 'Could not save', e?.message || 'Please try again.');
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={s.safe}>
        <View style={s.loading}>
          <ActivityIndicator color={colors.deepTeal} accessibilityLabel="Loading article" />
          <Text style={s.loadingText}>Loading article…</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (locked) {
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
          <Text style={s.eyebrow}>PREMIUM ARTICLE</Text>
          <Text style={s.title} accessibilityRole="header">{topicTitle || 'This article'}</Text>
          <View style={s.stateCard}>
            <LockKeyhole size={30} color={colors.deepTeal} />
            <Text style={s.stateTitle}>This article is part of True Diet membership.</Text>
            <Text style={s.stateCopy}>Upgrade to read the full article and the rest of the premium library. Your saved articles stay in your library.</Text>
            <Pressable
              style={({ pressed }) => [s.lockCta, pressed && s.pressed]}
              onPress={() => navigation.navigate('FreePremium')}
              accessibilityRole="button"
              accessibilityLabel="View membership options"
            >
              <Text style={s.lockCtaText}>View membership options</Text>
            </Pressable>
          </View>
        </ScrollView>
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
              {notFound ? 'Article not found.' : "We couldn't load this article."}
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
        {topicTitle ? <Text style={s.eyebrow}>{topicTitle.toUpperCase()}</Text> : null}
        <Text style={s.title} accessibilityRole="header">{article.title}</Text>
        <Text style={s.meta}>{article.readTime} read</Text>
        {offlineCopy ? (
          <Text style={[s.meta, { color: colors.orangeInk }]}>Showing the saved copy. Live content could not be loaded.</Text>
        ) : null}
        {article.summary ? (
          <View style={s.summary}>
            <Text style={s.summaryLabel}>IN SHORT</Text>
            <Text style={s.summaryText}>{article.summary}</Text>
          </View>
        ) : null}
        {article.sections.length ? (
          article.sections.map((sec, index) => (
            <Section key={`${sec.heading}-${index}`} heading={sec.heading} body={sec.body} />
          ))
        ) : (
          <Text style={[s.sectionBody, { marginTop: 24 }]}>The full article is not available right now. Please try again later.</Text>
        )}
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
  loadingText: { fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400', fontSize: 13, color: colors.textSecondary, marginTop: 10 },
  back: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', marginBottom: 27 },
  eyebrow: { fontFamily: FONT_ALIASES.chivo[700], color: colors.greenInk, fontSize: 10, fontWeight: '700', letterSpacing: 1.4 },
  title: { fontFamily: FONT_ALIASES.pliant[700], fontSize: 30, lineHeight: 40, fontWeight: '700', color: colors.text, marginTop: 9 },
  meta: { fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400', fontSize: 12, color: colors.textSecondary, marginTop: 10 },
  summary: { backgroundColor: colors.softGreen, borderRadius: 20, padding: 20, marginTop: 25 },
  summaryLabel: { fontFamily: FONT_ALIASES.chivo[600], fontSize: 10, letterSpacing: 1.2, fontWeight: '600', color: colors.greenInk },
  summaryText: { fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400', fontSize: 15, lineHeight: 23, color: colors.text, marginTop: 8 },
  section: { marginTop: 30 },
  sectionTitle: { fontFamily: FONT_ALIASES.chivo[700], fontSize: 21, fontWeight: '700', color: colors.text, marginBottom: 9 },
  sectionBody: { fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400', fontSize: 15, lineHeight: 25, color: colors.textSecondary },
  save: { minHeight: 56, paddingVertical: 14, borderRadius: 17, backgroundColor: colors.deepTeal, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 34 },
  saveText: { fontFamily: FONT_ALIASES.sofia[700], fontSize: 15, fontWeight: '700', color: '#fff', marginLeft: 8 },
  pressed: { opacity: 0.82 },
  disclaimer: { fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400', fontSize: 10, lineHeight: 16, color: colors.textSecondary, marginTop: 18 },
  stateCard: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 20, padding: 24, alignItems: 'center' },
  stateTitle: { fontFamily: FONT_ALIASES.pliant[800], fontSize: 18, fontWeight: '800', color: colors.text, textAlign: 'center', marginTop: 12 },
  stateCopy: { fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400', fontSize: 13, lineHeight: 20, color: colors.textSecondary, textAlign: 'center', marginTop: 8 },
  retry: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, marginTop: 8 },
  retryText: { fontFamily: FONT_ALIASES.sofia[700], fontSize: 13, fontWeight: '700', color: colors.deepTeal },
  lockCta: { minHeight: 50, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: colors.deepTeal, paddingHorizontal: 20, marginTop: 18 },
  lockCtaText: { fontFamily: FONT_ALIASES.sofia[700], fontSize: 14, fontWeight: '700', color: '#fff', textAlign: 'center' },
});
