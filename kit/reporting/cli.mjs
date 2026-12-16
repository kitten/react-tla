import { builtReactStampMessage } from '../../harness/adapter/load-react.mjs';
import { formatReportSummary, runReport } from './report.mjs';

try {
  const { reports, unexpected, unused, clean, reportPath, summary } = await runReport(process.argv.slice(2));
  console.error(formatReportSummary(summary));
  if (reportPath) {
    console.log(JSON.stringify({
      report: reportPath,
      verdict: summary.verdict,
      ...(summary.projection ? { projection: summary.projection } : {}),
      checks: summary.checks,
      passed: summary.passed,
      failed: summary.failed,
      allowedFails: summary.allowedFails,
      unexpectedFails: summary.unexpectedFails,
      rulings: summary.rulings,
      rulingCounts: summary.rulingCounts,
      skipped: summary.skipped,
      unexpected: summary.unexpected,
      unused: summary.unused,
      clean,
    }, null, 2));
  } else {
    console.log(JSON.stringify({ reports, unexpected, unused, summary }, null, 2));
  }
  if (!clean) process.exitCode = 1;
} catch (error) {
  if (error?.message === builtReactStampMessage) {
    console.error(builtReactStampMessage);
    process.exitCode = 1;
  } else {
    throw error;
  }
}
