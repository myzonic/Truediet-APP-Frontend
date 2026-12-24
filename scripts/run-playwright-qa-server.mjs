import { spawn } from 'node:child_process';
import { appendFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const backendDir = resolve(process.env.TRUEDIET_QA_SERVER_DIR || 'server');
const serverScript = resolve(backendDir, 'scripts', 'qa-serve-api.mjs');
const child = spawn(process.execPath, ['--import', 'tsx', serverScript], {
  cwd: backendDir,
  env: process.env,
  stdio: ['ignore', 'pipe', 'pipe'],
});
const statusPath = process.env.RUNNER_TEMP
  ? join(process.env.RUNNER_TEMP, 'truediet-qa-api-server-status.json')
  : undefined;

let shuttingDown = false;
let stderrTail = '';
let stdoutTail = '';
let ready = false;
let healthChecks = 0;
let healthTimer;
const redact = (text) =>
  text.replace(/(?:postgres(?:ql)?:\/\/)[^\s"']+/gi, 'postgresql://[redacted]');
const writeSummary = (message) => {
  if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `- ${redact(message)}\n`);
  }
};
const writeStatus = (status, details = '') => {
  if (statusPath) writeFileSync(statusPath, JSON.stringify({ status, details: redact(details) }));
};
writeStatus('starting');
const emit = (chunk, stream) => {
  const text = chunk.toString();
  if (stream === process.stderr) stderrTail = `${stderrTail}${text}`.slice(-6000);
  else stdoutTail = `${stdoutTail}${text}`.slice(-6000);
  stream.write(text);
};
child.stdout.on('data', (chunk) => emit(chunk, process.stdout));
child.stderr.on('data', (chunk) => emit(chunk, process.stderr));

child.once('error', (error) => {
  if (shuttingDown) return;
  clearInterval(healthTimer);
  const message = redact(`${error.name}: ${error.message}`);
  writeStatus('process-error', message);
  writeSummary(`QA server process error: ${message}`);
  console.log(`::error title=QA API server failed to start::${message}`);
  process.exitCode = 1;
});

child.once('exit', (code, signal) => {
  if (shuttingDown) return;
  shuttingDown = true;
  clearInterval(healthTimer);
  const tail = redact(`${stdoutTail}\n${stderrTail}`.split(/\r?\n/).filter(Boolean).slice(-10).join(' | '));
  const message = `QA server exited (${signal || `code ${code}`}). ${tail}`.slice(0, 1800);
  writeStatus('exited', message);
  writeSummary(`QA server exited before readiness: ${message}`);
  console.log(`::error title=QA API server exited before Playwright readiness::${message}`);
  process.exitCode = code && code !== 0 ? code : 1;
});

const apiPort = Number(process.env.QA_API_PORT || 3100);
const healthUrl = `http://127.0.0.1:${apiPort}/health`;
healthTimer = setInterval(async () => {
  if (ready || shuttingDown) return;
  healthChecks += 1;
  try {
    const response = await fetch(healthUrl, { signal: AbortSignal.timeout(2000) });
    if (response.ok) {
      ready = true;
      writeStatus('ready');
      writeSummary('QA API health passed: PostgreSQL connected and required migrated tables are present.');
      console.log('::notice title=QA database health::PostgreSQL connection and migrated schema passed the API health check.');
      clearInterval(healthTimer);
      return;
    }
  } catch {
    // Keep waiting while the disposable database migrates and seeds.
  }
  if (healthChecks >= 120) {
    const tail = redact(`${stdoutTail}\n${stderrTail}`.split(/\r?\n/).filter(Boolean).slice(-10).join(' | '));
    writeStatus('health-timeout', tail);
    writeSummary(`QA API health timed out for ${healthUrl}: ${tail}`);
    console.log(`::error title=QA health check timed out::No healthy database/API response from ${healthUrl}. ${tail}`.slice(0, 1800));
    clearInterval(healthTimer);
    shuttingDown = true;
    child.kill('SIGTERM');
    process.exitCode = 1;
  }
}, 1000);

const stop = () => {
  shuttingDown = true;
  clearInterval(healthTimer);
  writeStatus(ready ? 'stopping-after-ready' : 'stopped-before-ready');
  if (ready) writeSummary('QA API shutdown requested after readiness; PostgreSQL service teardown is managed by GitHub Actions.');
  else writeSummary('QA API shutdown requested before health readiness.');
  if (child.exitCode === null) child.kill('SIGTERM');
};
process.once('SIGTERM', stop);
process.once('SIGINT', stop);
