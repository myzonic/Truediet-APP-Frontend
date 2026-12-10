import { loadContent, ContentSummary } from './content';
import { API_BASE_URL, apiFetch } from './api-client';
import { learnTopics, LearnArticle, LearnTopic } from './learnContent';
import { myths, Myth } from './mythContent';
import { recipes, Recipe } from './recipeContent';

export type { LearnArticle, LearnTopic, Myth, Recipe };

/**
 * The content library is served by the backend so the database is the source
 * of truth. The embedded copy is kept as an offline fallback so the app still
 * works without a connection - it is never presented as live data.
 */

export interface ContentDetail extends ContentSummary {}

let cached: { items: ContentDetail[]; fetchedAt: number } | null = null;
let inflight: Promise<ContentDetail[]> | null = null;
const CACHE_MS = 5 * 60 * 1000;

async function fetchAll(): Promise<ContentDetail[]> {
  if (cached && Date.now() - cached.fetchedAt < CACHE_MS) {
    return cached.items;
  }
  // Screens such as Home ask for several libraries at once. Share one request
  // instead of fetching the same catalogue in parallel.
  if (inflight) return inflight;

  inflight = (async () => {
    const items = await loadContent(undefined, undefined);
    cached = { items: items as ContentDetail[], fetchedAt: Date.now() };
    return cached.items;
  })();

  try {
    return await inflight;
  } finally {
    inflight = null;
  }
}

export function clearContentCache(): void {
  cached = null;
  inflight = null;
}

