import { expect, test } from '@playwright/test';

/**
 * Screen 27 - Classes and Programs: API audit against the isolated QA stack.
 *
 * Fixtures (server/scripts/qa-serve-api.mjs):
 *   class items webinar-building-balanced-meals (42 min, QA recording URL) and
 *   webinar-nutrition-myths-how-to-think-clearly (35 min); both premium.
 *   qa-user-05 holds the premium_content entitlement (qa-token-05).
 */
const API = 'http://127.0.0.1:3100';
const CLASS_SLUG = 'webinar-building-balanced-meals';
const RECORDING_URL = 'https://qa.example/recorded/building-balanced-meals';

test.describe('Screen 27 recorded classes', () => {
  test('class list is public and returns durations from the server', async ({ request }) => {
    const res = await request.get(`${API}/api/content?type=class`);
    expect(res.status()).toBe(200);
    const { items } = await res.json();
    expect((items as any[]).map((i) => i.slug)).toContain(CLASS_SLUG);
    const balanced = (items as any[]).find((i) => i.slug === CLASS_SLUG);
    expect(balanced.type).toBe('class');
    expect(balanced.durationMinutes).toBe(42);
  });

  test('premium class list withholds media URL, body and listen URL', async ({ request }) => {
    const res = await request.get(`${API}/api/content?type=class`);
    const { items } = await res.json();
    const premium = (items as any[]).filter((i) => i.isPremium);
    expect(premium.length).toBeGreaterThan(0);
    for (const item of premium) {
      expect(item.mediaUrl).toBeUndefined();
      expect(item.body).toBeUndefined();
      expect(item.listenUrl).toBeUndefined();
    }
  });

  test('anonymous detail request is rejected', async ({ request }) => {
    const res = await request.get(`${API}/api/content/${CLASS_SLUG}`);
    expect(res.status()).toBe(401);
  });

  test('unentitled member is blocked with payment_required', async ({ request }) => {
    const res = await request.get(`${API}/api/content/${CLASS_SLUG}`, {
      headers: { authorization: 'Bearer qa-token-01' },
    });
    expect(res.status()).toBe(403);
    expect((await res.json()).error).toBe('payment_required');
  });

  test('entitled member receives the recording URL', async ({ request }) => {
    const res = await request.get(`${API}/api/content/${CLASS_SLUG}`, {
      headers: { authorization: 'Bearer qa-token-05' },
    });
    expect(res.status()).toBe(200);
    const { item } = await res.json();
    expect(item.mediaUrl).toBe(RECORDING_URL);
    // A recorded class has no live join URL to leak.
    expect(item.joinUrl).toBeUndefined();
  });
});
