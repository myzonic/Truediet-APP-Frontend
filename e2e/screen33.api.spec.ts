import { expect, test } from '@playwright/test';

/**
 * Screen 33 - Saved Content: API audit on the isolated QA stack.
 *
 * Uses synthetic users qa-user-07 / qa-user-08 and a seeded content slug.
 * The saved list is owner-scoped and unsave is idempotent per the spec.
 */
const API = 'http://127.0.0.1:3100';
const SLUG = 'podcast-episode-12-why-nutrition-trends-feel-convincing';

test.describe('Screen 33 saved content', () => {
  test('saved content requires authentication', async ({ request }) => {
    expect((await request.get(`${API}/api/saved`)).status()).toBe(401);
    expect((await request.delete(`${API}/api/saved/${SLUG}`)).status()).toBe(401);
  });

  test('save, list and unsave round-trip', async ({ request }) => {
    const auth = { authorization: 'Bearer qa-token-07' };

    const saved = await request.post(`${API}/api/saved`, { headers: auth, data: { contentId: SLUG } });
    expect([200, 201]).toContain(saved.status());

    const list = await request.get(`${API}/api/saved`, { headers: auth });
    expect(list.status()).toBe(200);
    const { items } = await list.json();
    const row = (items as any[]).find((i) => i.slug === SLUG);
    expect(row).toBeTruthy();
    // The app navigates using the returned route.
    expect(row.route).toBeTruthy();

    const removed = await request.delete(`${API}/api/saved/${SLUG}`, { headers: auth });
    expect(removed.status()).toBe(200);
    expect((await removed.json()).saved).toBe(false);

    const after = await request.get(`${API}/api/saved`, { headers: auth });
    expect(((await after.json()).items as any[]).map((i) => i.slug)).not.toContain(SLUG);
  });

  test("one member never sees another member's saves", async ({ request }) => {
    const owner = { authorization: 'Bearer qa-token-07' };
    const other = { authorization: 'Bearer qa-token-08' };

    await request.post(`${API}/api/saved`, { headers: owner, data: { contentId: SLUG } });
    const otherList = await request.get(`${API}/api/saved`, { headers: other });
    const otherItems = (await otherList.json()).items as any[];
    expect(otherItems.map((i) => i.slug)).not.toContain(SLUG);

    // Owner cleanup so later runs start clean.
    await request.delete(`${API}/api/saved/${SLUG}`, { headers: owner });
  });
});
