import { expect, test } from '@playwright/test';

/**
 * Screen 28 - Podcast Listing: API audit against the isolated QA stack.
 * Seeded episodes: 12 (28 min), 11 (31 min), 10 (24 min). Podcasts are free.
 */
const API = 'http://127.0.0.1:3100';
const EPISODE_12 = 'podcast-episode-12-why-nutrition-trends-feel-convincing';

test.describe('Screen 28 podcast listing', () => {
  test('podcast list is public and exposes episode numbers for ordering', async ({ request }) => {
    const res = await request.get(`${API}/api/content?type=podcast`);
    expect(res.status()).toBe(200);
    const { items } = await res.json();
    expect(items.length).toBeGreaterThanOrEqual(3);
    for (const item of items as any[]) expect(item.type).toBe('podcast');
    const numbers = (items as any[]).map((i) => i.episodeNumber);
    expect(numbers).toEqual(expect.arrayContaining([12, 11, 10]));
  });

  test('podcast detail is public and returns the episode body', async ({ request }) => {
    const res = await request.get(`${API}/api/content/${EPISODE_12}`);
    expect(res.status()).toBe(200);
    const { item } = await res.json();
    expect(item.type).toBe('podcast');
    expect(item.title).toContain('Episode 12');
    expect(item.body).toContain('Episode 12');
  });
});
