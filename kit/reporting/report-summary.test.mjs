import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test, vi } from 'vitest';
import { evaluateAllowList, evaluateGate, failAdjudicationFor } from './allowed.mjs';
import { loadLLPs } from '../../src/reference/verification/llps.mjs';
import { checkProofIndex, conformanceHints } from './proof.mjs';
import { adapterAreas, formatReportSummary, runReport, summarizeReport } from './report.mjs';

import * as pairs from './pairs.mjs';
import * as files from './report-files.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const cliPath = fileURLToPath(new URL('./cli.mjs', import.meta.url));
const binPath = fileURLToPath(new URL('../../src/cli/react-tla.mjs', import.meta.url));
const checkPath = fileURLToPath(new URL('../../src/cli/model-check.mjs', import.meta.url));

const retentionFailure = {
  status: 'FAIL', ruling: 'R-002', publications: ['', '1', '13', '12'],
  finding: 'A published adjustment disappears in a later publication',
};

describe('exported result summaries and model-check markers', () => {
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
    const docs = loadLLPs(root);
    const checkProof = checkProofIndex(docs);
    expect(checkProof('update-queue/custom-fixture/release/production/mutation'))
      .toMatchObject({ llp: '0010', key: '0010#b4' });
    for (const [fixture, llp] of Object.entries({
      fragment: '0316', 'effect-event': '0318', 'use-id': '0319', act: '0320',
      profiler: '0321', 'view-transition': '0323',
    })) {
      expect(checkProof(`core-api/${fixture}/release/development/mutation`)?.llp, fixture).toBe(llp);
    }
    for (const { id } of checks) {
      const proof = checkProof(id);
      expect(proof, id).toBeDefined();
      const { llp, key } = proof;
      expect(docs.get(llp).rules.has(key.split('#')[1]), id).toBe(true);
    }
    const fixtures = new Set(checks.map(({ id }) => id.split('/').slice(0, -3).join('/')));
    for (const pair of fixtures) {
      const [area, fixture] = pair.split('/');
      if (!adapterAreas.includes(area) || !fixture || fixture === 'generated') continue;
      expect(conformanceHints(fixture, checkProof).join('\n'), pair).toContain(`Conformance  ${area} ·`);
    }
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
      rulings: ['0130#b8', '0138#b6', 'R-002', 'R-093', 'R-096', 'R-158'],
      rulingCounts: { '0130#b8': 1, '0138#b6': 1, 'R-002': 8, 'R-093': 2, 'R-096': 1, 'R-158': 4 },
      unexpected: 0,
      unused: 0,
      drift: 0,
      clean: true,
    });

    const line = formatReportSummary(summary);
    expect(line).toContain('checked at bounds:');
    expect(line).toContain('17 allowed FAIL, 0 unexpected FAIL');
    expect(line).toContain('allowed FAIL rulings: 0130#b8 (1), 0138#b6 (1), R-002 (8), R-093 (2), R-096 (1), R-158 (4)');
    // Pin the classes independently of the summary, including both fixtures under R-093.
    expect(summary.allowedWitnesses).toBe(1541);
    expect(line.split('\n').slice(1)).toEqual([
      'allowed witnesses: 1541 total (source/mode/host)',
      '  0130#b8 flight-wire/rejecting-repeatable-surplus-next: main/prod/mut=1 (1 total)',
      '  0138#b6 flight-wire/late-pipe-owed-item: main/prod/mut=1 (1 total)',
      '  R-002 update-queue/retain-render-adjustments: main/dev/mut=1 main/dev/pers=1 main/prod/mut=1 main/prod/pers=1 ' +
        'release/dev/mut=1 release/dev/pers=1 release/prod/mut=1 release/prod/pers=1 (8 total)',
      '  R-093 flight-wire/map-bare-field-alias: main/prod/mut=1 (1 total)',
      '  R-093 flight-wire/set-bare-field-alias: main/prod/mut=1 (1 total)',
      '  R-096 flight-wire/blob-formdata-root-alias: main/prod/mut=1 (1 total)',
      '  R-158 update-queue/generated: release/dev/mut=382 release/dev/pers=382 ' +
        'release/prod/mut=382 release/prod/pers=382 (1528 total)',
    ]);
  });

  test('counts each generated witness under its own ruling, irrespective of replay count and row order', () => {
    const name = 'update-queue/generated';
    const checks = [
      { id: name + '/release/production/persistence', status: 'FAIL', ruling: 'R-666', counterexamples: [
        { ruling: 'R-158', replays: [{}, {}] }, { ruling: 'R-999' }, { ruling: 'R-158' },
      ] },
      { id: name + '/release/development/mutation', status: 'FAIL', counterexamples: [{ ruling: 'R-158' }] },
    ];
    const summary = summarizeReport({ checks });
    expect(summary).toMatchObject({
      allowedFails: 2, rulingCounts: { 'R-158': 2, 'R-999': 1 }, allowedWitnesses: 4,
    });
    expect(summary.allowedFailureClasses).toEqual([
      { name, ruling: 'R-158', total: 3, byConfiguration: {
        'release/development/mutation': 1, 'release/production/persistence': 2,
      } },
      { name, ruling: 'R-999', total: 1, byConfiguration: { 'release/production/persistence': 1 } },
    ]);
    expect(formatReportSummary(summarizeReport({ checks: checks.toReversed() }))).toBe(formatReportSummary(summary));
  });

  test('summarizeReport separates unexpected FAILs, ignores inherited rulings, and refuses checked at bounds on drift or empty runs', () => {
    const inherited = Object.create({ ruling: 'R-999' });
    inherited.id = 'custom/allowed-without-own-ruling/release/production/mutation';
    inherited.status = 'FAIL';

    const mixed = summarizeReport({
      checks: [
        { id: 'a/release/production/mutation', status: 'PASS' },
        { id: 'update-queue/retain-render-adjustments/release/production/mutation', status: 'FAIL', ruling: 'R-002', counterexamples: [{ ruling: 'R-666' }] },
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
    expect(empty.allowedFailureClasses).toEqual([]);
    expect(empty.allowedWitnesses).toBe(0);
    expect(empty).not.toHaveProperty('projection');

    const drained = summarizeReport({
      checks: [{ id: 'update-queue/rebase/release/production/mutation', status: 'PASS' }],
      unexpected: [],
      unused: [],
      projection: 'drained',
    });
    expect(drained.projection).toBe('drained');
    expect(drained.verdict).toBe('checked at bounds');
    expect(formatReportSummary(drained)).toContain('projection: drained');
  });

  test('a live grade cannot be transferred to changed observations or mutated through its index sets', async () => {
    const id = 'update-queue/retain-render-adjustments/main/production/mutation';
    const checks = [{ id, ...structuredClone(retentionFailure) }];
    const result = await evaluateGate(checks);
    const summary = () => summarizeReport({ checks, ...result });
    const indices = failAdjudicationFor(result.unexpected, checks);
    indices.allowedFailIndices.clear();
    indices.unexpectedFailIndices.add(0);
    expect(summary()).toMatchObject({ allowedFails: 1, unexpectedFails: 0 });
    checks[0].publications.push('2');
    expect(summary).toThrow(/changed after grading/);
    checks[0].publications.pop();
    checks[0].ruling = 'R-999';
    expect(summary).toThrow(/changed after grading/);
    checks[0].ruling = 'R-002';
    result.unused.push('other');
    expect(summary).toThrow(/changed after grading/);
    result.unused.pop();
    result.unexpected.push(id);
    expect(summary).toThrow(/changed after grading/);
  });

  test('attributes allowed FAIL rulings only from actually allowed rows on duplicate IDs', async () => {
    const id = 'update-queue/retain-render-adjustments/main/production/mutation';

    // Exact duplicate-ID fixture from kit/reporting/allowed.test.mjs:14-23
    const allowedTestFixture = [
      { id, ...retentionFailure },
      { id, status: 'FAIL', ruling: 'R-001' },
      { id, status: 'FAIL' },
      { id: 'update-queue/rebase/main/production/mutation', status: 'FAIL' },
      { id: 'report-only', status: 'INFO' },
    ];
    const gate = await evaluateGate(allowedTestFixture);
    expect(gate).toEqual({
      unexpected: [id, id, 'update-queue/rebase/main/production/mutation'],
      unused: [],
    });
    const fixtureSummary = summarizeReport({ checks: allowedTestFixture, ...gate });
    expect(fixtureSummary).toMatchObject({
      verdict: 'FAIL',
      checks: 5,
      passed: 0,
      failed: 4,
      allowedFails: 1,
      unexpectedFails: 3,
      info: 1,
      rulings: ['R-002'],
      rulingCounts: { 'R-002': 1 },
      unexpected: 3,
      unused: 0,
      clean: false,
    });
    const fixtureLine = formatReportSummary(fixtureSummary);
    expect(fixtureLine).toContain('1 allowed FAIL, 3 unexpected FAIL');
    expect(fixtureLine).toContain('allowed FAIL rulings: R-002 (1)');
    expect(fixtureLine).not.toContain('R-001');

    // Two ruled rows sharing an ID when only one is unexpected, in both orders
    for (const pair of [
      [{ id, ...retentionFailure }, { id, status: 'FAIL', ruling: 'R-001' }],
      [{ id, status: 'FAIL', ruling: 'R-001' }, { id, ...retentionFailure }],
    ]) {
      const result = await evaluateGate(pair);
      expect(result).toEqual({ unexpected: [id], unused: [] });
      const summary = summarizeReport({ checks: pair, ...result });
      expect(summary).toMatchObject({
        verdict: 'FAIL',
        allowedFails: 1,
        unexpectedFails: 1,
        rulings: ['R-002'],
        rulingCounts: { 'R-002': 1 },
      });
      expect(formatReportSummary(summary)).toContain('allowed FAIL rulings: R-002 (1)');
      expect(formatReportSummary(summary)).not.toContain('R-001');
    }

    // Custom allow-list allowing R-001 instead of R-002 proves adjudication drives attribution
    const customPair = [
      { id, ...retentionFailure },
      { id, status: 'FAIL', ruling: 'R-001' },
    ];
    const customGate = evaluateAllowList(
      customPair,
      [{ id, reason: 'Synthetic test exception', citation: 'R-001' }],
      new Set(['R-001']),
    );
    expect(customGate).toEqual({ unexpected: [id], unused: [] });
    const customSummary = summarizeReport({ checks: customPair, ...customGate });
    expect(customSummary).toMatchObject({
      verdict: 'FAIL',
      allowedFails: 1,
      unexpectedFails: 1,
      rulings: ['R-001'],
      rulingCounts: { 'R-001': 1 },
    });
    expect(formatReportSummary(customSummary)).not.toContain('R-002');

    // Generated duplicate-ID rows: one allowed (R-158) and one unexpected (R-999)
    const variant = { source: 'release', mode: 'production', hostMode: 'mutation' };
    const witness = { sequence: ['urgent'], position: null };
    const genId = 'update-queue/generated/release/production/mutation';
    const genPair = [
      { ...variant, id: genId, status: 'FAIL', counterexamples: [{ ...witness, ruling: 'R-158' }] },
      { ...variant, id: genId, status: 'FAIL', counterexamples: [{ ...witness, ruling: 'R-999' }] },
    ];
    const genGate = evaluateAllowList(
      genPair,
      [{ id: 'R-158', citation: 'R-158', reason: 'Recorded', scope: [{ ...variant, witnesses: [witness] }] }],
      new Set(['R-158']),
      { variants: [variant] },
    );
    expect(genGate).toEqual({ unexpected: [genId], unused: [] });
    const genSummary = summarizeReport({ checks: genPair, ...genGate });
    expect(genSummary).toMatchObject({
      verdict: 'FAIL',
      allowedFails: 1,
      allowedWitnesses: 1,
      allowedFailureClasses: [{ ruling: 'R-158', total: 1 }],
      unexpectedFails: 1,
      rulings: ['R-158'],
      rulingCounts: { 'R-158': 1 },
    });
    expect(formatReportSummary(genSummary)).not.toContain('R-999');

    // With only a duplicate ID, the allowed ruling is known but its witness count is not.
    const single = genPair[0];
    const multiple = { ...single, counterexamples: [
      ...single.counterexamples, { sequence: ['value'], position: null, ruling: 'R-158' },
    ] };
    for (const checks of [[single, multiple], [multiple, single]]) {
      const ambiguous = summarizeReport({ checks, unexpected: [genId] });
      expect(ambiguous).toMatchObject({
        allowedFails: 1, unexpectedFails: 1, rulingCounts: { 'R-158': 1 }, allowedFailureClasses: [],
      });
      expect(formatReportSummary(ambiguous)).not.toContain('allowed witnesses:');
    }

    // Manually constructed unexpected array with ambiguous duplicate IDs does not guess or leak rulings
    const manualAmbiguous = summarizeReport({
      checks: [
        { id, ...retentionFailure },
        { id, status: 'FAIL', ruling: 'R-001' },
      ],
      unexpected: [id],
      unused: [],
    });
    expect(manualAmbiguous).toMatchObject({
      verdict: 'FAIL',
      allowedFails: 1,
      unexpectedFails: 1,
      rulings: [],
      rulingCounts: {},
      allowedFailureClasses: [],
    });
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
      const expectedClasses = [{
        name: 'update-queue/retain-render-adjustments', ruling: 'R-002', total: 1,
        byConfiguration: { 'release/production/mutation': 1 },
      }];
      expect(stdoutSummary.allowedFailureClasses).toEqual(expectedClasses);
      expect(stdoutSummary.allowedWitnesses).toBe(1);
      expect(saved.summary.allowedFailureClasses).toEqual(expectedClasses);
      expect(cli.stderr).toContain('R-002 update-queue/retain-render-adjustments: release/prod/mut=1 (1 total)');
      expect(saved.reports[0].checks.find(row => row.status === 'FAIL')).not.toHaveProperty('proof');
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
      expect(binOut.summary.allowedFailureClasses).toEqual(expectedClasses);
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

  test('src/cli/model-check.mjs prints checked at bounds for exhaustive runs and selected passes for --only and --quick', () => {
    const exhaustive = spawnSync(process.execPath, [checkPath, '--addon', 'devtools'], {
      cwd: root, encoding: 'utf8', timeout: 30000,
    });
    expect(exhaustive.status, exhaustive.stderr).toBe(0);
    expect(exhaustive.stdout).toContain('Checked 4 modules and 38 mutants (checked at bounds)');
    expect(exhaustive.stdout).not.toContain('Selected checks passed.');

    const only = spawnSync(process.execPath, [checkPath, '--only', 'UpdateQueueEnvironmentCheck'], {
      cwd: root, encoding: 'utf8', timeout: 30000,
    });
    expect(only.status, only.stderr).toBe(0);
    expect(only.stdout).toContain('Selected checks passed.');
    expect(only.stdout).not.toContain('NOT RUN (deep)');
    expect(only.stdout).not.toContain('(checked at bounds)');

    const quick = spawnSync(process.execPath, [checkPath, '--addon', 'devtools', '--quick'], {
      cwd: root, encoding: 'utf8', timeout: 30000,
    });
    expect(quick.status, quick.stderr).toBe(0);
    expect(quick.stdout).toContain('Selected checks passed.');
    expect(quick.stdout).not.toContain('(checked at bounds)');

    const quickOnly = spawnSync(process.execPath, [checkPath, '--quick', '--only', 'UpdateQueueEnvironmentCheck'], {
      cwd: root, encoding: 'utf8', timeout: 30000,
    });
    expect(quickOnly.status, quickOnly.stderr).toBe(0);
    expect(quickOnly.stdout).toContain('NOT RUN (deep)');
    expect(quickOnly.stdout).toContain('Selected checks passed.');
    expect(quickOnly.stdout).not.toContain('(checked at bounds)');

    const listed = spawnSync(process.execPath, [checkPath, '--quick', '--list'], {
      cwd: root, encoding: 'utf8', timeout: 30000,
    });
    expect(listed.status, listed.stderr).toBe(0);
    expect(listed.stdout).not.toContain('PARTIAL');
    expect(listed.stdout).not.toContain('checked at bounds');
  }, 40000);
});

test('a gate with reference drift reports the same failure to API and summary callers', async () => {
  const pin = readFileSync(join(root, 'react.sha'), 'utf8').trim().slice(0, 12);
  const saved = JSON.parse(readFileSync(join(root, 'conformance/reports', 'grey-box-' + pin + '-production.json')));
  const rows = saved.checks.filter(row => row.hostMode === 'mutation');
  const pair = vi.spyOn(pairs, 'runPair').mockResolvedValue([rows]);
  const drift = vi.spyOn(files, 'reportDrift').mockResolvedValue(['changed-reference.json']);
  try {
    const result = await runReport(['--source', 'main', '--mode', 'production', '--host', 'mutation'], { gate: true });
    expect(result.unexpected).toEqual([]);
    expect(result.unused).toEqual([]);
    expect(result.summary.verdict).toBe('FAIL');
    expect(result.clean).toBe(false);
  } finally {
    drift.mockRestore();
    pair.mockRestore();
  }
});
