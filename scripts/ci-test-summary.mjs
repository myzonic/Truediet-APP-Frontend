import { existsSync, readFileSync, appendFileSync } from 'node:fs';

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
  const visit = (suite) => {
    for (const spec of suite.specs || []) {
      for (const test of spec.tests || []) {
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

if (summaryPath) appendFileSync(summaryPath, `${summary.join('\n')}\n`);
