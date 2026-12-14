import { expect, test } from '@playwright/test';
// QA-only database access to expire a session row. The isolated QA database on
// port 5433 is disposable; this spec never touches production.
// @ts-ignore - the pg package lives in the backend workspace without frontend types
import pg from '../server/node_modules/pg/lib/index.js';

const API = 'http://127.0.0.1:3100';
const QA_DB = 'postgresql://postgres:postgres@127.0.0.1:5433/truediet_qa';

async function login(request: import('@playwright/test').APIRequestContext, ip: string) {
  const res = await request.post(`${API}/api/auth/login`, {
    headers: { 'x-forwarded-for': ip },
    data: { email: 'qa-user-20@qa.local', password: 'qa-password-20' },
  });
  const text = await res.text();
  expect(res.status(), text).toBe(200);
  const body = JSON.parse(text);
  return { jwt: body.token as string, sessionToken: body.session.token as string };
}

test.describe('Expired session verification', () => {
  test('an expired database session rejects its JWT while a live session still works', async ({ request }) => {
    const { jwt } = await login(request, '203.0.113.80');
    const auth = { authorization: `Bearer ${jwt}` };
    expect((await request.get(`${API}/api/profile`, { headers: auth })).status()).toBe(200);

    // Expire every session of this QA user in the disposable QA database.
    const pool = new pg.Pool({ connectionString: QA_DB });
    try {
      const res = await pool.query(
        "update session set expires_at = now() - interval '1 hour' where user_id = 'qa-user-20'"
      );
      expect(res.rowCount).toBeGreaterThanOrEqual(1);
      const live = await pool.query(
        "select count(*)::int n from session where user_id = 'qa-user-20' and expires_at >= now()"
      );
      expect(live.rows[0].n).toBe(0);
    } finally {
      await pool.end();
    }

    // The JWT is now rejected even though its signature is still valid...
    expect((await request.get(`${API}/api/profile`, { headers: auth })).status()).toBe(401);

    // ...while a fresh, live session works normally.
    const { jwt: freshJwt } = await login(request, '203.0.113.81');
    expect(
      (await request.get(`${API}/api/profile`, { headers: { authorization: `Bearer ${freshJwt}` } })).status()
    ).toBe(200);
  });
});
