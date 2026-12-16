#!/usr/bin/env node
import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { runInherited } from '../kit/host-replay.mjs';

export const usage = `Usage:
  react-tla conformance [options]
  react-tla explain <NNNN#bN|Module#Property|path/Module.tla#Property|Module#Operator|Flight-case-ID|API|R-NNN|QNN>
  react-tla check [suite|model options]

Conformance options include --source, --mode, --host, --strict, --leaf <name>,
--adapter <path>, --adapter-version <ver>, --projection drained and --report <path>.`;

export async function runCli(
  argv = process.argv.slice(2),
  { stdout = console.log, stderr = console.error, proofLookup } = {},
) {
  if (argv.length === 0) {
    stderr(usage);
    return 1;
  }
  if (argv.length === 1 && (argv[0] === '--help' || argv[0] === '-h')) {
    stdout(usage);
    return 0;
  }

  const [command, ...rest] = argv;
  if (command === 'conformance') {
    const { builtReactStampMessage } = await import('../harness/adapter/load-react.mjs');
    const { formatReportSummary, runReport } = await import('../kit/reporting/report.mjs');
    let result;
    try {
      result = await runReport(rest);
    } catch (error) {
      if (error?.message === builtReactStampMessage) {
        stderr(builtReactStampMessage);
        return 1;
      }
      throw error;
    }
    const { reports, unexpected, unused, clean, reportPath, summary } = result;
    stderr(formatReportSummary(summary));
    if (reportPath) {
      stdout(JSON.stringify({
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
      stdout(JSON.stringify({ reports, unexpected, unused, summary }, null, 2));
    }
    return clean ? 0 : 1;
  }

  if (command === 'explain') {
    if (rest.length !== 1) {
      stderr('explain takes exactly one proof key.');
      return 1;
    }
    const loadLookup = proofLookup ?? (await import('../scripts/reference/explain.mjs')).proofLookup;
    try {
      const lines = (await loadLookup())(rest[0]);
      if (lines) {
        stdout(lines.join('\n'));
        return 0;
      }
      stderr(`Unknown proof: ${rest[0]}`);
      return 1;
    } catch (error) {
      stderr(error?.message ?? String(error));
      return 1;
    }
  }

  if (command === 'check') {
    const checkSuite = fileURLToPath(new URL('../scripts/check-suite.mjs', import.meta.url));
    const { error, status } = runInherited({
      executable: process.execPath,
      argv: [checkSuite, ...rest],
      cwd: new URL('../', import.meta.url),
    });
    if (error) {
      stderr(error.message);
      return 1;
    }
    return status ?? 1;
  }

  stderr(`Unknown react-tla command: ${command}`);
  stderr(usage);
  return 1;
}

function isMain() {
  if (!process.argv[1]) return false;
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

if (isMain()) {
  process.exitCode = await runCli(process.argv.slice(2));
}
