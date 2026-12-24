import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const backendDir = resolve(process.env.TRUEDIET_QA_SERVER_DIR || 'server');
const requireFromBackend = createRequire(resolve(backendDir, 'package.json'));

// Playwright lives in the frontend workspace while PostgreSQL dependencies
// and the disposable QA server live in the independently checked-out backend.
export const pg = requireFromBackend('pg');
export const QA_DATABASE_URL =
  process.env.TRUEDIET_QA_DATABASE_URL ||
  'postgresql://postgres:postgres@127.0.0.1:5433/truediet_qa';
