import React, { useEffect, useMemo, useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { CONTENT_MAX_WIDTH } from '../../theme/layout';
import { ArrowLeft, ChevronRight, Search } from 'lucide-react-native';
import { colors } from '../../theme/colors';
import { useResponsiveContentStyle } from '../../theme/responsive';
import { allArticles, searchArticles, LearnArticle, LearnTopic } from '../../lib/learnContent';
import { loadContent, ContentSummary } from '../../lib/content';
import { FONT_ALIASES } from '../../theme/typography';

const SEARCH_DEBOUNCE_MS = 300;
const MIN_QUERY_LENGTH = 2;

interface SearchResult {
  key: string;
  label: string;
  title: string;
  summary: string;
  open: () => void;
}

const TYPE_LABELS: Record<string, string> = {
  article: 'ARTICLE',
  topic: 'TOPIC',
  myth: 'NUTRITION TRUTH',
  podcast: 'PODCAST',
  webinar: 'WEBINAR',
  class: 'CLASS',
  resource: 'RESOURCE',
};

function localResult(
  navigation: any,
  topic: LearnTopic,
  article: LearnArticle
): SearchResult {
  return {
    key: `article-${article.id}`,
    label: topic.title.toUpperCase(),
    title: article.title,
    summary: article.summary,
    open: () =>
      navigation.navigate('Article', {
        articleId: article.id,
        title: article.title,
        category: topic.title,
      }),
  };
}

/** A readable preview from the article body, falling back to the subtitle. */
function summaryFor(item: ContentSummary): string {
  if (item.type !== 'article' || !item.body) return item.subtitle;
  const firstParagraph = item.body
    .split('\n')
    .map((line) => line.trim())
    .find((line) => line && !line.startsWith('#') && !line.startsWith('>'));
  return firstParagraph ? firstParagraph.replace(/[*_`]/g, '').slice(0, 220) : item.subtitle;
}

/** Convert a server search row into a tappable result for its real destination. */
function serverResult(navigation: any, item: ContentSummary): SearchResult {
  const base = {
    key: `${item.type}-${item.slug}`,
    label:
      item.type === 'article'
        ? (item.category || 'ARTICLE').toUpperCase()
        : TYPE_LABELS[item.type] || (item.category || item.type).toUpperCase(),
    title: item.title,
    summary: summaryFor(item),
  };
  const slug = item.slug.replace(/^(article|myth|podcast|topic)-/, '');

  switch (item.type) {
    case 'topic':
      return {
        ...base,
        open: () => navigation.navigate('Topic', { category: item.title, title: item.title }),
      };
    case 'myth':
      return {
        ...base,
        open: () => navigation.navigate('MythDetail', { mythId: slug, claim: item.title }),
      };
    case 'podcast':
      return {
        ...base,
        open: () =>
          navigation.navigate('PodcastDetail', { slug, title: item.title, meta: item.subtitle }),
      };
    case 'webinar':
    case 'class':
      return {
        ...base,
        open: () =>
          navigation.navigate('WebinarDetail', {
            title: item.title,
            meta: item.subtitle,
            live: item.type === 'webinar',
          }),
      };
    case 'resource':
      return {
        ...base,
        open: () => navigation.navigate('ResourceDetail', { slug: item.slug, title: item.title }),
      };
    default:
      return {
        ...base,
        open: () =>
          navigation.navigate('Article', {
            articleId: slug,
            title: item.title,
            category: item.category,
          }),
      };
  }
}

export default function SearchScreen({ navigation }: any) {
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [offline, setOffline] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  const contentStyle = useResponsiveContentStyle(s.content);

  const suggestions = useMemo(
    () => allArticles().slice(0, 4).map(({ topic, article }) => localResult(navigation, topic, article)),
    [navigation]
  );
  const showing = query.trim().length > 0;

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < MIN_QUERY_LENGTH) {
      setDebouncedQuery('');
      setResults([]);
      setError('');
      setOffline(false);
      setLoading(false);
      return;
    }
    setLoading(true);
    const timer = setTimeout(() => setDebouncedQuery(trimmed), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    if (!debouncedQuery) return;
    let active = true;
    setLoading(true);
    setError('');
    setOffline(false);

    loadContent(undefined, debouncedQuery)
      .then((items) => {
        if (!active) return;
        const supported = items.filter((item) =>
          ['article', 'topic', 'myth', 'podcast', 'webinar', 'class', 'resource'].includes(item.type)
        );
        setResults(supported.map((item) => serverResult(navigation, item)));
      })
      .catch(() => {
        if (!active) return;
        // The embedded library is a genuine offline fallback, not live data.
        const fallback = searchArticles(debouncedQuery).map(({ topic, article }) =>
          localResult(navigation, topic, article)
        );
        setResults(fallback);
        setOffline(fallback.length > 0);
        setError(
          fallback.length > 0
            ? 'The library is offline. Showing results stored on this device.'
            : 'Could not search the library. Check your connection and try again.'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [debouncedQuery, navigation, retryKey]);

  const renderCard = (result: SearchResult, index: number) => (
    <Pressable
      key={`${result.key}-${index}`}
      style={({ pressed }) => [s.card, pressed && s.pressed]}
      onPress={result.open}
      accessibilityRole="button"
      accessibilityLabel={`${result.title}. ${result.label}`}
      accessibilityHint="Opens this content"
    >
      <View style={s.cardText}>
        <Text style={s.label}>{result.label}</Text>
        <Text style={s.cardTitle}>{result.title}</Text>
        {result.summary ? <Text style={s.cardSummary}>{result.summary}</Text> : null}
      </View>
      <ChevronRight size={19} color={colors.muted} />
    </Pressable>
  );

  return (
    <SafeAreaView style={s.safe}>
      <KeyboardAvoidingView
        style={s.kav}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={{ width: '100%' }}
          contentContainerStyle={contentStyle}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          <Pressable
            style={({ pressed }) => [s.back, pressed && s.pressed]}
            onPress={() => navigation.goBack()}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            hitSlop={8}
          >
            <ArrowLeft size={22} color={colors.text} />
          </Pressable>
          <Text style={s.eyebrow}>SEARCH</Text>
          <Text style={s.title}>Find what you need.</Text>
          <Text style={s.copy}>Search articles and topics across the True Diet learning library.</Text>
          <View style={s.search}>
            <Search size={19} color={colors.muted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              autoFocus
              placeholder="Search nutrition topics"
              placeholderTextColor={colors.textSecondary}
              style={s.input}
              returnKeyType="search"
              autoCapitalize="none"
              accessibilityLabel="Search nutrition topics"
            />
          </View>

          {!showing ? (
            <View>
              <Text style={s.section} accessibilityRole="header">
                Suggested
              </Text>
              <View style={s.list}>{suggestions.map(renderCard)}</View>
            </View>
          ) : query.trim().length < MIN_QUERY_LENGTH ? (
            <Text style={s.hint}>Type at least {MIN_QUERY_LENGTH} characters to search.</Text>
          ) : loading ? (
            <View style={s.state}>
              <ActivityIndicator color={colors.deepTeal} accessibilityLabel="Searching the library" />
              <Text style={s.hint}>Searching…</Text>
            </View>
          ) : (
            <View>
              {error ? (
                <View style={s.errorBox}>
                  <Text style={s.errorText} accessibilityRole="alert">
                    {error}
                  </Text>
                  <Pressable
                    onPress={() => setRetryKey((key) => key + 1)}
                    style={({ pressed }) => [s.retry, pressed && s.pressed]}
                    accessibilityRole="button"
                    accessibilityLabel="Try the search again"
                  >
                    <Text style={s.retryText}>Try again</Text>
                  </Pressable>
                </View>
              ) : null}
              {results.length === 0 && !error ? (
                <Text style={s.empty}>No results found. Try another word or phrase.</Text>
              ) : null}
              {results.length > 0 ? (
                <>
                  {!offline ? (
                    <Text style={s.section} accessibilityRole="header">
                      Results
                    </Text>
                  ) : null}
                  <View style={s.list}>{results.map(renderCard)}</View>
                </>
              ) : null}
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.softBlue, alignItems: 'center' },
  kav: { flex: 1, width: '100%' },
  content: {
    width: '100%',
    maxWidth: CONTENT_MAX_WIDTH,
    padding: 24,
    paddingBottom: 40,
    backgroundColor: colors.background,
  },
  back: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 25,
  },
  eyebrow: { fontFamily: FONT_ALIASES.chivo[700], color: colors.greenInk, fontSize: 10, fontWeight: '700', letterSpacing: 1.4 },
  title: { fontFamily: FONT_ALIASES.pliant[700], fontSize: 30, lineHeight: 38, fontWeight: '700', color: colors.text, marginTop: 8 },
  copy: { fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400', fontSize: 14, lineHeight: 22, color: colors.textSecondary, marginTop: 9 },
  search: {
    minHeight: 52,
    paddingVertical: 12,
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    marginTop: 24,
  },
  input: { flex: 1, marginLeft: 10, fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400', fontSize: 14, color: colors.text, minHeight: 28 },
  hint: { fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400', fontSize: 13, lineHeight: 20, color: colors.textSecondary, marginTop: 18 },
  state: { alignItems: 'center', marginTop: 32 },
  section: {
    fontFamily: FONT_ALIASES.chivo[700],
    fontSize: 13,
    fontWeight: '700',
    color: colors.textSecondary,
    marginTop: 26,
    marginBottom: 14,
    letterSpacing: 0.4,
  },
  empty: { fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400', fontSize: 14, lineHeight: 22, color: colors.textSecondary, marginTop: 26 },
  errorBox: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: 16,
    marginTop: 20,
  },
  errorText: { fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400', fontSize: 13, lineHeight: 20, color: colors.textSecondary },
  retry: { minHeight: 44, justifyContent: 'center', marginTop: 4, alignSelf: 'flex-start' },
  retryText: { fontFamily: FONT_ALIASES.sofia[700], fontSize: 13, fontWeight: '700', color: colors.deepTeal },
  list: { marginTop: 18 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 11,
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardText: { flex: 1, marginRight: 10 },
  label: { fontFamily: FONT_ALIASES.sofia[700], color: colors.greenInk, fontSize: 9, letterSpacing: 1.1, fontWeight: '700' },
  cardTitle: { fontFamily: FONT_ALIASES.chivo[700], fontSize: 15, lineHeight: 21, fontWeight: '700', color: colors.text, marginTop: 6 },
  cardSummary: { fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400', fontSize: 12, lineHeight: 18, color: colors.textSecondary, marginTop: 5 },
  pressed: { opacity: 0.82 },
});
