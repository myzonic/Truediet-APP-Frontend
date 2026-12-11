import { expect, test } from '@playwright/test';

/**
 * Screen 38 - Privacy & Health Data Controls: API audit on the isolated QA stack.
 *
 * qa-user-13 (no password) and qa-user-14 (QA password) are reserved for the
 * destructive deletion tests at the end of this file, so deleting them cannot
 * disturb other specs.
 */
const API = 'http://127.0.0.1:3100';
const auth13 = { authorization: 'Bearer qa-token-13' };
const auth14 = { authorization: 'Bearer qa-token-14' };

test.describe('Screen 38 privacy and data controls', () => {
  test('export requires authentication', async ({ request }) => {
    expect((await request.get(`${API}/api/account/export`)).status()).toBe(401);
  });

  test("export returns only the requesting member's data", async ({ request }) => {
    const res = await request.get(`${API}/api/account/export`, { headers: auth13 });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.account.email).toBe('qa-user-13@qa.local');
    expect(body).toHaveProperty('profile');
    expect(body).toHaveProperty('savedContent');
    expect(body).toHaveProperty('exportedAt');
  });

  test('deletion without the explicit confirm string is rejected', async ({ request }) => {
    const res = await request.delete(`${API}/api/account`, { headers: auth13 });
    expect(res.status()).toBe(400);
    // The account is untouched.
    expect((await request.get(`${API}/api/profile`, { headers: auth13 })).status()).toBe(200);
  });

  test('deletion with a wrong confirm string is rejected', async ({ request }) => {
    const res = await request.delete(`${API}/api/account`, {
      headers: auth13,
      data: { confirm: 'delete' },
    });
    expect(res.status()).toBe(400);
    expect((await request.get(`${API}/api/profile`, { headers: auth13 })).status()).toBe(200);
  });

  test('password account deletion requires the current password', async ({ request }) => {
    const noPassword = await request.delete(`${API}/api/account`, {
      headers: auth14,
      data: { confirm: 'DELETE' },
    });
    expect(noPassword.status()).toBe(400);

    const wrongPassword = await request.delete(`${API}/api/account`, {
      headers: auth14,
      data: { confirm: 'DELETE', password: 'wrong-password' },
    });
    expect(wrongPassword.status()).toBe(400);
    expect((await request.get(`${API}/api/profile`, { headers: auth14 })).status()).toBe(200);

    const correct = await request.delete(`${API}/api/account`, {
      headers: auth14,
      data: { confirm: 'DELETE', password: 'qa-password-14' },
    });
    expect(correct.status()).toBe(202);
    expect((await request.get(`${API}/api/profile`, { headers: auth14 })).status()).toBe(401);
  });

  test('confirmed deletion removes the account and invalidates the session', async ({ request }) => {
    const res = await request.delete(`${API}/api/account`, {
      headers: auth13,
      data: { confirm: 'DELETE' },
    });
    expect(res.status()).toBe(202);
    expect((await request.get(`${API}/api/profile`, { headers: auth13 })).status()).toBe(401);
  });
});
