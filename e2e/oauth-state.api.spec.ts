import { expect, test } from '@playwright/test';
// QA-only database access to seed OAuth state rows. The isolated QA database
// on port 5433 is disposable; this spec never touches production.
// @ts-ignore - the pg package lives in the backend workspace without frontend types
import pg from '../server/node_modules/pg/lib/index.js';

const API = 'http://127.0.0.1:3100';
const QA_DB = 'postgresql://postgres:postgres@127.0.0.1:5433/truediet_qa';

async function insertState(state: string, expiresAt: Date) {
  const pool = new pg.Pool({ connectionString: QA_DB });
  try {
    await pool.query(
      'insert into verification (id, identifier, value, expires_at) values ($1, $2, $3, $4)',
      [crypto.randomUUID(), `google_oauth:${state}`, 'truediet://auth-callback', expiresAt]
    );
  } finally {
    await pool.end();
  }
}

async function countState(state: string): Promise<number> {
  const pool = new pg.Pool({ connectionString: QA_DB });
  try {
    const res = await pool.query('select count(*)::int n from verification where identifier = $1', [
      `google_oauth:${state}`,
    ]);
    return res.rows[0].n;
  } finally {
    await pool.end();
  }
}

const callback = (request: any, state?: string) =>
  request.get(`${API}/api/auth/google/callback${state ? `?state=${encodeURIComponent(state)}` : ''}`, {
    maxRedirects: 0,
  });

test.describe('Google OAuth state validation', () => {
  test('rejects a missing state without issuing a session', async ({ request }) => {
    const res = await callback(request);
    expect(res.status()).toBe(302);
    const location = res.headers()['location'];
    expect(location).toContain('error=');
    expect(location).toContain('Invalid%20OAuth%20state');
    expect(location).not.toContain('token=');
    expect(location).not.toContain('sessionToken=');
  });

  test('rejects an invalid state without issuing a session', async ({ request }) => {
    const res = await callback(request, 'not-a-real-state');
    expect(res.status()).toBe(302);
    const location = res.headers()['location'];
    expect(location).toContain('Invalid%20OAuth%20state');
    expect(location).not.toContain('token=');
  });

  test('rejects an expired state, consumes it, and issues no session', async ({ request }) => {
    const state = `qa-expired-${Date.now()}`;
    await insertState(state, new Date(Date.now() - 60_000));

    const res = await callback(request, state);
    expect(res.status()).toBe(302);
    const location = res.headers()['location'];
    expect(location).toContain('session%20expired');
    expect(location).not.toContain('token=');
    // Consumed even when expired: it can never be retried.
    expect(await countState(state)).toBe(0);
  });

  test('a state is single-use and cannot be replayed', async ({ request }) => {
    const state = `qa-reuse-${Date.now()}`;
    await insertState(state, new Date(Date.now() + 10 * 60_000));

    // First use: state accepted (no code -> the flow reports it did not complete).
    const first = await callback(request, state);
    expect(first.status()).toBe(302);
    expect(first.headers()['location']).toContain('did%20not%20complete');

    // Replay: rejected as invalid.
    const second = await callback(request, state);
    expect(second.status()).toBe(302);
    expect(second.headers()['location']).toContain('Invalid%20OAuth%20state');
    expect(second.headers()['location']).not.toContain('token=');
  });

  test('concurrent callbacks with one state: exactly one proceeds', async ({ request }) => {
    const state = `qa-race-${Date.now()}`;
    await insertState(state, new Date(Date.now() + 10 * 60_000));

    const [a, b] = await Promise.all([callback(request, state), callback(request, state)]);
    const locations = [a.headers()['location'], b.headers()['location']];
    const accepted = locations.filter((l) => l.includes('did%20not%20complete')).length;
    const rejected = locations.filter((l) => l.includes('Invalid%20OAuth%20state')).length;
    expect(accepted).toBe(1);
    expect(rejected).toBe(1);
    for (const location of locations) expect(location).not.toContain('token=');
  });
});
