import { existsSync, readFileSync, appendFileSync } from 'node:fs';
import { join } from 'node:path';

const escapeCommand = (value) =>
  String(value).replaceAll('%', '%25').replaceAll('\r', '%0D').replaceAll('\n', '%0A');
const notice = (title, message) =>
  console.log(`::notice title=${escapeCommand(title)}::${escapeCommand(message)}`);
const error = (title, message) =>
  console.log(`::error title=${escapeCommand(title)}::${escapeCommand(message)}`);
const summaryPath = process.env.GITHUB_STEP_SUMMARY;
const summary = [];

const jestPath = 'component-tests.json';
if (existsSync(jestPath)) {
  const report = JSON.parse(readFileSync(jestPath, 'utf8'));
  const line = `Frontend components: ${report.numPassedTests} passed, ${report.numFailedTests} failed, ${report.numPendingTests} skipped across ${report.numTotalTestSuites} suites.`;
  notice('Frontend component tests', line);
  summary.push(`- ${line}`);
  for (const suite of report.testResults || []) {
    for (const assertion of suite.assertionResults || []) {
      if (assertion.status === 'failed') {
        error('Frontend component failure', `${suite.name}: ${assertion.fullName}`);
      }
    }
  }
} else {
  summary.push('- Frontend component report was not produced.');
}

const playwrightPath = 'playwright-api-results.json';
if (existsSync(playwrightPath)) {
  const report = JSON.parse(readFileSync(playwrightPath, 'utf8'));
  const counts = { expected: 0, unexpected: 0, skipped: 0, flaky: 0 };
  let totalSeen = 0;
  const visit = (suite) => {
    for (const spec of suite.specs || []) {
      for (const test of spec.tests || []) {
        totalSeen += 1;
        if (Object.hasOwn(counts, test.status)) counts[test.status] += 1;
      }
    }
    for (const child of suite.suites || []) visit(child);
  };
  for (const suite of report.suites || []) visit(suite);
  const passed = counts.expected;
  const failed = counts.unexpected;
  const skipped = counts.skipped;
  const flaky = counts.flaky;
  const total = passed + failed + skipped + flaky;
  const line = `Playwright API: ${passed} passed, ${failed} failed, ${skipped} skipped, ${flaky} flaky (${total} total).`;
  notice('Playwright API results', line);
  notice('Playwright JSON structure', `Collected ${totalSeen} test entries; reporter stats: ${JSON.stringify(report.stats || {})}`);
  summary.push(`- ${line}`);
  if (failed || flaky) {
    error('Playwright API failures', line);
    const visitFailing = (suite, parents = []) => {
      const titles = suite.title ? [...parents, suite.title] : parents;
      for (const spec of suite.specs || []) {
        for (const test of spec.tests || []) {
          if (test.status === 'unexpected' || test.status === 'flaky') {
            error('Playwright failing test', `${[...titles, spec.title].join(' › ')} (${spec.file})`);
          }
        }
      }
      for (const child of suite.suites || []) visitFailing(child, titles);
    };
    for (const suite of report.suites || []) visitFailing(suite);
  }
} else {
  summary.push('- Playwright API report was not produced.');
}

notice(
  'CI step outcomes',
  JSON.stringify({
    frontendStatic: process.env.FRONTEND_STATIC,
    frontendComponents: process.env.FRONTEND_COMPONENTS,
    backendBuild: process.env.BACKEND_BUILD,
    backendTests: process.env.BACKEND_TESTS,
    playwrightDiscovery: process.env.PLAYWRIGHT_DISCOVERY,
    playwrightApi: process.env.PLAYWRIGHT_API,
  })
);

const qaStatusPath = process.env.RUNNER_TEMP
  ? join(process.env.RUNNER_TEMP, 'truediet-qa-api-server-status.json')
  : undefined;
if (qaStatusPath && existsSync(qaStatusPath)) {
  const qaStatus = JSON.parse(readFileSync(qaStatusPath, 'utf8'));
  notice('QA API server state', `${qaStatus.status}${qaStatus.details ? `: ${qaStatus.details}` : ''}`);
  summary.push(`- QA API server: ${qaStatus.status}.`);
} else {
  notice('QA API server state', 'no launcher status file was produced');
  summary.push('- QA API server: launcher status file was not produced.');
}

if (summaryPath) appendFileSync(summaryPath, `${summary.join('\n')}\n`);
