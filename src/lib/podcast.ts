/**
 * Pure helpers for Screen 29 (Podcast Episode Details).
 *
 * Kept free of React Native imports so the logic can be unit-tested with
 * `node --test` without a renderer.
 */

/**
 * Returns the URL only when it is a well-formed `https:` URL with a hostname.
 * Rejects http, javascript, file, data, malformed, empty and host-less values.
 */
export function safeHttpsUrl(value?: string | null): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:') return null;
  if (!url.hostname) return null;
  return url.toString();
}

export type PodcastResolution =
  | { slug: string }
  | { error: 'missing' | 'not_found' | 'ambiguous' };

/**
 * Resolves the canonical episode slug from route params.
 *
 * - `slug` wins when present (Podcast Listing and Search pass it).
 * - `id` may be the full slug or the legacy stripped id (the `podcast-` prefix
 *   removed by older Podcast Listing builds). Only an unambiguous match against
 *   real records is accepted.
 * - `title` (Saved Content only stores a title) is a last resort, never a
 *   permanent identifier: an exact unique title matches, duplicates are
 *   reported as ambiguous instead of guessing.
 */
export function resolvePodcastSlugFromEpisodes(
  episodes: Array<{ slug: string; title: string }>,
  params: { slug?: unknown; id?: unknown; title?: unknown }
): PodcastResolution {
  const slug = typeof params.slug === 'string' ? params.slug.trim() : '';
  if (slug) return { slug };

  const id = typeof params.id === 'string' ? params.id.trim() : '';
  const title = typeof params.title === 'string' ? params.title.trim() : '';
  if (!id && !title) return { error: 'missing' };

  if (id) {
    const matches = episodes.filter((e) => e.slug === id || e.slug === `podcast-${id}`);
    if (matches.length === 1) return { slug: matches[0].slug };
    if (matches.length > 1) return { error: 'ambiguous' };
    return { error: 'not_found' };
  }

  const byTitle = episodes.filter((e) => e.title === title);
  if (byTitle.length === 1) return { slug: byTitle[0].slug };
  if (byTitle.length > 1) return { error: 'ambiguous' };
  return { error: 'not_found' };
}

/**
 * Light Markdown-ish cleanup of the stored episode body for display: drops
 * heading markers and quote markers but never invents or removes content.
 */
export function cleanEpisodeNotes(body?: string | null): string {
  if (typeof body !== 'string') return '';
  return body
    .split(/\r?\n/)
    .map((line) => line.replace(/^#\s+/, '').replace(/^>\s?/, ''))
    .join('\n')
    .trim();
}
