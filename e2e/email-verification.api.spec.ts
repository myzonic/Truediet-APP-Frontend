import { expect, test } from '@playwright/test';
import { pg, QA_DATABASE_URL } from './qaDatabase';

const API = 'http://127.0.0.1:3100';

async function registerForVerification(request: import('@playwright/test').APIRequestContext) {
  const email = `verify-${crypto.randomUUID()}@qa.local`;
  const response = await request.post(`${API}/api/auth/register`, {
    headers: { 'x-forwarded-for': `198.51.100.${Math.floor(Math.random() * 200) + 1}` },
    data: { name: 'Verification QA', email, password: 'qa-email-password-1' },
  });
  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body.verificationEmailSent).toBe(true);
  return email;
}

async function verificationToken(email: string) {
  const pool = new pg.Pool({ connectionString: QA_DATABASE_URL });
  try {
    const result = await pool.query(
      'select value from verification where identifier = $1 order by expires_at desc limit 1',
      [email]
    );
    expect(result.rows).toHaveLength(1);
    return String(result.rows[0].value);
  } finally {
    await pool.end();
  }
}

test.describe('Email verification on isolated QA', () => {
  test('registration issues a one-time token and confirmation verifies the user', async ({ request }) => {
    const email = await registerForVerification(request);
    const token = await verificationToken(email);
    const confirmed = await request.post(`${API}/api/auth/verify-email/confirm`, { data: { token } });
    expect(confirmed.status()).toBe(200);
    expect((await confirmed.json()).success).toBe(true);

    const pool = new pg.Pool({ connectionString: QA_DATABASE_URL });
    try {
      const user = await pool.query('select email_verified from "user" where email = $1', [email]);
      expect(user.rows).toEqual([{ email_verified: true }]);
      const remaining = await pool.query('select count(*)::int n from verification where value = $1', [token]);
      expect(remaining.rows[0].n).toBe(0);
    } finally {
      await pool.end();
    }

    const replay = await request.post(`${API}/api/auth/verify-email/confirm`, { data: { token } });
    expect(replay.status()).toBe(400);
    expect((await replay.json()).code).toBe('INVALID_TOKEN');
  });

  test('expired token is rejected and removed without verifying the account', async ({ request }) => {
    const email = await registerForVerification(request);
    const token = await verificationToken(email);
    const pool = new pg.Pool({ connectionString: QA_DATABASE_URL });
    try {
      await pool.query('update verification set expires_at = now() - interval \'1 minute\' where value = $1', [token]);
    } finally {
      await pool.end();
    }

    const expired = await request.post(`${API}/api/auth/verify-email/confirm`, { data: { token } });
    expect(expired.status()).toBe(400);
    expect((await expired.json()).code).toBe('TOKEN_EXPIRED');

    const verifyPool = new pg.Pool({ connectionString: QA_DATABASE_URL });
    try {
      const user = await verifyPool.query('select email_verified from "user" where email = $1', [email]);
      expect(user.rows).toEqual([{ email_verified: false }]);
      const remaining = await verifyPool.query('select count(*)::int n from verification where value = $1', [token]);
      expect(remaining.rows[0].n).toBe(0);
    } finally {
      await verifyPool.end();
    }
  });

  test('missing and unknown verification tokens are rejected', async ({ request }) => {
    const missing = await request.post(`${API}/api/auth/verify-email/confirm`, { data: {} });
    expect(missing.status()).toBe(400);
    expect((await missing.json()).error).toBe('validation_error');

    const unknown = await request.post(`${API}/api/auth/verify-email/confirm`, {
      data: { token: `unknown-${crypto.randomUUID()}` },
    });
    expect(unknown.status()).toBe(400);
    expect((await unknown.json()).code).toBe('INVALID_TOKEN');
  });
});
