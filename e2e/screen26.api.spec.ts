import { expect, test } from '@playwright/test';

/**
 * Screen 26 API journeys against the isolated QA stack:
 * registration, capacity enforcement, cancellation and join-URL authorization.
 *
 * QA fixtures (seeded by server/scripts/qa-serve-api.mjs):
 *   users qa-user-01..30 with bearer tokens qa-token-01..30
 *   webinars qa-webinar-cap10 (capacity 10), qa-webinar-unlimited (NULL),
 *   qa-webinar-zero (capacity 0); join URL https://qa.example/join/<slug>
 *   staff key: disposable QA value (server/scripts/qa-serve-api.mjs)
 */
const API = 'http://127.0.0.1:3100';
const JOIN_URL = (slug: string) => `https://qa.example/join/${slug}`;
const STAFF_KEY = 'qa-staff-key-not-a-production-secret';

const token = (i: number) => `qa-token-${String(i).padStart(2, '0')}`;
const auth = (i: number) => ({ authorization: `Bearer ${token(i)}` });

type Req = import('@playwright/test').APIRequestContext;

async function register(request: Req, user: number, slug: string) {
  return request.post(`${API}/api/registrations`, {
    headers: auth(user),
    data: { title: `QA ${slug}`, slug, kind: 'webinar' },
  });
}

async function unregister(request: Req, user: number, slug: string) {
  return request.delete(`${API}/api/registrations/${slug}`, { headers: auth(user) });
}

async function clearUsers(request: Req, slug: string, users: number[]) {
  for (const user of users) {
    await unregister(request, user, slug).catch(() => undefined);
  }
}

test.describe('Screen 26 registration and join URL', () => {
  test('anonymous user cannot retrieve the join URL', async ({ request }) => {
    const res = await request.get(`${API}/api/content/qa-webinar-cap10`);
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.item.joinUrl).toBeUndefined();
  });

  test('authenticated unregistered user cannot retrieve the join URL', async ({ request }) => {
    const res = await request.get(`${API}/api/content/qa-webinar-cap10`, { headers: auth(30) });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.item.joinUrl).toBeUndefined();
  });

  test('registered user receives the stored join URL', async ({ request }) => {
    await clearUsers(request, 'qa-webinar-cap10', [1]);
    const reg = await register(request, 1, 'qa-webinar-cap10');
    expect(reg.status()).toBe(201);

    const detail = await request.get(`${API}/api/content/qa-webinar-cap10`, { headers: auth(1) });
    const body = await detail.json();
    expect(body.item.joinUrl).toBe(JOIN_URL('qa-webinar-cap10'));

    await unregister(request, 1, 'qa-webinar-cap10');
  });

  test('duplicate registration is idempotent', async ({ request }) => {
    await clearUsers(request, 'qa-webinar-unlimited', [2]);
    expect((await register(request, 2, 'qa-webinar-unlimited')).status()).toBe(201);
    expect((await register(request, 2, 'qa-webinar-unlimited')).status()).toBe(201);

    const list = await request.get(`${API}/api/registrations`, { headers: auth(2) });
    const rows = (await list.json()).registrations.filter(
      (r: { slug: string }) => r.slug === 'qa-webinar-unlimited'
    );
    expect(rows).toHaveLength(1);

    await unregister(request, 2, 'qa-webinar-unlimited');
  });

  test('NULL capacity allows registration', async ({ request }) => {
    await clearUsers(request, 'qa-webinar-unlimited', [3]);
    expect((await register(request, 3, 'qa-webinar-unlimited')).status()).toBe(201);
    await unregister(request, 3, 'qa-webinar-unlimited');
  });

  test('capacity 0 rejects registration with 409 capacity_full', async ({ request }) => {
    const res = await register(request, 3, 'qa-webinar-zero');
    expect(res.status()).toBe(409);
    expect((await res.json()).error).toBe('capacity_full');
  });

  test('full capacity blocks the 11th registration', async ({ request }) => {
    const users = Array.from({ length: 11 }, (_, i) => i + 1);
    await clearUsers(request, 'qa-webinar-cap10', users);

    for (const user of users.slice(0, 10)) {
      expect((await register(request, user, 'qa-webinar-cap10')).status()).toBe(201);
    }
    const eleventh = await register(request, 11, 'qa-webinar-cap10');
    expect(eleventh.status()).toBe(409);
    expect((await eleventh.json()).error).toBe('capacity_full');

    await clearUsers(request, 'qa-webinar-cap10', users);
  });

  test('cancelled user loses join URL access and can register again', async ({ request }) => {
    await clearUsers(request, 'qa-webinar-cap10', [1]);
    expect((await register(request, 1, 'qa-webinar-cap10')).status()).toBe(201);

    const before = await request.get(`${API}/api/content/qa-webinar-cap10`, { headers: auth(1) });
    expect((await before.json()).item.joinUrl).toBe(JOIN_URL('qa-webinar-cap10'));

    expect((await unregister(request, 1, 'qa-webinar-cap10')).status()).toBe(200);

    const after = await request.get(`${API}/api/content/qa-webinar-cap10`, { headers: auth(1) });
    expect((await after.json()).item.joinUrl).toBeUndefined();

    expect((await register(request, 1, 'qa-webinar-cap10')).status()).toBe(201);
    await unregister(request, 1, 'qa-webinar-cap10');
  });

  test('staff key releases the join URL and a wrong key does not', async ({ request }) => {
    const staff = await request.get(`${API}/api/content/qa-webinar-cap10`, {
      headers: { 'x-dietitian-key': STAFF_KEY },
    });
    expect((await staff.json()).item.joinUrl).toBe(JOIN_URL('qa-webinar-cap10'));

    const wrong = await request.get(`${API}/api/content/qa-webinar-cap10`, {
      headers: { 'x-dietitian-key': 'wrong-key' },
    });
    expect((await wrong.json()).item.joinUrl).toBeUndefined();
  });
});
