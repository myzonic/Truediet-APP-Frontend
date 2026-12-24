import { spawn } from 'node:child_process';
import { resolve } from 'node:path';

const backendDir = resolve(process.env.TRUEDIET_QA_SERVER_DIR || 'server');
const serverScript = resolve(backendDir, 'scripts', 'qa-serve-api.mjs');
const child = spawn(process.execPath, ['--import', 'tsx', serverScript], {
  cwd: backendDir,
  env: process.env,
  stdio: ['ignore', 'pipe', 'pipe'],
});

let shuttingDown = false;
let stderrTail = '';
const redact = (text) =>
  text.replace(/(?:postgres(?:ql)?:\/\/)[^\s"']+/gi, 'postgresql://[redacted]');
const emit = (chunk, stream) => {
  const text = chunk.toString();
  if (stream === process.stderr) stderrTail = `${stderrTail}${text}`.slice(-6000);
  stream.write(text);
};
child.stdout.on('data', (chunk) => emit(chunk, process.stdout));
child.stderr.on('data', (chunk) => emit(chunk, process.stderr));

child.once('error', (error) => {
  if (shuttingDown) return;
  const message = redact(`${error.name}: ${error.message}`);
  console.log(`::error title=QA API server failed to start::${message}`);
  process.exitCode = 1;
});

child.once('exit', (code, signal) => {
  if (shuttingDown) return;
  const tail = redact(stderrTail.split(/\r?\n/).filter(Boolean).slice(-8).join(' | '));
  const message = `QA server exited (${signal || `code ${code}`}). ${tail}`.slice(0, 1800);
  console.log(`::error title=QA API server exited before Playwright readiness::${message}`);
  process.exitCode = code && code !== 0 ? code : 1;
});

const stop = () => {
  shuttingDown = true;
  if (child.exitCode === null) child.kill('SIGTERM');
};
process.once('SIGTERM', stop);
process.once('SIGINT', stop);
