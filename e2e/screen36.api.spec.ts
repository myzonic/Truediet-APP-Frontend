import { expect, test } from '@playwright/test';

/**
 * Screen 36 - Nutrition Profile: API audit on the isolated QA stack.
 *
 * qa-user-09 (qa-token-09) is used so the profile mutations here cannot
 * disturb fixtures other specs rely on.
 */
const API = 'http://127.0.0.1:3100';
const auth9 = { authorization: 'Bearer qa-token-09' };

test.describe('Screen 36 nutrition profile', () => {
  test('profile update persists and is reflected on reload', async ({ request }) => {
    const save = await request.post(`${API}/api/profile`, {
      headers: auth9,
      data: { goal: 'qa-goal-heart', allergies: ['peanuts'] },
    });
    expect([200, 201]).toContain(save.status());

    const read = await request.get(`${API}/api/profile`, { headers: auth9 });
    expect(read.status()).toBe(200);
    const { profile } = await read.json();
    expect(profile.goal).toBe('qa-goal-heart');
    expect(profile.allergies).toEqual(['peanuts']);
  });

  test('partial update keeps untouched fields', async ({ request }) => {
    const save = await request.post(`${API}/api/profile`, {
      headers: auth9,
      data: { dietaryPreferences: ['vegetarian'] },
    });
    expect([200, 201]).toContain(save.status());

    const { profile } = await (await request.get(`${API}/api/profile`, { headers: auth9 })).json();
    expect(profile.goal).toBe('qa-goal-heart');
    expect(profile.dietaryPreferences).toEqual(['vegetarian']);
  });

  test('invalid payload is rejected without a write', async ({ request }) => {
    const before = (await (await request.get(`${API}/api/profile`, { headers: auth9 })).json()).profile;

    const res = await request.post(`${API}/api/profile`, {
      headers: auth9,
      data: { allergies: 'not-an-array' },
    });
    expect(res.status()).toBe(400);

    const after = (await (await request.get(`${API}/api/profile`, { headers: auth9 })).json()).profile;
    expect(after.allergies).toEqual(before.allergies);
  });
});
