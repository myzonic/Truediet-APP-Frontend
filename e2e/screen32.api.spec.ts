import { expect, test } from '@playwright/test';

/**
 * Screen 32 - Subscription Management: API audit on the isolated QA stack.
 *
 * qa-user-06 (qa-token-06) has an active premium subscription with a renewal
 * date; qa-user-01 is free. No payment provider is configured in QA, so the
 * billing portal must refuse honestly instead of returning a fabricated URL.
 */
const API = 'http://127.0.0.1:3100';

test.describe('Screen 32 subscription management', () => {
  test('an active member sees status and renewal information', async ({ request }) => {
    const res = await request.get(`${API}/api/subscription`, {
      headers: { authorization: 'Bearer qa-token-06' },
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.subscription.status).toBe('active');
    expect(body.subscription.currentPeriodEnd).toBeTruthy();
    expect(body.subscription.cancelAtPeriodEnd).toBe(false);
  });

  test('billing portal requires authentication', async ({ request }) => {
    const res = await request.post(`${API}/api/subscription/portal`);
    expect(res.status()).toBe(401);
  });

  test('billing portal refuses without a provider and never fabricates a URL', async ({ request }) => {
    const res = await request.post(`${API}/api/subscription/portal`, {
      headers: { authorization: 'Bearer qa-token-06' },
    });
    expect(res.status()).toBe(503);
    const body = await res.json();
    expect(body.error).toBe('payments_not_configured');
    expect(body.url).toBeUndefined();
  });

  test('one member never sees another member\'s subscription', async ({ request }) => {
    const free = await request.get(`${API}/api/subscription`, {
      headers: { authorization: 'Bearer qa-token-01' },
    });
    expect(free.status()).toBe(200);
    const body = await free.json();
    expect(body.subscription.status).toBe('free');
  });
});
