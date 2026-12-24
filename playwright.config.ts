import { defineConfig, devices } from '@playwright/test';
import { resolve } from 'node:path';

// The frontend and backend can be checked out independently. Point this at the
// isolated backend checkout for local QA instead of requiring a nested
// ./server directory inside the frontend worktree.
const frontendDir = __dirname;
const qaServerDir = resolve(frontendDir, process.env.TRUEDIET_QA_SERVER_DIR || 'server');
const includeWebUiServer = process.env.TRUEDIET_PLAYWRIGHT_API_ONLY !== 'true';

/**
 * Screen 26 QA:
 *  - `api` project: the real API on the isolated QA database (port 3100).
 *  - `ui` project: the exported Expo web build served from dist/ (port 8082).
 *
 * The QA stack is disposable and separate from production: PostgreSQL runs on
 * port 5433 with database truediet_qa (see server/scripts/qa-serve-api.mjs).
 */
export default defineConfig({
  testDir: './e2e',
  timeout: 90_000,
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:8082',
    trace: 'off',
  },
  webServer: [
    {
      command: 'node scripts/run-playwright-qa-server.mjs',
      cwd: frontendDir,
      url: 'http://127.0.0.1:3100/health',
      reuseExistingServer: false,
      timeout: 240_000,
    },
    ...(includeWebUiServer
      ? [
          {
            command: 'node e2e/serve-dist.mjs',
            url: 'http://127.0.0.1:8082',
            reuseExistingServer: true,
            timeout: 30_000,
          },
        ]
      : []),
  ],
  projects: [
    {
      name: 'api',
      testMatch: /(screen(2[6789]|3[012345678])|diagnostics|security|auth-session|auth-expiry|email-verification|voice-size|recipes|oauth-state|tracking)\.api\.spec\.ts/,
      use: { baseURL: 'http://127.0.0.1:3100' },
    },
    {
      name: 'ui',
      testMatch: /screen26\.ui\.spec\.ts/,
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
