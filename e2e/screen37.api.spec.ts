import { expect, test } from '@playwright/test';

/**
 * Screen 37 - Settings: API audit on the isolated QA stack.
 *
 * qa-user-10 (qa-token-10) owns its preference row; qa-user-11 is used for
 * isolation. The PUT endpoint merges per section, so a partial update must
 * never clear another section.
 */
const API = 'http://127.0.0.1:3100';
const auth = (n: number) => ({ authorization: `Bearer qa-token-${String(n).padStart(2, '0')}` });

test.describe('Screen 37 settings', () => {
  test('preferences require authentication', async ({ request }) => {
    expect((await request.get(`${API}/api/preferences`)).status()).toBe(401);
    expect(
      (await request.put(`${API}/api/preferences`, { data: { notifications: { webinars: false } } })).status()
    ).toBe(401);
  });

  test('a toggle persists across reload and partial updates merge', async ({ request }) => {
    const first = await request.put(`${API}/api/preferences`, {
      headers: auth(10),
      data: { notifications: { webinars: false } },
    });
    expect(first.status()).toBe(200);

    const reload = await request.get(`${API}/api/preferences`, { headers: auth(10) });
    expect((await reload.json()).preferences.notifications.webinars).toBe(false);

    // A later partial update of another section keeps the earlier toggle.
    const second = await request.put(`${API}/api/preferences`, {
      headers: auth(10),
      data: { accessibility: { largerText: true } },
    });
    expect(second.status()).toBe(200);

    const merged = await (await request.get(`${API}/api/preferences`, { headers: auth(10) })).json();
    expect(merged.preferences.accessibility.largerText).toBe(true);
    expect(merged.preferences.notifications.webinars).toBe(false);
  });

  test('preferences are isolated per member', async ({ request }) => {
    const { preferences } = await (await request.get(`${API}/api/preferences`, { headers: auth(11) })).json();
    // Defaults for another member, never the values the previous test stored.
    expect(preferences.notifications.webinars).toBe(true);
    expect(preferences.accessibility.largerText).toBe(false);
  });
});
