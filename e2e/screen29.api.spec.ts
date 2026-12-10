import { expect, test } from '@playwright/test';

/**
 * Screen 29 - Podcast Episode Details: API audit against the isolated QA stack.
 *
 * Fixtures (server/scripts/qa-serve-api.mjs):
 *   episode 12 -> https listen URL, episode 11 -> http listen URL,
 *   episode 10 -> no listen URL. Podcasts are free/public.
 */
const API = 'http://127.0.0.1:3100';
const EP12 = 'podcast-episode-12-why-nutrition-trends-feel-convincing';
const EP11 = 'podcast-episode-11-finding-a-flexible-meal-rhythm';
const EP10 = 'podcast-episode-10-protein-plainly';

test.describe('Screen 29 podcast episode details', () => {
  test('detail is public and returns canonical episode metadata', async ({ request }) => {
    const res = await request.get(`${API}/api/content/${EP12}`);
    expect(res.status()).toBe(200);
    const { item } = await res.json();
    expect(item.type).toBe('podcast');
    expect(item.slug).toBe(EP12);
    expect(item.episodeNumber).toBe(12);
    expect(item.listenUrl).toBe('https://qa.example/podcast/episode-12');
    expect(item.body).toBeTruthy();
    expect(Array.isArray(item.relatedIds)).toBe(true);
  });

  test('insecure listen URL is stored verbatim so the client must reject it', async ({ request }) => {
    const res = await request.get(`${API}/api/content/${EP11}`);
    expect(res.status()).toBe(200);
    const { item } = await res.json();
    expect(item.listenUrl).toBe('http://qa.example/insecure/episode-11');
  });

  test('episode without a listen URL returns none', async ({ request }) => {
    const res = await request.get(`${API}/api/content/${EP10}`);
    expect(res.status()).toBe(200);
    const { item } = await res.json();
    expect(item.listenUrl).toBeUndefined();
  });

  test('unknown episode returns 404 not_found', async ({ request }) => {
    const res = await request.get(`${API}/api/content/podcast-does-not-exist`);
    expect(res.status()).toBe(404);
    expect((await res.json()).error).toBe('not_found');
  });
});
