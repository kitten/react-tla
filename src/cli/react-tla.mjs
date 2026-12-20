#!/usr/bin/env node
import { realpathSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInherited } from '../../kit/host-replay.mjs';

export const explainKeySpec =
  '<NNNN#bN|Module#Property|path/Module.tla#Property|Module#Operator|PublicModule|Flight-case-ID|conformance-check-ID|API|R-NNN|rulings|category|coverage|coverage/group|GNN|package>';

export const buildRequired = 'Source checkout only · Build React for the current pin.';

export const usage = `react-tla checks React behaviour against bounded TLA+ models. Requires Node 22+.
Model checks use everystate 0.4.13 (native or WebAssembly).

Usage
  react-tla explain <key>          Look up an API, proof or coverage gap.
  react-tla find [query] [--area <id>] [--json]
  react-tla explain <key> --walk [--reverse] [--json]
  react-tla models [query] [--json] List model names for integrationProfiles.
  react-tla check [suite|options]   Run model checks. Use --list for profiles.
  react-tla conformance [options]   Compare a React build or adapter with the models.
  react-tla compare-flight <dir>    Replay R-157 with a stamped .react directory.

Examples that need no React source build
  react-tla explain useState
  react-tla explain coverage
  react-tla check --only l5/library-contracts/SelectorStore.alt.cfg
  react-tla conformance --source release --mode production --leaf strict-mode

If react-tla isn't on your PATH, use ./node_modules/.bin/react-tla.

Run react-tla <command> --help for options. Full conformance needs a source build.

Start with the agent skill for workflows, adapters and library contracts.
  Skill   ${fileURLToPath(new URL('../../skills/react-tla/SKILL.md', import.meta.url))}
  README  ${fileURLToPath(new URL('../../README.md', import.meta.url))}`;

export const conformanceUsage = `Usage:
  react-tla conformance [options]

With an installed package, try --source release --leaf strict-mode or
--source release --leaf update-queue. The full suite needs a source build.

Options:
  --source <main|release|both>       Target build (default: release with --adapter, both otherwise)
  --mode <development|production|both>  Build mode (default: development)
  --host <mutation|persistence|both>    Host mode (default: mutation)
  --strict                           Enable strict grading. Generating update-queue checks without --adapter needs built React.
  --leaf <name>                      Select one or more conformance areas (repeatable or comma-separated)
  --adapter <path>                   Run a local Protocol 1 NDJSON or JS adapter against release areas
  --adapter-version <ver>            Expected React/runtime version string for --adapter handshake
  --projection drained               Grade --adapter update-queue checks by drained value instead of every frame
  --report <path>                    Write full JSON report to <path> and print summary JSON to stdout
  --help, -h                         Show this help`;

export const explainUsage = `Usage:
  react-tla explain ${explainKeySpec}
  react-tla find [query] [--area <id>] [--json]
  react-tla explain <key> --walk [--reverse] [--json]

Use find to browse areas or search by name. Walk a result ID to see evidence
and available actions. Add --reverse to follow references back to their callers.

Read-only lookup for one exact, case-sensitive key (no lookup flags):
  Coverage              coverage, coverage/devtools, coverage/packages, G61, react-devtools-core
  API name              useState, useReducer, Suspense, StrictMode, ...
  Public module         ContextContract, @0no-co/react-tla/contracts/context.tla
  LLP rule              0329#b1, 0010#b7, ...
  Model property        SelectorStore#FreshSelection, tree/.../Module.tla#Prop
  Contract operator     UpdateQueueContract#Publish, SuspenseContract#ShowContent
  Ruling                R-001, R-092
  Ruling records (JSON) rulings, MODEL-CORRECTION, CALLER-CONTRACT-BREACH
  Child identity        key, identity, reconciliation
  Release capture       captureReleaseTrace, captureReleaseTraceAsync, checkHookOrder
  React pin comparison  pin-refresh
  Flight case ID        flight/pin-refresh, late-pipe-witness, ...
  Conformance check ID  update-queue/eager-after-yield/release/production/mutation`;

function isHelpArg(arg) {
  return arg === '--help' || arg === '-h';
}

// Keep source-only launchers identifiable without suggesting a package-manager
// command in the consumer project. Leave the underlying evidence records intact.
function explainLine(line) {
  if (!line.includes('Source checkout only ·')) return line;
  return line
    .replaceAll('pnpm flight ', 'node conformance/flight/run.mjs ')
    .replaceAll('pnpm check ', 'node scripts/check/run.mjs ')
    .replaceAll('pnpm exec vitest ', 'node node_modules/vitest/vitest.mjs ')
    .replaceAll('pnpm exec node ', 'node ');
}