// ---------------------------------------------------------------- markdown
function stripTitle(body: string): { title: string; rest: string } {
  const lines = body.split('\n');
  const title = (lines[0] ?? '').replace(/^#\s*/, '').trim();
  return { title, rest: lines.slice(1).join('\n').trim() };
}

function parseSections(body: string): { heading: string; body: string }[] {
  const sections: { heading: string; body: string }[] = [];
  const pattern = /^##\s+(.+)$/gm;
  let match: RegExpExecArray | null;
  const marks: { heading: string; index: number; end: number }[] = [];

  while ((match = pattern.exec(body)) !== null) {
    marks.push({ heading: match[1].trim(), index: match.index, end: match.index + match[0].length });
  }

  for (let i = 0; i < marks.length; i++) {
    const start = marks[i].end;
    const end = i + 1 < marks.length ? marks[i + 1].index : body.length;
    // The seed appends the education disclaimer as a blockquote at the end of
    // the body. Screens render their own disclaimer, so drop the duplicate.
    const text = body
      .slice(start, end)
      .replace(/\n*>\s*True Diet provides education[^\n]*/gi, '')
      .trim();
    sections.push({ heading: marks[i].heading, body: text });
  }
  return sections;
}

// Resource bodies are seeded as simple markdown (title + subtitle + disclaimer)
// and may also carry optional "## Section" headings. Exported so Resource Detail
// can render clean sections instead of literal '#' / '>' characters.
export function parseResourceSections(body?: string, subtitle?: string): { heading: string; body: string }[] {
  if (!body) return [];
  const { rest } = stripTitle(body);
  const sections = parseSections(rest);
  if (sections.length) return sections;
  const intro = rest.replace(/\n*>\s*True Diet provides education[^\n]*/gi, '').trim();
  if (!intro) return [];
  const normalize = (value: string) => value.trim().toLowerCase().replace(/[.!]+$/, '');
  if (subtitle && normalize(intro) === normalize(subtitle)) return [];
  return [{ heading: 'Overview', body: intro }];
}

function paragraphs(text: string): string[] {
  return text
    .split('\n\n')
    .map((p) => p.trim())
    .filter(Boolean);
}

function minutesFrom(text: string | undefined): number | undefined {
  if (!text) return undefined;
  const found = text.match(/(\d+)\s*min/i);
  return found ? Number(found[1]) : undefined;
}

// ---------------------------------------------------------------- topics

/**
 * The Education Hub presents the curriculum in this order. The API orders by
 * publish date, so without this the newest topic (Peptides & Supplements)
 * appears first and the foundational topics end up at the bottom.
 */
const TOPIC_ORDER = [
  'Nutrition Basics',
  'Calories & Energy Balance',
  'Macronutrients',
  'Food Labels',
  'Myths & Misinformation',
  'Peptides & Supplements',
];

function topicRank(title: string): number {
  const index = TOPIC_ORDER.indexOf(title);
  return index === -1 ? TOPIC_ORDER.length : index;
}

export async function loadTopics(): Promise<LearnTopic[]> {
  try {
    const items = await fetchAll();
    const topics = items.filter((item) => item.type === 'topic');
    if (!topics.length) return learnTopics;

    const articles = items.filter((item) => item.type === 'article');
    return topics
      .map((topic) => {
        const topicBody = topic.body || '';
        const intro = paragraphs(topicBody).filter((p) => !p.startsWith('>'))[0] || '';
        const own = articles.filter((article) => article.category === topic.title);
        return {
          slug: topic.slug.replace(/^topic-/, ''),
          title: topic.title,
          subtitle: topic.subtitle,
          intro,
          articles: own.map(toArticle),
        };
      })
      .sort((a, b) => topicRank(a.title) - topicRank(b.title));
  } catch {
    return learnTopics;
  }
}

function toArticle(item: ContentDetail): LearnArticle {
  const body = item.body || '';
  const { rest } = stripTitle(body);
  const parts = paragraphs(rest);
  const summary = parts.find((p) => !p.startsWith('>') && !p.startsWith('##')) || '';
  const sections = parseSections(rest).map((s) => ({ heading: s.heading, body: s.body }));
  const id = item.slug.replace(/^article-/, '');
  return {
    id,
    title: item.title,
    readTime: `${minutesFrom(item.subtitle) ?? minutesFrom(item.durationMinutes?.toString()) ?? 5} min`,
    summary,
    sections,
  };
}

export async function loadArticle(slugOrId: string): Promise<LearnArticle | null> {
  try {
    const items = await fetchAll();
    const match = items.find(
      (item) =>
        item.type === 'article' &&
        (item.slug === `article-${slugOrId}` || item.slug === slugOrId || item.id === slugOrId)
    );
    if (match) return toArticle(match);
  } catch {
    // fall through to the embedded copy
  }
  return null;
}

export type ArticleLoadResult =
  | { status: 'loaded'; article: LearnArticle; category?: string; isPremium: boolean }
  | { status: 'locked'; isPremium: true }
  | { status: 'not_found' }
  | { status: 'error'; message: string };

/**
 * Loads one article from the detail endpoint, which is also the only endpoint
 * that enforces premium entitlement. A 403 is reported as `locked` so the
 * screen can show the membership state without ever receiving the body.
 */
export async function loadArticleDetail(slugOrId: string): Promise<ArticleLoadResult> {
  const value = slugOrId.trim();
  if (!value) return { status: 'not_found' };
  const slug = value.startsWith('article-') ? value : `article-${value}`;

  try {
    const res = await apiFetch<{ item?: any }>(`/api/content/${encodeURIComponent(slug)}`);
    const item = res?.item;
    if (!item) return { status: 'not_found' };
    return {
      status: 'loaded',
      article: toArticle({ ...item, body: item.body || '' }),
      category: item.category,
      isPremium: Boolean(item.isPremium),
    };
  } catch (error: any) {
    if (error?.status === 403) return { status: 'locked', isPremium: true };
    if (error?.status === 404) return { status: 'not_found' };
    return { status: 'error', message: error?.message || 'Could not load this article.' };
  }
}

// ---------------------------------------------------------------- myths
export async function loadMyths(): Promise<Myth[]> {
  try {
    const items = await fetchAll();
    const dbMyths = items.filter((item) => item.type === 'myth');
    if (!dbMyths.length) return myths;

    return dbMyths.map((item) => {
      const body = item.body || '';
      const { rest } = stripTitle(body);
      const parts = paragraphs(rest);
      const label = item.subtitle || '';
      const short = parts.find((p) => !p.startsWith('>') && !p.startsWith('##') && !p.startsWith('**')) || '';
      const section = (heading: string) =>
        parseSections(rest).find((s) => s.heading.toLowerCase() === heading.toLowerCase())?.body ||
        '';
      return {
        id: item.slug.replace(/^myth-/, ''),
        claim: item.title,
        label,
        short,
        whatIsTrue: section('What is true'),
        whyItSpreads: section('Why it spreads'),
        evidence: section('The evidence'),
        takeaway: section('Takeaway'),
      };
    });
  } catch {
    return myths;
  }
}

// ---------------------------------------------------------------- recipes
function mapRecipeItem(item: any): Recipe {
  const body = item.body || '';
  const { rest } = stripTitle(body);
  const sections = parseSections(rest);
  const whyItWorks = sections.find((s) => s.heading.toLowerCase() === 'why it works')?.body || '';
  const ingredients = (sections.find((s) => s.heading.toLowerCase() === 'ingredients')?.body || '')
    .split('\n')
    .map((line) => line.replace(/^[-*]\s*/, '').trim())
    .filter(Boolean);
  const steps = (sections.find((s) => s.heading.toLowerCase() === 'method')?.body || '')
    .split('\n')
    .map((line) => line.replace(/^\d+[.)]\s*/, '').trim())
    .filter(Boolean);
  const tip = sections.find((s) => s.heading.toLowerCase() === 'tip')?.body || '';
  const [time, category] = item.subtitle.split('·').map((part: string) => part.trim());
  return {
    id: item.slug.replace(/^recipe-/, ''),
    title: item.title,
    time: time || `${minutesFrom(item.subtitle) ?? 20} min`,
    category: category || item.category || 'Recipe',
    whyItWorks,
    ingredients,
    steps,
    tip,
  };
}

