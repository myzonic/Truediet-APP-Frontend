import { expect, test } from '@playwright/test';

/**
 * Staff-only migration diagnostics. The QA stack sets a disposable staff key
 * and applies every migration at startup, so the QA status must be complete.
 */
const API = 'http://127.0.0.1:3100';
const STAFF_KEY = 'qa-staff-key-not-a-production-secret';

test.describe('Migration diagnostics', () => {
  test('rejects requests without a valid staff key', async ({ request }) => {
    expect((await request.get(`${API}/api/diagnostics/migrations`)).status()).toBe(401);
    expect(
      (
        await request.get(`${API}/api/diagnostics/migrations`, {
          headers: { 'x-dietitian-key': 'wrong-key' },
        })
      ).status()
    ).toBe(401);
  });

  test('reports a fully applied journal on QA with metadata only', async ({ request }) => {
    const res = await request.get(`${API}/api/diagnostics/migrations`, {
      headers: { 'x-dietitian-key': STAFF_KEY },
    });
    expect(res.status()).toBe(200);
    const body = await res.json();

    expect(body.journalError).toBeNull();
    expect(body.expectedCount).toBe(20);
    expect(body.appliedTableExists).toBe(true);
    expect(body.pending).toEqual([]);
    expect(body.unexpected).toEqual([]);
    expect(body.notificationsTable).toBe(true);

    // Metadata only: no connection string or credential fields.
    const text = JSON.stringify(body);
    expect(text).not.toContain('postgresql://');
    expect(text).not.toMatch(/postgres(ql)?:\/\/[^\s"]+/);
    for (const key of ['databaseUrl', 'connectionString', 'password', 'secret', 'env']) {
      expect(body).not.toHaveProperty(key);
    }
  });

  test('is read-only: repeated calls return identical applied records', async ({ request }) => {
    const headers = { 'x-dietitian-key': STAFF_KEY };
    const first = await (await request.get(`${API}/api/diagnostics/migrations`, { headers })).json();
    const second = await (await request.get(`${API}/api/diagnostics/migrations`, { headers })).json();
    expect(second.applied).toEqual(first.applied);
    expect(second.appliedCount).toBe(first.appliedCount);
  });
});
