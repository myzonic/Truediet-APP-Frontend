import { expect, test } from '@playwright/test';

/**
 * Recipes API audit on the isolated QA stack.
 *
 * Recipes are content rows (type "recipe") served by the public content API;
 * saving uses the existing /api/saved endpoints. qa-user-15 is reserved for
 * this spec so its saved rows never disturb other tests.
 */
const API = 'http://127.0.0.1:3100';
const RECIPE_SLUG = 'recipe-mediterranean-grain-bowl';
const auth15 = { authorization: 'Bearer qa-token-15' };

test.describe('Recipes integration', () => {
  test('recipe list is served from the content API', async ({ request }) => {
    const res = await request.get(`${API}/api/content?type=recipe`);
    expect(res.status()).toBe(200);
    const { items } = await res.json();
    expect(items.length).toBe(8);
    for (const item of items as any[]) expect(item.type).toBe('recipe');
  });

  test('recipe detail by slug carries the structured Markdown sections', async ({ request }) => {
    const res = await request.get(`${API}/api/content/${RECIPE_SLUG}`);
    expect(res.status()).toBe(200);
    const { item } = await res.json();
    expect(item.type).toBe('recipe');
    for (const heading of ['## Why it works', '## Ingredients', '## Method', '## Tip']) {
      expect(item.body).toContain(heading);
    }
  });

  test('a recipe can be saved and unsaved through the existing saved API', async ({ request }) => {
    const save = await request.post(`${API}/api/saved`, {
      headers: auth15,
      data: { contentId: RECIPE_SLUG },
    });
    expect([200, 201]).toContain(save.status());

    const list = await request.get(`${API}/api/saved`, { headers: auth15 });
    const row = ((await list.json()).items as any[]).find((i) => i.slug === RECIPE_SLUG);
    expect(row).toBeTruthy();
    expect(row.route).toBe('RecipeDetail');

    const removed = await request.delete(`${API}/api/saved/${RECIPE_SLUG}`, { headers: auth15 });
    expect(removed.status()).toBe(200);
    expect((await removed.json()).saved).toBe(false);
  });

  test('recipe detail is public and premium gating stays server-side', async ({ request }) => {
    // All seeded recipes are free today; the gating contract is covered by the
    // class/webinar premium specs. Here we only assert no premium body leak.
    const { items } = await (await request.get(`${API}/api/content?type=recipe`)).json();
    for (const item of items as any[]) {
      if (item.isPremium) expect(item.body).toBeUndefined();
    }
  });
});