export interface RecipesLoadResult {
  items: Recipe[];
  /** 'api' when the database list was used, 'local' for the offline fallback. */
  source: 'api' | 'local';
}

/**
 * Loads recipes and reports where they came from so the list screen can be
 * honest about offline fallback without presenting it as live data.
 */
export async function loadRecipesWithStatus(): Promise<RecipesLoadResult> {
  try {
    const items = await fetchAll();
    const dbRecipes = items.filter((item) => item.type === 'recipe');
    if (!dbRecipes.length) return { items: recipes, source: 'local' };
    return { items: dbRecipes.map(mapRecipeItem), source: 'api' };
  } catch {
    return { items: recipes, source: 'local' };
  }
}

export async function loadRecipes(): Promise<Recipe[]> {
  const { items } = await loadRecipesWithStatus();
  return items;
}

// ---------------------------------------------------------------- library lists
export interface LibraryItem {
  id: string;
  title: string;
  subtitle: string;
  category?: string;
  slug: string;
  /** Content type from the API (`webinar`, `class`, `resource`, ...). */
  type?: string;
  durationMinutes?: number;
  /** Episode number for podcasts; newest-first ordering uses it. */
  episodeNumber?: number;
  isPremium: boolean;
  /** Direct video URL for a recorded class/webinar, when it has been published. */
  mediaUrl?: string;
  /** Direct audio URL for a podcast episode, when it has been published. */
  listenUrl?: string;
  /** Scheduled start time for a live webinar, when the publisher set one. */
  startsAt?: string;
}

export async function loadLibrary(
  type: string,
  options: { throwOnError?: boolean } = {}
): Promise<LibraryItem[]> {
  try {
    const items = await loadContent(type, undefined);
    if (!items.length) return [];
    return items.map((item) => ({
      id: item.slug,
      slug: item.slug,
      title: item.title,
      subtitle: item.subtitle,
      category: item.category,
      type: item.type,
      durationMinutes: item.durationMinutes,
      isPremium: item.isPremium,
      mediaUrl: item.mediaUrl,
      listenUrl: item.listenUrl,
      episodeNumber: item.episodeNumber,
      startsAt: item.startsAt,
    }));
  } catch (error) {
    // Screens that render a retry state call this with throwOnError so an
    // offline library is not presented as an empty catalogue.
    if (options.throwOnError) throw error;
    return [];
  }
}

// ---------------------------------------------------------------- resource hub helpers

export interface ResourceCategory {
  id: string;
  slug: string;
  title: string;
  description: string;
  icon: string;
}

/**
 * Resource content stores the category slug (`meal-planning`) so the category
 * pages and search can filter on a stable key. The cards and detail need the
 * human title, never the raw slug.
 */
const RESOURCE_CATEGORY_LABELS: Record<string, string> = {
  'meal-planning': 'Meal Planning',
  'grocery-shopping': 'Grocery Shopping',
  'nutrition-reference': 'Nutrition Reference',
  'mindful-eating': 'Mindful Eating',
  'habits-worksheets': 'Habits & Worksheets',
};

export function resourceCategoryLabel(category?: string): string {
  const value = (category || '').trim();
  if (!value) return '';
  return RESOURCE_CATEGORY_LABELS[value.toLowerCase()] || value;
}

