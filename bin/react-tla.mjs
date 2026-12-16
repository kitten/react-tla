#!/usr/bin/env node
import { fileURLToPath } from 'node:url';
import { runInherited } from '../kit/host-replay.mjs';

const args = process.argv.slice(2);
const usage = `Usage:
  react-tla conformance [options]
  react-tla explain <NNNN#bN|Module#Property|path/Module.tla#Property|Flight-case-ID>
  react-tla check [suite|model options]

Conformance options include --source, --mode, --host, --strict, --leaf <name>,
--adapter <path>, --adapter-version <ver> and --report <path>.`;

async function main() {
  if (args.length === 0) {
    console.error(usage);
    process.exitCode = 1;
    return;
  }
  if (args.length === 1 && (args[0] === '--help' || args[0] === '-h')) {
    console.log(usage);
    return;
  }

  const [command, ...rest] = args;
  if (command === 'conformance') {
    const { formatReportSummary, runReport } = await import('../kit/reporting/report.mjs');
    const { reports, unexpected, unused, clean, reportPath, summary } = await runReport(rest);
    console.error(formatReportSummary(summary));
    if (reportPath) {
      console.log(JSON.stringify({
        report: reportPath,
        verdict: summary.verdict,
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
    return;
  }

  if (command === 'explain') {
    const { proofLookup } = await import('../scripts/reference/explain.mjs');
    const lines = rest.length === 1 && (await proofLookup())(rest[0]);
    if (lines) console.log(lines.join('\n'));
    else {
      console.error(rest.length === 1 ? `Unknown proof: ${rest[0]}` : 'explain takes exactly one proof key.');
      process.exitCode = 1;
    }
    return;
  }

  if (command === 'check') {
    const checkSuite = fileURLToPath(new URL('../scripts/check-suite.mjs', import.meta.url));
    const { error, status } = runInherited({
      executable: process.execPath,
      argv: [checkSuite, ...rest],
      cwd: new URL('../', import.meta.url),
    });
    if (error) {
      console.error(error.message);
      process.exitCode = 1;
      return;
    }
    process.exitCode = status ?? 1;
    return;
  }

  console.error(`Unknown react-tla command: ${command}`);
  console.error(usage);
  process.exitCode = 1;
}

await main();
