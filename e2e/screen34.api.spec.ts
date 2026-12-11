import { expect, test } from '@playwright/test';

/**
 * Screen 34 - Notifications: API audit on the isolated QA stack.
 *
 * qa-user-07 (qa-token-07) starts with 3 notifications: 2 unread + 1 read
 * (server/scripts/qa-serve-api.mjs). qa-user-08 has none.
 */
const API = 'http://127.0.0.1:3100';
const auth = (n: number) => ({ authorization: `Bearer qa-token-${String(n).padStart(2, '0')}` });

test.describe('Screen 34 notifications', () => {
  test('notifications require authentication', async ({ request }) => {
    expect((await request.get(`${API}/api/notifications`)).status()).toBe(401);
    expect((await request.post(`${API}/api/notifications/read-all`)).status()).toBe(401);
  });

  test('unread badge matches the server and mark-all clears it', async ({ request }) => {
    const first = await request.get(`${API}/api/notifications`, { headers: auth(7) });
    expect(first.status()).toBe(200);
    const inbox = await first.json();
    expect(inbox.items).toHaveLength(3);
    expect(inbox.unread).toBe(2);

    const target = inbox.items.find((n: any) => !n.readAt);
    const marked = await request.post(`${API}/api/notifications/${target.id}/read`, { headers: auth(7) });
    expect(marked.status()).toBe(200);

    const second = await request.get(`${API}/api/notifications`, { headers: auth(7) });
    expect((await second.json()).unread).toBe(1);

    const all = await request.post(`${API}/api/notifications/read-all`, { headers: auth(7) });
    expect(all.status()).toBe(200);

    const third = await request.get(`${API}/api/notifications`, { headers: auth(7) });
    expect((await third.json()).unread).toBe(0);
  });

  test("one member cannot read another member's notifications", async ({ request }) => {
    const inbox = await (await request.get(`${API}/api/notifications`, { headers: auth(7) })).json();
    const id = inbox.items[0].id;
    const res = await request.post(`${API}/api/notifications/${id}/read`, { headers: auth(8) });
    expect(res.status()).toBe(404);
    const otherInbox = await (await request.get(`${API}/api/notifications`, { headers: auth(8) })).json();
    expect(otherInbox.items).toHaveLength(0);
  });

  test('malformed notification id is not a server error', async ({ request }) => {
    const res = await request.post(`${API}/api/notifications/not-a-uuid/read`, { headers: auth(7) });
    expect(res.status()).toBe(404);
  });

  test('push token is stored once per device and protected across accounts', async ({ request }) => {
    const token = 'ExponentPushToken[qa-screen34-device]';
    const body = { expoPushToken: token, platform: 'android' };

    expect((await request.post(`${API}/api/devices`, { data: body })).status()).toBe(401);
    expect((await request.post(`${API}/api/devices`, { headers: auth(7), data: body })).status()).toBe(201);
    // Re-registering the same device is idempotent: one row per unique token.
    expect((await request.post(`${API}/api/devices`, { headers: auth(7), data: body })).status()).toBe(201);

    const tokens = await request.get(`${API}/api/push-tokens`, { headers: auth(7) });
    const list = (await tokens.json()).tokens as any[];
    expect(list.filter((t) => t.token === token)).toHaveLength(1);

    // Another account cannot claim the same device token.
    const conflict = await request.post(`${API}/api/devices`, { headers: auth(8), data: body });
    expect(conflict.status()).toBe(409);

    // Invalid tokens are rejected.
    const invalid = await request.post(`${API}/api/devices`, {
      headers: auth(7),
      data: { expoPushToken: 'not-a-token', platform: 'android' },
    });
    expect(invalid.status()).toBe(400);
  });
});
