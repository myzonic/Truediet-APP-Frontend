import { expect, test } from '@playwright/test';

/**
 * Backend security hardening over HTTP on the isolated QA stack:
 * rate limits, body caps, headers, CORS and auth regression.
 *
 * Unique X-Forwarded-For values keep each scenario in its own IP bucket so
 * tests cannot throttle one another.
 */
const API = 'http://127.0.0.1:3100';

test.describe('Backend security hardening', () => {
  test('security headers are present', async ({ request }) => {
    const res = await request.get(`${API}/health`);
    expect(res.headers()['x-content-type-options']).toBe('nosniff');
    expect(res.headers()['x-frame-options']).toBe('DENY');
    expect(res.headers()['referrer-policy']).toBe('no-referrer');
  });

  test('CORS only reflects allow-listed origins', async ({ request }) => {
    const allowed = await request.fetch(`${API}/health`, {
      headers: { origin: 'http://127.0.0.1:8082' },
    });
    expect(allowed.headers()['access-control-allow-origin']).toBe('http://127.0.0.1:8082');

    const blocked = await request.fetch(`${API}/health`, {
      headers: { origin: 'https://evil.example' },
    });
    const header = blocked.headers()['access-control-allow-origin'];
    expect(header).not.toBe('*');
    expect(header === undefined || !header.includes('evil.example')).toBe(true);
  });

  test('login is rate limited per IP with Retry-After', async ({ request }) => {
    const ip = '203.0.113.50';
    // Distinct emails per attempt so only the IP bucket is exercised.
    const statuses: number[] = [];
    for (let i = 0; i < 10; i += 1) {
      const res = await request.post(`${API}/api/auth/login`, {
        headers: { 'x-forwarded-for': ip },
        data: { email: `rl-none-${i}@qa.local`, password: 'wrong-password' },
      });
      statuses.push(res.status());
    }
    expect(statuses).toEqual(Array(10).fill(401));
    const blocked = await request.post(`${API}/api/auth/login`, {
      headers: { 'x-forwarded-for': ip },
      data: { email: 'rl-none-final@qa.local', password: 'wrong-password' },
    });
    expect(blocked.status()).toBe(429);
    expect(Number(blocked.headers()['retry-after'])).toBeGreaterThan(0);
    expect((await blocked.json()).error).toBe('rate_limited');
  });

  test('oversized auth bodies are rejected with 413', async ({ request }) => {
    const res = await request.post(`${API}/api/auth/login`, {
      headers: { 'x-forwarded-for': '203.0.113.51' },
      data: { email: 'a@b.co', password: 'x'.repeat(40 * 1024) },
    });
    expect(res.status()).toBe(413);
  });

  test('oversized global JSON bodies are rejected with 413', async ({ request }) => {
    const res = await request.post(`${API}/api/saved`, {
      data: { contentId: 'x', padding: 'y'.repeat(2 * 1024 * 1024) },
    });
    expect(res.status()).toBe(413);
  });

  test('legitimate registration and login still work', async ({ request }) => {
    const email = `sec-${Date.now()}@qa.local`;
    const register = await request.post(`${API}/api/auth/register`, {
      headers: { 'x-forwarded-for': '203.0.113.60' },
      data: { name: 'Security QA', email, password: 'qa-password-1' },
    });
    expect(register.status()).toBe(200);

    const login = await request.post(`${API}/api/auth/login`, {
      headers: { 'x-forwarded-for': '203.0.113.61' },
      data: { email, password: 'qa-password-1' },
    });
    expect(login.status()).toBe(200);
    expect((await login.json()).user.email).toBe(email);
  });

  test('forgot-password does not reveal whether an account exists', async ({ request }) => {
    const existing = await request.post(`${API}/api/auth/forgot-password`, {
      headers: { 'x-forwarded-for': '203.0.113.62' },
      data: { email: 'qa-user-01@qa.local' },
    });
    const missing = await request.post(`${API}/api/auth/forgot-password`, {
      headers: { 'x-forwarded-for': '203.0.113.63' },
      data: { email: 'nobody-here@qa.local' },
    });
    expect(existing.status()).toBe(missing.status());
    expect(await existing.json()).toEqual(await missing.json());
  });
});
