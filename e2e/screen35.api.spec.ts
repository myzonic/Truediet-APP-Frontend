import { expect, test } from '@playwright/test';

/**
 * Screen 35 - User Profile: API audit on the isolated QA stack.
 *
 * The hub reads GET /api/profile (header + nutrition focus) and
 * GET /api/subscription (tier badge). Both must be member-scoped.
 */
const API = 'http://127.0.0.1:3100';
const auth = (n: number) => ({ authorization: `Bearer qa-token-${String(n).padStart(2, '0')}` });

test.describe('Screen 35 user profile', () => {
  test('profile requires authentication', async ({ request }) => {
    const res = await request.get(`${API}/api/profile`);
    expect(res.status()).toBe(401);
  });

  test('profile returns the session user and profile record', async ({ request }) => {
    const res = await request.get(`${API}/api/profile`, { headers: auth(1) });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.user.email).toBe('qa-user-01@qa.local');
    expect(body).toHaveProperty('profile');
  });

  test('a member only ever sees their own profile', async ({ request }) => {
    const res = await request.get(`${API}/api/profile`, { headers: auth(2) });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.user.email).toBe('qa-user-02@qa.local');
  });

  test('tier badge source: subscription state is per member', async ({ request }) => {
    const free = await request.get(`${API}/api/subscription`, { headers: auth(1) });
    expect(free.status()).toBe(200);
    expect((await free.json()).subscription.status).toBe('free');

    const active = await request.get(`${API}/api/subscription`, { headers: auth(6) });
    expect(active.status()).toBe(200);
    expect((await active.json()).subscription.status).toBe('active');
  });
});