export async function loadResourceCategories(
  options: { throwOnError?: boolean } = {}
): Promise<ResourceCategory[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/resource/categories`);
    if (!res.ok) throw new Error(`Request failed with status ${res.status}`);
    const data = (await res.json()) as { items?: ResourceCategory[] };
    return Array.isArray(data.items) ? data.items : [];
  } catch (error) {
    if (options.throwOnError) throw error;
    return [];
  }
}

export type ResourceLoadResult =
  | { status: 'loaded'; resource: LibraryItem & { body?: string } }
  | { status: 'locked' }
  | { status: 'unauthorized' }
  | { status: 'not_found' }
  | { status: 'error'; message: string };

export type ContentLoadResult =
  | { status: 'loaded'; item: ContentSummary }
  | { status: 'locked' }
  | { status: 'unauthorized' }
  | { status: 'not_found' }
  | { status: 'error'; message: string };

function toLibraryItem(item: any): LibraryItem & { body?: string } {
  return {
    id: item.slug,
    slug: item.slug,
    title: item.title,
    subtitle: item.subtitle,
    category: item.category,
    type: item.type,
    durationMinutes: item.durationMinutes,
    episodeNumber: item.episodeNumber,
    isPremium: Boolean(item.isPremium),
    body: item.body,
    mediaUrl: item.mediaUrl,
    listenUrl: item.listenUrl,
    startsAt: item.startsAt,
  };
}

/**
 * Loads one resource from the detail endpoint, which is also the only endpoint
 * that enforces premium entitlement. 403 is reported as `locked` so the screen
 * can show the membership state without ever receiving the body; 404 is kept
 * distinct from a transient failure so a missing resource is not presented as
 * a network error (and vice versa).
 */
export async function loadResourceDetail(slug: string): Promise<ResourceLoadResult> {
  const value = slug.trim();
  if (!value) return { status: 'not_found' };

  try {
    // Sent through apiFetch so the bearer token reaches the subscription-gated
    // detail endpoint; without it premium resources always 401'd. A 401 here is
    // an expected anonymous outcome, so it is rendered by the screen rather
    // than triggering the global sign-out redirect.
    const data = await apiFetch<{ item?: any }>(`/api/content/${encodeURIComponent(value)}`, {
      method: 'GET',
      skipUnauthorizedHandler: true,
    });
    const item = data?.item;
    if (!item) return { status: 'not_found' };
    return { status: 'loaded', resource: toLibraryItem(item) };
  } catch (error: any) {
    // An anonymous visitor is not a network failure. Keeping 401 distinct lets
    // the detail screen ask the member to sign in instead of offering a retry
    // that can never succeed.
    if (error?.status === 401) return { status: 'unauthorized' };
    // Only a payment-required 403 means the resource is gated. Other 403s
    // (for example an unverified email) are real failures, not an upsell.
    if (error?.status === 403 && error?.code === 'payment_required') {
      return { status: 'locked' };
    }
    if (error?.status === 404) return { status: 'not_found' };
    return { status: 'error', message: error?.message || 'Could not load this resource.' };
  }
}

/**
 * Loads any content item by slug (webinar/class/podcast/etc.) using the same
 * entitlement-aware detail endpoint. This keeps premium gating and 401/403/404
 * handling consistent with resource detail without inventing endpoints.
 */
export async function loadContentDetail(slug: string): Promise<ContentLoadResult> {
  const value = slug.trim();
  if (!value) return { status: 'not_found' };
  try {
    const data = await apiFetch<{ item?: any }>(`/api/content/${encodeURIComponent(value)}`, {
      method: 'GET',
      skipUnauthorizedHandler: true,
    });
    const item = data?.item;
    if (!item) return { status: 'not_found' };
    return { status: 'loaded', item: item as ContentSummary };
  } catch (error: any) {
    if (error?.status === 401) return { status: 'unauthorized' };
    if (error?.status === 403 && error?.code === 'payment_required') return { status: 'locked' };
    if (error?.status === 404) return { status: 'not_found' };
    return { status: 'error', message: error?.message || 'Could not load this content.' };
  }
}

async function loadResourceList(
  path: string,
  limit: number,
  options: { throwOnError?: boolean }
): Promise<LibraryItem[]> {
  try {
    const res = await fetch(`${API_BASE_URL}${path}?limit=${limit}`);
    if (!res.ok) throw new Error(`Request failed with status ${res.status}`);
    const data = (await res.json()) as { items?: any[] };
    return (Array.isArray(data.items) ? data.items : []).map((item: any) => ({
      id: item.slug,
      slug: item.slug,
      title: item.title,
      subtitle: item.subtitle,
      category: item.category,
      type: item.type,
      durationMinutes: item.durationMinutes,
      isPremium: item.isPremium,
    }));
  } catch (error) {
    if (options.throwOnError) throw error;
    return [];
  }
}

export async function loadResourceFeatured(
  limit = 6,
  options: { throwOnError?: boolean } = {}
): Promise<LibraryItem[]> {
  return loadResourceList('/api/resource/featured', limit, options);
}

export async function loadResourceRecentlyAdded(
  limit = 6,
  options: { throwOnError?: boolean } = {}
): Promise<LibraryItem[]> {
  return loadResourceList('/api/resource/recently-added', limit, options);
}

export async function loadResourceRecommended(
  limit = 6,
  options: { throwOnError?: boolean } = {}
): Promise<LibraryItem[]> {
  return loadResourceList('/api/resource/recommended', limit, options);
}

export async function searchResources(q?: string, type?: string, category?: string): Promise<LibraryItem[]> {
  const items = await loadLibrary(type || 'resource');
  const needle = (q || '').trim().toLowerCase();
  const filtered = needle
    ? items.filter(
        (item) =>
          item.title.toLowerCase().includes(needle) ||
          item.subtitle.toLowerCase().includes(needle) ||
          (item.category || '').toLowerCase().includes(needle)
      )
    : items;
  const catFiltered = category
    ? filtered.filter(
        (item) => Boolean(item.category) && item.category!.toLowerCase() === category!.toLowerCase()
      )
    : filtered;
  return catFiltered.map((item) => ({ ...item }));
}
