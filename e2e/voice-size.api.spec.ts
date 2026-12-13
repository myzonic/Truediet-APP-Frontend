import { expect, test } from '@playwright/test';
import http from 'node:http';

/**
 * Voice upload size enforcement at the HTTP layer.
 * The live Groq transcription is NOT tested (no authorized key or device);
 * only the size and auth guards are exercised.
 */
const API = 'http://127.0.0.1:3100';
const OVER_LIMIT = 22 * 1024 * 1024; // voice cap is 21 MiB

function chunkedPost(path: string, totalBytes: number, headers: Record<string, string>): Promise<{ status: number; body: string }> {
  return new Promise((resolve, reject) => {
    const req = http.request(
      `http://127.0.0.1:3100${path}`,
      { method: 'POST', headers: { ...headers, 'transfer-encoding': 'chunked' } },
      (res) => {
        let body = '';
        res.on('data', (d) => {
          body += d;
        });
        res.on('end', () => resolve({ status: res.statusCode || 0, body }));
      }
    );
    req.on('error', reject);
    const chunk = Buffer.alloc(1024 * 1024, 0x61);
    let sent = 0;
    const write = () => {
      while (sent < totalBytes) {
        const size = Math.min(chunk.length, totalBytes - sent);
        sent += size;
        if (!req.write(chunk.subarray(0, size))) {
          req.once('drain', write);
          return;
        }
      }
      req.end();
    };
    write();
  });
}

test.describe('Voice upload size enforcement', () => {
  test('unauthenticated voice requests are rejected', async ({ request }) => {
    const res = await request.post(`${API}/api/voice/transcribe`, {
      data: { audioBase64: 'AAAA' },
    });
    expect(res.status()).toBe(401);
  });

  test('oversized voice uploads with Content-Length are rejected with 413', async ({ request }) => {
    const res = await request.post(`${API}/api/voice/transcribe`, {
      headers: { authorization: 'Bearer qa-token-01' },
      data: { audioBase64: 'a'.repeat(OVER_LIMIT) },
    });
    expect(res.status()).toBe(413);
  });

  test('oversized chunked voice uploads are rejected with 413 while streaming', async () => {
    const res = await chunkedPost('/api/voice/transcribe', OVER_LIMIT, {
      authorization: 'Bearer qa-token-01',
      'content-type': 'application/json',
    });
    expect(res.status).toBe(413);
  });

  test('live Groq transcription is not exercised here', () => {
    // Documented explicitly: a real authorized request needs GROQ_API_KEY and
    // audio on a device; neither is available in this environment.
    test.skip(true, 'No authorized Groq key or device audio in this environment');
  });
});
