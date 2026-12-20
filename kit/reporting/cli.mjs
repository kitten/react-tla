import { builtReactStampMessage } from '../../harness/adapter/load-react.mjs';
import { buildRequired, conformanceUsage } from '../../src/cli/react-tla.mjs';
import { formatReportSummary, runReport } from './report.mjs';

const args = process.argv.slice(2);
if (args.includes('--help') || args.includes('-h')) {
  console.log(conformanceUsage);
} else {
  try {
    const { reports, checks, unexpected, unused, clean, reportPath, summary } = await runReport(args);
    console.error(formatReportSummary(summary, checks));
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
        allowedFailureClasses: summary.allowedFailureClasses,
        allowedWitnesses: summary.allowedWitnesses,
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
    if (error?.cliError || error?.message === builtReactStampMessage ||
        (typeof error?.code === 'string' && error.code.startsWith('ERR_PARSE_ARGS_'))) {
      console.error(error.message === builtReactStampMessage ? buildRequired : error.message);
      process.exitCode = 1;
    } else {
      throw error;
    }
  }
}
