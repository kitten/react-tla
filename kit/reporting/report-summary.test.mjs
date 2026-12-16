import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { evaluateGate } from './allowed.mjs';
import { formatReportSummary, summarizeReport } from './report.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const cliPath = fileURLToPath(new URL('./cli.mjs', import.meta.url));
const binPath = fileURLToPath(new URL('../../bin/react-tla.mjs', import.meta.url));
const checkPath = fileURLToPath(new URL('../../scripts/check.mjs', import.meta.url));

describe('item 1.2: exported result summaries and model-check markers', () => {
  test('summarizeReport and formatReportSummary report allowed FAIL counts, ruling IDs, and checked at bounds', async () => {
    const pin = readFileSync(join(root, 'react.sha'), 'utf8').trim();
    const files = [
      `black-box-19.3.1-development.json`,
      `black-box-19.3.1-production.json`,
      `grey-box-${pin.slice(0, 12)}-development.json`,
      `grey-box-${pin.slice(0, 12)}-production.json`,
    ];
    const reports = files.map((file) => JSON.parse(readFileSync(join(root, 'conformance/reports', file), 'utf8')));
    const checks = reports.flatMap((entry) => entry.checks);
    const variants = ['main', 'release'].flatMap((source) =>
      ['development', 'production'].flatMap((mode) =>
        ['mutation', 'persistence'].map((hostMode) => ({ source, mode, hostMode }))));
    const { unexpected, unused } = await evaluateGate(checks, { reports, variants, complete: true });
    expect(unexpected).toEqual([]);
    expect(unused).toEqual([]);

    const summary = summarizeReport({ checks, unexpected, unused, drift: [] });
    expect(summary).toMatchObject({
      verdict: 'checked at bounds',
      failed: 17,
      allowedFails: 17,
      unexpectedFails: 0,
      rulings: ['Q64', 'Q65', 'R-002', 'R-093', 'R-096', 'R-158'],
      rulingCounts: { Q64: 1, Q65: 1, 'R-002': 8, 'R-093': 2, 'R-096': 1, 'R-158': 4 },
      unexpected: 0,
      unused: 0,
      drift: 0,
      clean: true,
    });

    const line = formatReportSummary(summary);
    expect(line).toContain('checked at bounds:');
    expect(line).toContain('17 allowed FAIL, 0 unexpected FAIL');
    expect(line).toContain('allowed FAIL rulings: Q64 (1), Q65 (1), R-002 (8), R-093 (2), R-096 (1), R-158 (4)');
  });

  test('summarizeReport separates unexpected FAILs, ignores inherited rulings, and refuses checked at bounds on drift or empty runs', () => {
    const inherited = Object.create({ ruling: 'R-999' });
    inherited.id = 'custom/allowed-without-own-ruling/release/production/mutation';
    inherited.status = 'FAIL';

    const mixed = summarizeReport({
      checks: [
        { id: 'a/release/production/mutation', status: 'PASS' },
        { id: 'update-queue/retain-render-adjustments/release/production/mutation', status: 'FAIL', ruling: 'R-002' },
        { id: 'update-queue/rebase/release/production/mutation', status: 'FAIL', ruling: 'R-999' },
        inherited,
      ],
      unexpected: ['update-queue/rebase/release/production/mutation'],
      unused: [],
    });
    expect(mixed).toMatchObject({
      verdict: 'FAIL',
      checks: 4,
      passed: 1,
      failed: 3,
      allowedFails: 2,
      unexpectedFails: 1,
      rulings: ['R-002'],
      rulingCounts: { 'R-002': 1 },
      unexpected: 1,
      clean: false,
    });
    expect(formatReportSummary(mixed)).toContain('FAIL:');
    expect(formatReportSummary(mixed)).toContain('2 allowed FAIL, 1 unexpected FAIL');
    expect(formatReportSummary(mixed)).toContain('allowed FAIL rulings: R-002 (1)');

    const drifted = summarizeReport({
      checks: [{ id: 'empty-root/release/production/mutation', status: 'PASS' }],
      unexpected: [],
      unused: [],
      drift: ['black-box-19.3.1-production.json'],
    });
    expect(drifted.verdict).toBe('FAIL');
    expect(drifted.clean).toBe(false);
    expect(formatReportSummary(drifted)).toContain('drift: 1');

    const unusedOnly = summarizeReport({
      checks: [{ id: 'update-queue/retain-render-adjustments/release/production/mutation', status: 'PASS' }],
      unexpected: [],
      unused: ['update-queue/retain-render-adjustments/release/production/mutation'],
    });
    expect(unusedOnly.verdict).toBe('FAIL');
    expect(unusedOnly.clean).toBe(false);
    expect(formatReportSummary(unusedOnly)).toContain('FAIL:');
    expect(formatReportSummary(unusedOnly)).toContain('unused: 1');

    const empty = summarizeReport({ checks: [], unexpected: [], unused: [] });
    expect(empty.verdict).toBe('no checks run');
    expect(empty.clean).toBe(true);
  });

  test('conformance CLI and react-tla bin print allowed FAIL counts, ruling IDs, and checked at bounds', () => {
    const dir = mkdtempSync(join(tmpdir(), 'rtla-item12-'));
    try {
      const reportFile = join(dir, 'update-queue.json');
      const cli = spawnSync(process.execPath, [
        cliPath,
        '--source', 'release',
        '--mode', 'production',
        '--host', 'mutation',
        '--leaf', 'update-queue',
        '--report', reportFile,
      ], { cwd: root, encoding: 'utf8', timeout: 30000 });
      expect(cli.status, cli.stderr).toBe(0);
      expect(cli.stderr).toContain('checked at bounds:');
      expect(cli.stderr).toContain('1 allowed FAIL, 0 unexpected FAIL');
      expect(cli.stderr).toContain('allowed FAIL rulings: R-002 (1)');

      const stdoutSummary = JSON.parse(cli.stdout);
      expect(stdoutSummary).toMatchObject({
        report: reportFile,
        verdict: 'checked at bounds',
        failed: 1,
        allowedFails: 1,
        unexpectedFails: 0,
        rulings: ['R-002'],
        rulingCounts: { 'R-002': 1 },
        unexpected: 0,
        unused: 0,
        clean: true,
      });

      const saved = JSON.parse(readFileSync(reportFile, 'utf8'));
      expect(saved.summary).toMatchObject({
        verdict: 'checked at bounds',
        failed: 1,
        allowedFails: 1,
        unexpectedFails: 0,
        rulings: ['R-002'],
        rulingCounts: { 'R-002': 1 },
        clean: true,
      });

      const bin = spawnSync(binPath, [
        'conformance',
        '--source', 'release',
        '--mode', 'production',
        '--host', 'mutation',
        '--leaf', 'update-queue',
      ], { cwd: root, encoding: 'utf8', timeout: 30000 });
      expect(bin.status, bin.stderr).toBe(0);
      expect(bin.stderr).toContain('checked at bounds:');
      expect(bin.stderr).toContain('1 allowed FAIL, 0 unexpected FAIL');
      expect(bin.stderr).toContain('allowed FAIL rulings: R-002 (1)');
      const binOut = JSON.parse(bin.stdout);
      expect(binOut.summary).toMatchObject({
        verdict: 'checked at bounds',
        failed: 1,
        allowedFails: 1,
        unexpectedFails: 0,
        rulings: ['R-002'],
        rulingCounts: { 'R-002': 1 },
        clean: true,
      });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }, 40000);

  test('scripts/check.mjs prints checked at bounds for exhaustive runs and PARTIAL for --only and --quick', () => {
    const exhaustive = spawnSync(process.execPath, [checkPath, '--addon', 'devtools'], {
      cwd: root, encoding: 'utf8', timeout: 30000,
    });
    expect(exhaustive.status, exhaustive.stderr).toBe(0);
    expect(exhaustive.stdout).toContain('Checked 3 modules and 4 mutants (checked at bounds)');
    expect(exhaustive.stdout).not.toContain('PARTIAL CHECK');

    const only = spawnSync(process.execPath, [checkPath, '--only', 'UpdateQueueEnvironmentCheck'], {
      cwd: root, encoding: 'utf8', timeout: 30000,
    });
    expect(only.status, only.stderr).toBe(0);
    expect(only.stdout).toContain('PARTIAL CHECK:');
    expect(only.stdout).not.toContain('NOT RUN (deep)');
    expect(only.stdout).not.toContain('(checked at bounds)');

    const quick = spawnSync(process.execPath, [checkPath, '--addon', 'devtools', '--quick'], {
      cwd: root, encoding: 'utf8', timeout: 30000,
    });
    expect(quick.status, quick.stderr).toBe(0);
    expect(quick.stdout).toContain('PARTIAL CHECK:');
    expect(quick.stdout).not.toContain('(checked at bounds)');

    const quickOnly = spawnSync(process.execPath, [checkPath, '--quick', '--only', 'UpdateQueueEnvironmentCheck'], {
      cwd: root, encoding: 'utf8', timeout: 30000,
    });
    expect(quickOnly.status, quickOnly.stderr).toBe(0);
    expect(quickOnly.stdout).toContain('NOT RUN (deep)');
    expect(quickOnly.stdout).toContain('PARTIAL CHECK:');
    expect(quickOnly.stdout).not.toContain('(checked at bounds)');

    const listed = spawnSync(process.execPath, [checkPath, '--quick', '--list'], {
      cwd: root, encoding: 'utf8', timeout: 30000,
    });
    expect(listed.status, listed.stderr).toBe(0);
    expect(listed.stdout).not.toContain('PARTIAL');
    expect(listed.stdout).not.toContain('checked at bounds');
  }, 40000);
});
