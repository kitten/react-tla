import { runReport } from './report.mjs';

const { reports, checks, unexpected, unused, clean, reportPath } = await runReport(process.argv.slice(2));
if (reportPath) {
  console.log(JSON.stringify({
    report: reportPath,
    checks: checks.length,
    passed: checks.filter(({ status }) => status === 'PASS').length,
    failed: checks.filter(({ status }) => status === 'FAIL').length,
    skipped: checks.filter(({ status }) => status === 'SKIP').length,
    unexpected: unexpected.length,
    unused: unused.length,
    clean,
  }, null, 2));
} else {
  console.log(JSON.stringify({ reports, unexpected, unused }, null, 2));
}
if (!clean) process.exitCode = 1;