function isCliError(error, builtReactStampMessage) {
  return Boolean(
    error &&
    (error.cliError ||
      error.message === builtReactStampMessage ||
      (typeof error.code === 'string' && error.code.startsWith('ERR_PARSE_ARGS_'))),
  );
}

function resolveCheckArgs(rest) {
  const out = [];
  for (let i = 0; i < rest.length; i += 1) {
    const arg = rest[i];
    if (arg === '--timings-json' && i + 1 < rest.length) {
      out.push(arg, resolve(rest[i + 1]));
      i += 1;
    } else if (arg.startsWith('--timings-json=')) {
      const value = arg.slice('--timings-json='.length);
      out.push(`--timings-json=${value ? resolve(value) : value}`);
    } else {
      out.push(arg);
    }
  }
  return out;
}

export async function runCli(
  argv = process.argv.slice(2),
  { stdout = console.log, stderr = console.error, proofLookup } = {},
) {
  if (argv.length === 0) {
    stderr(usage);
    return 1;
  }
  if (argv.length === 1 && isHelpArg(argv[0])) {
    stdout(usage);
    return 0;
  }

  const [command, ...rest] = argv;
  if (command === 'compare-flight') {
    const help =
      'Usage: react-tla compare-flight <path-to-.react>\n' +
      'Requires matching React and Flight builds from the source checkout.\n' +
      'With React and React DOM 19.3.1 installed, run pnpm add -D react-server-dom-webpack@19.3.1';
    if (rest.length === 1 && isHelpArg(rest[0])) {
      stdout(help);
      return 0;
    }
    if (rest.length !== 1 || rest[0].startsWith('-')) {
      stderr(help);
      return 1;
    }
    try {
      const { compareFlight } = await import('../flight/compare.mjs');
      stdout(JSON.stringify(compareFlight(rest[0]), null, 2));
      return 0;
    } catch (error) {
      stderr(error.message);
      stderr(help);
      return 1;
    }
  }

  if (command === 'conformance') {
    if (rest.some(isHelpArg)) {
      stdout(conformanceUsage);
      return 0;
    }
    const { builtReactStampMessage } = await import('../../harness/adapter/load-react.mjs');
    const { formatReportSummary, runReport } = await import('../../kit/reporting/report.mjs');
    let result;
    try {
      result = await runReport(rest);
    } catch (error) {
      if (isCliError(error, builtReactStampMessage)) {
        stderr(error.message === builtReactStampMessage ? buildRequired : error.message);
        return 1;
      }
      throw error;
    }
    const { reports, checks, unexpected, unused, clean, reportPath, summary } = result;
    stderr(formatReportSummary(summary, checks));
    if (reportPath) {
      stdout(
        JSON.stringify(
          {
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
          },
          null,
          2,
        ),
      );
    } else {
      stdout(JSON.stringify({ reports, unexpected, unused, summary }, null, 2));
    }
    return clean ? 0 : 1;
  }

  if (
    command === 'models' ||
    command === 'find' ||
    (command === 'explain' && rest.includes('--walk'))
  ) {
    const { runDiscovery } = await import('../reference/lookup/browse.mjs');
    return runDiscovery(command, rest, { stdout, stderr });
  }

  if (command === 'explain') {
    if (rest.length === 1 && isHelpArg(rest[0])) {
      stdout(explainUsage);
      return 0;
    }
    if (rest.length !== 1) {
      stderr('explain takes exactly one proof key.');
      return 1;
    }
    const loadLookup = proofLookup ?? (await import('../reference/lookup/explain.mjs')).proofLookup;
    try {
      const lookup = await loadLookup();
      const lines = lookup(rest[0]);
      if (lines) {
        stdout(lines.map(explainLine).join('\n'));
        return 0;
      }
      stderr(lookup.unknownProof(rest[0]));
      return 1;
    } catch (error) {
      stderr(error?.message ?? String(error));
      return 1;
    }
  }

  if (command === 'check') {
    const only =
      rest[0] === '--only' && rest.length === 2
        ? rest[1]
        : rest.length === 1 && rest[0]?.startsWith('--only=')
          ? rest[0].slice(7)
          : undefined;
    if (only?.endsWith('.cfg')) {
      const { selectorDiagnostic } = await import('../reference/lookup/browse.mjs');
      const diagnostic = await selectorDiagnostic(only);
      if (diagnostic) {
        stderr(diagnostic);
        return 1;
      }
    }
    const checkSuite = fileURLToPath(new URL('./check.mjs', import.meta.url));
    const { error, status } = runInherited({
      executable: process.execPath,
      argv: [checkSuite, ...resolveCheckArgs(rest)],
      cwd: new URL('../../', import.meta.url),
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
