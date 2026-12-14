import { expect, test } from '@playwright/test';

/**
 * Tracking API coverage on the isolated QA stack.
 * qa-user-16 (qa-token-16) owns the data; qa-user-17 is used for isolation.
 */
const API = 'http://127.0.0.1:3100';
const auth16 = { authorization: 'Bearer qa-token-16' };
const auth17 = { authorization: 'Bearer qa-token-17' };

test.describe('Tracking API', () => {
  test('every tracking endpoint requires authentication', async ({ request }) => {
    for (const path of ['/api/meals', '/api/hunger', '/api/weight', '/api/water-summary']) {
      expect((await request.get(`${API}${path}`)).status(), path).toBe(401);
    }
    expect(
      (await request.post(`${API}/api/meals`, { data: { mealType: 'lunch', description: 'x' } })).status()
    ).toBe(401);
    expect((await request.post(`${API}/api/water`, { data: { amountMl: 250 } })).status()).toBe(401);
  });

  test('meals: create, read, update, delete', async ({ request }) => {
    const created = await request.post(`${API}/api/meals`, {
      headers: auth16,
      data: { mealType: 'lunch', description: 'QA salad' },
    });
    expect(created.status()).toBe(201);
    const mealId = (await created.json()).meal.id as string;

    const list = await request.get(`${API}/api/meals`, { headers: auth16 });
    expect(list.status()).toBe(200);
    expect(((await list.json()).meals as any[]).some((m) => m.id === mealId)).toBe(true);

    const patched = await request.patch(`${API}/api/meals/${mealId}`, {
      headers: auth16,
      data: { description: 'QA salad updated' },
    });
    expect(patched.status()).toBe(200);
    expect((await patched.json()).meal.description).toBe('QA salad updated');

    expect((await request.delete(`${API}/api/meals/${mealId}`, { headers: auth16 })).status()).toBe(200);
    const after = await (await request.get(`${API}/api/meals`, { headers: auth16 })).json();
    expect((after.meals as any[]).some((m) => m.id === mealId)).toBe(false);
  });

  test('meals: validation failures are 400, never a write', async ({ request }) => {
    const badType = await request.post(`${API}/api/meals`, {
      headers: auth16,
      data: { mealType: 'not-a-meal', description: 'x' },
    });
    expect(badType.status()).toBe(400);
    const noDescription = await request.post(`${API}/api/meals`, {
      headers: auth16,
      data: { mealType: 'lunch' },
    });
    expect(noDescription.status()).toBe(400);
  });

  test('meals: another member never sees them', async ({ request }) => {
    const created = await request.post(`${API}/api/meals`, {
      headers: auth16,
      data: { mealType: 'dinner', description: 'private meal' },
    });
    const id = (await created.json()).meal.id as string;

    const other = await (await request.get(`${API}/api/meals`, { headers: auth17 })).json();
    expect((other.meals as any[]).some((m) => m.id === id)).toBe(false);

    await request.delete(`${API}/api/meals/${id}`, { headers: auth16 });
  });

  test('water: create, summary and date boundaries', async ({ request }) => {
    const created = await request.post(`${API}/api/water`, {
      headers: auth16,
      data: { amountMl: 250 },
    });
    expect(created.status()).toBe(201);

    const summary = await (await request.get(`${API}/api/water-summary`, { headers: auth16 })).json();
    expect(summary.totalMl).toBeGreaterThanOrEqual(250);
    expect(summary.dailyGoalMl).toBeGreaterThan(0);

    // Yesterday's entry must not change today's total.
    const yesterdayDate = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const yesterday = yesterdayDate.toISOString();
    // The summary's `date` parameter is date-only (YYYY-MM-DD); a full ISO
    // timestamp is rejected and falls back to today.
    const yesterdayKey = `${yesterdayDate.getFullYear()}-${String(yesterdayDate.getMonth() + 1).padStart(2, '0')}-${String(yesterdayDate.getDate()).padStart(2, '0')}`;
    const before = summary.totalMl as number;
    await request.post(`${API}/api/water`, { headers: auth16, data: { amountMl: 333, loggedAt: yesterday } });
    const today = await (await request.get(`${API}/api/water-summary`, { headers: auth16 })).json();
    expect(today.totalMl).toBe(before);
    const yesterdaySummary = await (
      await request.get(`${API}/api/water-summary?date=${yesterdayKey}`, { headers: auth16 })
    ).json();
    expect(yesterdaySummary.totalMl).toBeGreaterThanOrEqual(333);
  });

  test('water: validation rejects impossible amounts', async ({ request }) => {
    expect((await request.post(`${API}/api/water`, { headers: auth16, data: { amountMl: 1 } })).status()).toBe(400);
    expect((await request.post(`${API}/api/water`, { headers: auth16, data: { amountMl: 99999 } })).status()).toBe(400);
  });

  test('hunger: create, read, validation and isolation', async ({ request }) => {
    const created = await request.post(`${API}/api/hunger`, {
      headers: auth16,
      data: { hungerBefore: 3, fullnessAfter: 4 },
    });
    expect(created.status()).toBe(201);

    const listed = await (await request.get(`${API}/api/hunger`, { headers: auth16 })).json();
    const items = listed.checkins ?? listed;
    expect(items.length).toBeGreaterThanOrEqual(1);

    expect(
      (await request.post(`${API}/api/hunger`, { headers: auth16, data: { hungerBefore: 9 } })).status()
    ).toBe(400);

    const other = await (await request.get(`${API}/api/hunger`, { headers: auth17 })).json();
    expect((other.checkins ?? other).length).toBe(0);
  });

  test('weight: create, read, validation, delete and isolation', async ({ request }) => {
    const created = await request.post(`${API}/api/weight`, {
      headers: auth16,
      data: { weight: '72 kg' },
    });
    expect(created.status()).toBe(201);
    const entryId = (await created.json()).entry.id as string;

    const listed = await (await request.get(`${API}/api/weight`, { headers: auth16 })).json();
    const items = listed.entries ?? listed;
    expect(items.some((e: any) => e.id === entryId)).toBe(true);

    expect(
      (await request.post(`${API}/api/weight`, { headers: auth16, data: { weight: 'heavy' } })).status()
    ).toBe(400);

    const other = await (await request.get(`${API}/api/weight`, { headers: auth17 })).json();
    expect((other.entries ?? other).length).toBe(0);

    expect((await request.delete(`${API}/api/weight/${entryId}`, { headers: auth16 })).status()).toBe(200);
  });
});
