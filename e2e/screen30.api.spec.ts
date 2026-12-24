import { expect, test } from '@playwright/test';

/**
 * Screen 30 - Membership Plans: API audit against the isolated QA stack.
 *
 * The plan catalogue is seeded server-side (server/src/db/seed.ts) with the
 * official USD prices: $9 monthly, $45 for 6 months, $80 for 12 months.
 * Payments have no provider in QA, so checkout must refuse honestly.
 */
const API = 'http://127.0.0.1:3100';

async function plans(request: import('@playwright/test').APIRequestContext) {
  const res = await request.get(`${API}/api/plans`);
  expect(res.status()).toBe(200);
  return (await res.json()) as {
    plans: Array<{ id: string; code: string; name: string; interval: string; priceCents: number | null; currency: string | null }>;
    paymentsConfigured: boolean;
  };
}

test.describe('Screen 30 membership plans', () => {
  test('plan catalogue exposes the exact official prices in USD', async ({ request }) => {
    const { plans: list } = await plans(request);
    const byInterval = (interval: string) => list.find((p) => p.interval === interval && p.name.startsWith('True Diet Premium'));

    expect(byInterval('month')?.priceCents).toBe(900);
    expect(byInterval('6 months')?.priceCents).toBe(4500);
    expect(byInterval('12 months')?.priceCents).toBe(8000);
    for (const interval of ['month', '6 months', '12 months']) {
      expect(byInterval(interval)?.currency).toBe('USD');
    }
  });

  test('service entries are served with no invented price', async ({ request }) => {
    const { plans: list } = await plans(request);
    const foundations = list.find((p) => p.name === 'Nutrition Foundations');
    const oneToOne = list.find((p) => p.name === 'One-to-One Nutrition Support');
    expect(foundations).toBeTruthy();
    expect(oneToOne).toBeTruthy();
    // The official spec gives no service prices: the server must not invent one.
    expect(foundations!.priceCents).toBeNull();
    expect(oneToOne!.priceCents).toBeNull();
    // True Diet Premium is the membership entry point, with three durations.
    expect(list.filter((p) => p.name.startsWith('True Diet Premium'))).toHaveLength(3);
  });

  test('a single plan is readable by id', async ({ request }) => {
    const { plans: list } = await plans(request);
    const monthly = list.find((p) => p.interval === 'month' && p.name.startsWith('True Diet Premium'));
    expect(monthly).toBeTruthy();

    const res = await request.get(`${API}/api/plans/${monthly!.id}`);
    expect(res.status()).toBe(200);
    const { plan } = await res.json();
    expect(plan.id).toBe(monthly!.id);
    expect(plan.priceCents).toBe(900);
  });

  test('unknown plan id returns 404', async ({ request }) => {
    const res = await request.get(`${API}/api/plans/00000000-0000-0000-0000-000000000000`);
    expect(res.status()).toBe(404);
  });

  test('checkout requires authentication', async ({ request }) => {
    const res = await request.post(`${API}/api/subscription/checkout`, {
      data: { planId: '00000000-0000-0000-0000-000000000000' },
    });
    expect(res.status()).toBe(401);
  });

  test('checkout refuses without a payment provider and never fakes success', async ({ request }) => {
    const { plans: list, paymentsConfigured } = await plans(request);
    const target = list.find((p) => p.interval === 'month')!;
    const res = await request.post(`${API}/api/subscription/checkout`, {
      headers: { authorization: 'Bearer qa-token-01' },
      data: { planId: target.id },
    });
    // No provider is configured in QA: the server must say so instead of
    // creating a checkout session or activating a subscription.
    expect(paymentsConfigured).toBe(false);
    expect(res.status()).toBe(503);
    const body = await res.json();
    expect(body.error).toBe('payments_not_configured');
    expect(body.url).toBeUndefined();
  });
});
