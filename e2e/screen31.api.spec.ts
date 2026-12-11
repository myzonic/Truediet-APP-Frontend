import { expect, test } from '@playwright/test';

/**
 * Screen 31 - Premium Content: membership API audit on the isolated QA stack.
 *
 * The current tier comes from GET /api/subscription (authenticated) and prices
 * from GET /api/plans (public). qa-user-05 holds premium_content; qa-user-01 is
 * a free member. No payment provider is configured in QA.
 */
const API = 'http://127.0.0.1:3100';

test.describe('Screen 31 premium content', () => {
  test('plans are public and report payment availability', async ({ request }) => {
    const res = await request.get(`${API}/api/plans`);
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(Array.isArray(body.plans)).toBe(true);
    expect(typeof body.paymentsConfigured).toBe('boolean');
    expect(body.paymentsConfigured).toBe(false);
  });

  test('subscription state requires authentication', async ({ request }) => {
    const res = await request.get(`${API}/api/subscription`);
    expect(res.status()).toBe(401);
  });

  test('a free member reports the Free tier', async ({ request }) => {
    const res = await request.get(`${API}/api/subscription`, {
      headers: { authorization: 'Bearer qa-token-01' },
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.subscription.status).toBe('free');
    expect(body.entitlements).toEqual([]);
    expect(body.paymentsConfigured).toBe(false);
  });

  test('an entitled member reports premium access', async ({ request }) => {
    const res = await request.get(`${API}/api/subscription`, {
      headers: { authorization: 'Bearer qa-token-05' },
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.entitlements).toContain('premium_content');
  });
});
