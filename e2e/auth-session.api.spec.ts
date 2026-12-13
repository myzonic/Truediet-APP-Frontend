import { expect, test } from '@playwright/test';

/**
 * JWT session-revocation regression: a signed JWT is only honoured while the
 * account has a live session. Uses verified QA users with seeded passwords
 * (qa-user-20/21, see server/scripts/qa-serve-api.mjs) - freshly registered
 * users are unverified and correctly get 403 from protected routes.
 */
const API = 'http://127.0.0.1:3100';

type Req = import('@playwright/test').APIRequestContext;

async function login(request: Req, n: number, password: string, ip: string) {
  const email = `qa-user-${String(n).padStart(2, '0')}@qa.local`;
  const res = await request.post(`${API}/api/auth/login`, {
    headers: { 'x-forwarded-for': ip },
    data: { email, password },
  });
  expect(res.status()).toBe(200);
  const body = await res.json();
  return { email, jwt: body.token as string, sessionToken: body.session.token as string };
}

test.describe('JWT session revocation', () => {
  test('logout-all requires authentication', async ({ request }) => {
    expect((await request.post(`${API}/api/auth/logout-all`)).status()).toBe(401);
  });

  test('a JWT with a live session works, and logout-all revokes it immediately', async ({ request }) => {
    const { jwt } = await login(request, 20, 'qa-password-20', '203.0.113.70');
    const auth = { authorization: `Bearer ${jwt}` };

    expect((await request.get(`${API}/api/profile`, { headers: auth })).status()).toBe(200);
    expect((await request.post(`${API}/api/auth/logout-all`, { headers: auth })).status()).toBe(200);
    // The previously valid JWT is dead at once - no waiting for expiry.
    expect((await request.get(`${API}/api/profile`, { headers: auth })).status()).toBe(401);

    // Refresh can mint a new JWT but it is unusable without a live session.
    const refreshed = await request.post(`${API}/api/auth/refresh`, { data: { token: jwt } });
    if (refreshed.ok()) {
      const newJwt = (await refreshed.json()).token as string;
      expect(
        (await request.get(`${API}/api/profile`, { headers: { authorization: `Bearer ${newJwt}` } })).status()
      ).toBe(401);
    }
  });

  test('account deletion revokes previously issued JWTs', async ({ request }) => {
    const { jwt } = await login(request, 21, 'qa-password-21', '203.0.113.71');
    const auth = { authorization: `Bearer ${jwt}` };

    expect((await request.get(`${API}/api/profile`, { headers: auth })).status()).toBe(200);
    const deleted = await request.delete(`${API}/api/account`, { headers: auth, data: { confirm: 'DELETE', password: 'qa-password-21' } });
    expect(deleted.status()).toBe(202);
    expect((await request.get(`${API}/api/profile`, { headers: auth })).status()).toBe(401);
  });

  test('logout revokes the opaque session token', async ({ request }) => {
    const { sessionToken } = await login(request, 20, 'qa-password-20', '203.0.113.72');
    const auth = { authorization: `Bearer ${sessionToken}` };

    expect((await request.get(`${API}/api/profile`, { headers: auth })).status()).toBe(200);
    await request.post(`${API}/api/auth/logout`, { headers: auth, data: { token: sessionToken } });
    expect((await request.get(`${API}/api/profile`, { headers: auth })).status()).toBe(401);
  });
});
