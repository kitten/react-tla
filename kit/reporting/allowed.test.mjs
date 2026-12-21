import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { withScratch } from '../host-replay.mjs';
import { writeCommittedReports } from './report-files.mjs';
import { expect, test } from 'vitest';
import { queueCoverage, scheduledExamples } from '../replay/explore.mjs';
import { evaluateGate } from './allowed.mjs';

test('a run that did not include a check does not call its allow-list entry unused', async () => {
  const variant = { source: 'main', mode: 'development', hostMode: 'mutation' };
  const { unexpected } = await evaluateGate([], { variants: [variant] });
  expect(unexpected).toEqual([]);
});

test('the known adjustment finding is the only allowed failure', async () => {
  const id = 'update-queue/retain-render-adjustments/main/production/mutation';
  const { unexpected } = await evaluateGate([
    { id, status: 'FAIL', ruling: 'R-002', publications: ['', '1', '13', '12'],
      finding: 'A published adjustment disappears in a later publication' },
    { id, status: 'FAIL', ruling: 'R-001' },
    { id, status: 'FAIL' },
    { id: 'update-queue/rebase/main/production/mutation', status: 'FAIL' },
    { id: 'report-only', status: 'INFO' },
  ]);
  expect(unexpected).toEqual([id, id, 'update-queue/rebase/main/production/mutation']);
});

test('R-002 requires the original adjustment loss even for one selected row', async () => {
  const file = new URL('../../conformance/reports/black-box-19.3.1-production.json', import.meta.url);
  const { build, grading, checks } = JSON.parse(readFileSync(file));
  const row = checks.find(r => r.ruling === 'R-002');
  const { id, source, mode, hostMode } = row;
  const assess = (change, projection) => {
    const selected = [{ ...row, ...change }];
    const plan = { build, grading, projection, checks: [row] };
    return evaluateGate(selected, {
      reports: [{ ...plan, checks: selected }], variants: [{ source, mode, hostMode }], complete: false,
    }, [plan]);
  };
  expect(await assess({})).toEqual({ unexpected: [], unused: [] });
  for (const change of [{ observations: { renders: 1 } }, { publications: [] }, { publications: ['', '1', '13', '123'] },
    { publications: ['', '3', ''] }, { finding: 'The fixture did not publish the adjustment' }]) {
    expect(await assess(change)).toEqual({ unexpected: [id], unused: [id] });
    expect((await evaluateGate([{ ...row, ...change }])).unexpected).toEqual([id]);
  }
  expect(await assess({}, 'drained')).toEqual({ unexpected: [id], unused: [id] });
});

test('generated failures require a class allow-list entry', async () => {
  const id = 'update-queue/generated/main/production/mutation';
  const { unexpected } = await evaluateGate([
    { id, status: 'FAIL', counterexamples: [{ sequence: ['urgent'], position: null }] },
    { id, status: 'FAIL', counterexamples: [{ ruling: 'R-002', sequence: ['urgent'], position: null }] },
  ]);
  expect(unexpected).toEqual([id, id]);
});

test('generated class requires its configuration, word and position, and stays used', async () => {
  const { evaluateAllowList } = await import('./allowed.mjs');
  const variant = { source: 'main', mode: 'production', hostMode: 'mutation' };
  const witness = { sequence: ['transition-a'], position: 9 };
  const entry = { id: 'R-011', citation: 'R-011', reason: 'Recorded difference',
    scope: [{ ...variant, witnesses: [witness] }] };
  const citations = new Set(['R-011']);
  const failure = { ...variant, id: 'update-queue/generated/main/production/mutation',
    status: 'FAIL', counterexamples: [{ ...witness, ruling: 'R-011' }] };
  const assess = (checks, allowed = [entry]) => evaluateAllowList(checks, allowed, citations, { variants: [variant] });
  expect(assess([failure]).unexpected).toEqual([]);
  const duplicate = [...failure.counterexamples, structuredClone(failure.counterexamples[0])];
  expect(assess([{ ...failure, counterexamples: duplicate }]).unexpected).toEqual([failure.id]);
  expect(assess([{ ...failure, hostMode: 'persistence' }]).unexpected).toContain(failure.id);
  expect(assess([{ ...failure, counterexamples: [{ ...witness, position: 0, ruling: 'R-011' }] }]).unexpected).toContain(failure.id);
  expect(assess([{ ...failure, status: 'PASS' }]).unused[0]).toMatch(/^R-011:/);
  expect(() => assess([failure], [{ ...entry, scope: undefined }])).toThrow(/requires a scoped list/);
  for (const field of Object.keys(variant)) {
    const invalid = { ...variant, [field]: [variant[field]] };
    expect(() => assess([failure], [{ ...entry, scope: [{ ...invalid, witnesses: [witness] }] }]))
      .toThrow(/Invalid generated scope/);
    expect(() => evaluateAllowList([failure], [entry], citations, { variants: [invalid] }))
      .toThrow(/Invalid report selection/);
    expect(assess([{ ...failure, ...invalid }]).unexpected).toEqual([failure.id]);
  }
});

test('direct failure allowances require the named configuration even without an inventory', async () => {
  const { checks } = JSON.parse(readFileSync(
    new URL('../../conformance/reports/black-box-19.3.1-production.json', import.meta.url)));
  const queue = checks.find(r => r.id.startsWith('update-queue/generated/'));
  const retention = checks.find(r => r.ruling === 'R-002');
  for (const row of [queue, retention]) {
    expect((await evaluateGate([row])).unexpected).toEqual([]);
    for (const change of [{ source: 'main' }, { mode: 'development' }, { hostMode: 'persistence' }]) {
      expect((await evaluateGate([{ ...row, ...change }])).unexpected).toEqual([row.id]);
    }
  }
  for (const id of ['update-queue/generated/main/production/mutation', 'update-queue/generated/fake']) {
    expect((await evaluateGate([{ ...queue, id }])).unexpected).toEqual([id]);
  }
});

test('queue replay variants must be exact before identifying and comparing builds', async () => {
  const { build, grading, checks } = JSON.parse(readFileSync(
    new URL('../../conformance/reports/black-box-19.3.1-production.json', import.meta.url)));
  const queue = checks.find(r => r.id.startsWith('update-queue/generated/'));
  const { source, mode, hostMode } = queue;
  const expected = [{ build, grading, checks: [queue] }];
  const variants = [{ source, mode, hostMode }];
  for (const field of Object.keys(variants[0])) {
    const row = structuredClone(queue);
    const witness = row.counterexamples[0];
    const replay = witness.replays.find(r => r.source === 'main');
    replay[field] = [replay[field]];
    if (field === 'source') {
      replay.publications = witness.publications;
      replay.observedCalculations = witness.observedCalculations;
    }
    const options = { reports: [{ build, grading, checks: [row] }], variants, complete: false };
    expect((await evaluateGate([row], options)).unexpected).toEqual([row.id]);
    await expect(evaluateGate([row], options, expected)).rejects.toThrow('Incomplete generated replay');
  }
});

test('direct queue allowances reject contradictions in supplied R-158 observations', async () => {
  const { checks } = JSON.parse(readFileSync(
    new URL('../../conformance/reports/black-box-19.3.1-production.json', import.meta.url)));
  const queue = checks.find(r => r.id.startsWith('update-queue/generated/'));
  const { id, source, mode, hostMode, status } = queue;
  const { sequence, position, ruling } = queue.counterexamples[0];
  const query = { id, source, mode, hostMode, status, counterexamples: [{ sequence, position, ruling }] };
  expect((await evaluateGate([query])).unexpected).toEqual([]);
  expect((await evaluateGate([{ ...query, bound: 3 }])).unexpected).toEqual([id]);
  expect((await evaluateGate([{ ...query, samples: [{}] }])).unexpected).toEqual([id]);
  const measured = { ...query, observedCalculations: queue.counterexamples[0].observedCalculations };
  expect((await evaluateGate([measured])).unexpected).toEqual([]);
  for (const change of [{ observedCalculations: 0 }, { words: 1, runs: 1, observedCalculations: 0 },
    { runs: 1, observedCalculations: measured.observedCalculations + 1 }]) {
    expect((await evaluateGate([{ ...query, ...change }])).unexpected).toEqual([id]);
  }
  const malformed = [
    row => { row.mismatches = 0; },
    row => { row.bound = 3; },
    row => { row.words = 0; },
    row => { row.words--; },
    row => { row.seed++; },
    row => { row.runs--; row.matched--; row.differential.compared--; },
    row => { delete row.bound; row.words++; },
    row => { delete row.bound; row.matched--; row.mismatches++; row.differential.different++; },
    row => { row.samples = []; },
    row => { row.matched--; row.mismatches++; row.differential.different++; },
    row => { row.matched--; delete row.mismatches; },
    row => { row.matched = -1; },
    row => { row.runs--; },
    row => { row.differential.compared++; },
    row => { row.differential.different = 0; },
    row => { row.observedCalculations++; },
    row => { row.observedCalculations = -1; },
    (_, w) => { w.accepted = true; },
    (_, w) => { w.finding = 'Another failure'; },
    (_, w) => { w.publications = ['', '9']; },
    (_, w) => { w.replays = []; },
    (_, w) => { delete w.replays; },
    (_, w) => { w.replays[0].finding = 'Rejected'; },
    (_, w) => { w.replays[0].observedCalculations++; },
  ].map(change => {
    const row = structuredClone(queue);
    change(row, row.counterexamples[0]);
    return row;
  });
  expect((await evaluateGate(malformed)).unexpected).toEqual(malformed.map(r => r.id));
});

test('partial comparisons can only minimize onto reported words at the same position', async () => {
  const { checks } = JSON.parse(readFileSync(
    new URL('../../conformance/reports/black-box-19.3.1-production.json', import.meta.url)));
  const { id, source, mode, hostMode, status, counterexamples } = checks.find(r => r.id.startsWith('update-queue/generated/'));
  const scoped = { id, source, mode, hostMode, status, counterexamples: [counterexamples[0]] };
  expect((await evaluateGate([{ ...scoped, words: 1, runs: 1, mismatches: 1 }])).unexpected).toEqual([]);
  for (const fields of [
    { words: 1, runs: 10, mismatches: 10, matched: 0 },
    { words: 1, mismatches: 2 },
    { words: 1, runs: 2, differential: { compared: 2, different: 2 } },
    { words: 2, mismatches: 3 },
    { words: 2, runs: 2, mismatches: 2, matched: 0, differential: { compared: 2, different: 1 } },
    { words: 2, matched: 0, differential: { compared: 2, different: 1 } },
    { words: 2, runs: 4, matched: 1 },
  ]) expect((await evaluateGate([{ ...scoped, ...fields }])).unexpected).toEqual([id]);
});

test('a direct five-operation comparison cannot substitute only the allowed four-operation differences', async () => {
  const { checks } = JSON.parse(readFileSync(
    new URL('../../conformance/reports/black-box-19.3.1-production.json', import.meta.url)));
  const queue = checks.find(r => r.id.startsWith('update-queue/generated/'));
  const { words, runs } = queueCoverage(5);
  const row = { ...queue, bound: 5, words, runs, matched: runs - queue.mismatches,
    differential: { ...queue.differential, compared: runs } };
  const samples = scheduledExamples.map(([key, , publications, , observedCalculations]) =>
    ({ key, accepted: true, publications, observedCalculations }));
  for (const change of [{}, { observedCalculations: 8_804_705 }, { samples, observedCalculations: 8_804_705 },
    { bound: undefined, samples, observedCalculations: 8_804_705 }]) {
    expect((await evaluateGate([{ ...row, ...change }])).unexpected).toEqual([row.id]);
  }
});

test('direct queue allowances reconcile supplied counts even when runs is omitted', async () => {
  const { checks } = JSON.parse(readFileSync(
    new URL('../../conformance/reports/black-box-19.3.1-production.json', import.meta.url)));
  const row = checks.find(r => r.id.startsWith('update-queue/generated/'));
  const { id, source, mode, hostMode, status, counterexamples, matched, mismatches, words, differential } = row;
  const scoped = { id, source, mode, hostMode, status, counterexamples };
  const scheduledMatched = queueCoverage(5).runs - mismatches;
  for (const fields of [{ matched, mismatches }, { words, matched }, { matched, differential },
    { bound: 4, matched }, { bound: 4, mismatches }, { differential }]) {
    expect((await evaluateGate([{ ...scoped, ...fields }])).unexpected).toEqual([]);
  }
  const bad = [
    { bound: 5, matched: scheduledMatched, mismatches },
    { matched: scheduledMatched, mismatches },
    { bound: 5, matched: 0, mismatches: 99_999_999_999 },
    { matched: Number.MAX_SAFE_INTEGER, mismatches },
    { words, matched: matched - 1 },
    { bound: 4, matched: matched + 1 },
    { matched: matched - 1, differential },
    { matched: matched + 1, mismatches, differential },
    { differential: { ...differential, different: mismatches + 1 } },
    { words: 100, runs: 1001 },
    { words: 500, runs: 499 },
    { words: 500, runs: 500, matched: 118, mismatches: 382 },
    { words: 500, runs: 823 },
    { words: 500, matched: 5001 },
    { words: 500, mismatches: 5001 },
    { words: 500, matched: 5000 },
    { matched: Number.MAX_SAFE_INTEGER },
    { observedCalculations: 1 },
  ].map(fields => ({ ...scoped, ...fields }));
  expect((await evaluateGate(bad)).unexpected).toEqual(bad.map(() => id));
});

test('only a declared, actually absent source capability permits a skip', async () => {
  const { gestureEntry, gestureSkipReason } = await import('../replay/capabilities.mjs');
  const { evaluateAllowList } = await import('./allowed.mjs');
  const skipped = { id: 'root-schedule/gesture-schedules-task/release/development/mutation',
    status: 'SKIP', source: 'release', mode: 'development', hostMode: 'mutation',
    capability: gestureEntry, reason: gestureSkipReason };
  const assess = (check, hasEntry) => evaluateAllowList([check], [], new Set(), { hasEntry });
  const pass = { id: skipped.id, status: 'PASS' };
  expect(assess(pass, () => false).unexpected).toEqual([pass.id]);
  expect(assess(pass, () => true).unexpected).toEqual([]);
  for (const change of [{ source: ['release'] }, { mode: ['development'] }, { hostMode: ['mutation'] },
    { source: 'main' }, { mode: 'production' }, { hostMode: 'persistence' }]) {
    for (const available of [false, true]) {
      expect(assess({ ...pass, ...change }, () => available).unexpected).toEqual([pass.id]);
    }
  }
  expect(assess(skipped, () => false).unexpected).toEqual([]);
  expect(assess(skipped, () => true).unexpected).toEqual([skipped.id]);
  expect(assess(skipped, capability => capability === gestureEntry).unexpected).toEqual([skipped.id]);
  expect(assess({ ...skipped, capability: undefined }, () => false).unexpected).toEqual([skipped.id]);
  const main = { ...skipped, source: 'main', id: skipped.id.replace('/release/', '/main/') };
  expect(assess(main, () => true).unexpected).toEqual([main.id]);
});

test('full grading reports malformed allow-list ids even when no check uses them', async () => {
  const { evaluateAllowList } = await import('./allowed.mjs');
  const variant = { source: 'main', mode: 'development', hostMode: 'mutation' };
  const id = 'scheduler/expiry/main/develoment/mutation';
  const entries = [{ id, reason: 'Known exception', citation: 'R-021' }];
  const grade = (complete) => evaluateAllowList([], entries, new Set(['R-021']), {
    variants: [variant], complete,
  });
  expect(grade(true)).toEqual({ unexpected: [`malformed-allow-list/${id}`], unused: [] });
  expect(grade(false)).toEqual({ unexpected: [], unused: [] });
});

test('0130#b8 allows only the sealed pinned failure and leaves it in the failed tally', async () => {
  const { readFile } = await import('node:fs/promises');
  const { rejectingRepeatableFinding } = await import('./flight-wire-findings.mjs');
  const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');
  const pin = (await read('../../react.sha')).trim();
  const variant = { source: 'main', mode: 'production', hostMode: 'mutation' };
  const failure = rejectingRepeatableFinding(variant, pin);
  const { build, checks } = JSON.parse(await read(`../../conformance/reports/grey-box-${pin.slice(0, 12)}-production.json`));
  expect(build).toMatchObject({ source: 'main', mode: 'production', observation: 'grey-box', sha: pin });
  expect(checks.filter(({ id }) => id === failure.id)).toEqual([failure]);
  const scoped = [failure];
  const grade = (rows, { complete = false, reports = [{ build, checks: rows }] } = {}) =>
    evaluateGate(rows, { reports, variants: [variant], complete });
  expect(await grade(scoped)).toEqual({ unexpected: [], unused: [] });
  expect(scoped.filter(({ status }) => status === 'FAIL')).toHaveLength(1);
  expect(scoped.filter(({ status }) => status === 'PASS')).toHaveLength(0);

  for (const unrelated of [
    { ...failure, id: failure.id.replace('surplus-next', 'other-failure') },
    { ...failure, id: failure.id.replace('/mutation', '/persistence'), hostMode: 'persistence' },
    { ...failure, source: 'release' },
    { ...failure, mode: 'development' },
    { ...failure, hostMode: 'persistence' },
    { ...failure, ruling: undefined },
    { ...failure, finding: 'Adapter failed' },
  ]) {
    expect((await grade([unrelated])).unexpected).toEqual([unrelated.id]);
  }
  expect(await grade([{ ...failure, status: 'PASS' }])).toEqual({ unexpected: [], unused: [failure.id] });
  expect((await grade([], { complete: true })).unused).toContain(failure.id);

  const report = { build, checks: scoped };
  for (const reports of [
    [{ ...report, build: { ...build, sha: pin.slice(0, 12) } }],
    [{ ...report, build: { ...build, sha: '0'.repeat(40) } }],
    [{ ...report, build: { ...build, sha: undefined } }],
    [{ ...report, build: undefined }],
    [{ ...report, build: { ...build, mode: 'development' } }],
    [{ ...report, build: { ...build, observation: 'black-box' } }],
    [report, { build: { ...build, sha: '0'.repeat(40) }, checks: [] }],
    [report, { build: { source: 'release', mode: 'production' }, checks: scoped }],
    [{ build, checks: [{ ...failure }] }],
    null,
  ]) {
    expect(await grade(scoped, { reports })).toEqual({ unexpected: [failure.id], unused: [failure.id] });
  }
  expect((await evaluateGate(scoped)).unexpected).toEqual([failure.id]);
  expect(rejectingRepeatableFinding(variant, 'different-pin')).toBeNull();
  expect(rejectingRepeatableFinding({ ...variant, source: 'release' }, pin)).toBeNull();
  expect(rejectingRepeatableFinding({ ...variant, mode: 'development' }, pin)).toBeNull();
  expect(rejectingRepeatableFinding({ ...variant, hostMode: 'persistence' }, pin)).toBeNull();
});

test('0138#b6 allows only the audited LLP 0138 pinned failure and leaves it in the failed tally', async () => {
  const { readFile } = await import('node:fs/promises');
  const {
    latePipeOwedItemFinding, pinnedFlightFindings, rejectingRepeatableFinding,
  } = await import('./flight-wire-findings.mjs');
  const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');
  const pin = (await read('../../react.sha')).trim();
  const variant = { source: 'main', mode: 'production', hostMode: 'mutation' };
  const failure = latePipeOwedItemFinding(variant, pin);
  const surplus = rejectingRepeatableFinding(variant, pin);
  const { build, checks } = JSON.parse(await read(`../../conformance/reports/grey-box-${pin.slice(0, 12)}-production.json`));
  expect(build).toMatchObject({ source: 'main', mode: 'production', observation: 'grey-box', sha: pin });
  expect(checks.filter(({ id }) => id === failure.id)).toEqual([failure]);
  expect(checks.filter(({ ruling }) => ruling === '0130#b8' || ruling === '0138#b6')).toEqual([surplus, failure]);
  expect(pinnedFlightFindings(variant, pin).filter(({ ruling }) => ruling === '0130#b8' || ruling === '0138#b6'))
    .toEqual([surplus, failure]);
  const grade = (rows, { complete = false, reports = [{ build, checks: rows }] } = {}) =>
    evaluateGate(rows, { reports, variants: [variant], complete });
  expect(await grade([failure])).toEqual({ unexpected: [], unused: [] });
  const both = [surplus, failure];
  expect(await grade(both)).toEqual({ unexpected: [], unused: [] });
  expect(both.filter(({ status }) => status === 'FAIL')).toHaveLength(2);

  for (const unrelated of [
    { ...failure, id: failure.id.replace('owed-item', 'other-failure') },
    { ...failure, id: failure.id.replace('/mutation', '/persistence'), hostMode: 'persistence' },
    { ...failure, source: 'release' },
    { ...failure, mode: 'development' },
    { ...failure, hostMode: 'persistence' },
    { ...failure, ruling: undefined },
    { ...failure, ruling: '0130#b8' },
    { ...failure, finding: surplus.finding },
    { ...failure, finding: 'Adapter failed' },
    { ...surplus, id: failure.id },
  ]) {
    expect((await grade([unrelated])).unexpected).toEqual([unrelated.id]);
  }
  expect((await grade([{ ...surplus, ruling: '0138#b6', finding: failure.finding }])).unexpected).toEqual([surplus.id]);
  expect(await grade([{ ...failure, status: 'PASS' }])).toEqual({ unexpected: [], unused: [failure.id] });
  const unused = (await grade([], { complete: true })).unused;
  expect(unused).toContain(failure.id);
  expect(unused).toContain(surplus.id);

  const report = { build, checks: [failure] };
  for (const reports of [
    [{ ...report, build: { ...build, sha: pin.slice(0, 12) } }],
    [{ ...report, build: { ...build, sha: '0'.repeat(40) } }],
    [{ ...report, build: { ...build, sha: undefined } }],
    [{ ...report, build: undefined }],
    [{ ...report, build: { ...build, mode: 'development' } }],
    [{ ...report, build: { ...build, observation: 'black-box' } }],
    [report, { build: { ...build, sha: '0'.repeat(40) }, checks: [] }],
    [report, { build: { source: 'release', mode: 'production' }, checks: [failure] }],
    [{ build, checks: [{ ...failure }] }],
    null,
  ]) {
    expect(await grade([failure], { reports })).toEqual({ unexpected: [failure.id], unused: [failure.id] });
  }
  expect((await evaluateGate([failure])).unexpected).toEqual([failure.id]);
  expect(latePipeOwedItemFinding(variant, 'different-pin')).toBeNull();
  expect(latePipeOwedItemFinding({ ...variant, source: 'release' }, pin)).toBeNull();
  expect(latePipeOwedItemFinding({ ...variant, mode: 'development' }, pin)).toBeNull();
  expect(latePipeOwedItemFinding({ ...variant, hostMode: 'persistence' }, pin)).toBeNull();
  expect(pinnedFlightFindings({ ...variant, hostMode: 'persistence' }, pin)).toEqual([]);
});

test('R-093 retains two FAIL rows in the exact pinned report', async () => {
  const { readFile } = await import('node:fs/promises');
  const { pinnedFlightFindings } = await import('./flight-wire-findings.mjs');
  const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');
  const pin = (await read('../../react.sha')).trim();
  const variant = { source: 'main', mode: 'production', hostMode: 'mutation' };
  const report = JSON.parse(await read(`../../conformance/reports/grey-box-${pin.slice(0, 12)}-production.json`));
  const { build } = report;
  const flight = report.checks.filter(({ id }) => id.startsWith('flight-wire/'));
  const failures = flight.filter(({ ruling }) => ruling === 'R-093');
  expect(flight).toEqual(pinnedFlightFindings(variant, pin));
  expect(failures.map(({ id, status }) => [id, status])).toEqual([
    ['flight-wire/map-bare-field-alias/main/production/mutation', 'FAIL'],
    ['flight-wire/set-bare-field-alias/main/production/mutation', 'FAIL'],
  ]);
  expect(await evaluateGate(flight, { variants: [variant], reports: [report] }))
    .toEqual({ unexpected: [], unused: [] });

  for (const [index, failure] of failures.entries()) {
    const owner = { build, checks: [failure] };
    for (const reports of [
      undefined,
      [{ ...owner, build: { ...build, sha: pin.slice(0, 12) } }],
      [{ ...owner, build: { ...build, sha: '0'.repeat(40) } }],
      [{ ...owner, build: { ...build, mode: 'development' } }],
      [{ ...owner, build: { ...build, source: 'release' } }],
      [{ ...owner, build: { ...build, observation: 'black-box' } }],
      [{ ...owner, checks: [failure, failure] }],
      [owner, { build: { ...build, source: 'release' }, checks: [failure] }],
      [owner, { build, checks: [] }],
      [{ ...owner, checks: [{ ...failure }] }],
    ]) {
      expect((await evaluateGate([failure], { reports })).unexpected).toEqual([failure.id]);
    }
    for (const changed of [
      { ...failure, finding: failures[1 - index].finding },
      { ...failure, ruling: '0138#b6' },
      { ...failure, hostMode: 'persistence' },
      { ...failure, source: 'release', id: failure.id.replace('/main/', '/release/') },
    ]) {
      const reports = [{ build, checks: [changed] }];
      expect((await evaluateGate([changed], { reports })).unexpected).toEqual([changed.id]);
    }
  }
  expect(pinnedFlightFindings(variant, pin.slice(0, 12))).toEqual([]);
  expect(pinnedFlightFindings({ ...variant, source: 'release' }, pin)).toEqual([]);
});

test('R-096 retains one combined FAIL for the exact pinned Blob/FormData pair', async () => {
  const { readFile } = await import('node:fs/promises');
  const { nativeConstructorAliasId, pinnedFlightFindings } = await import('./flight-wire-findings.mjs');
  const { evaluateAllowList } = await import('./allowed.mjs');
  const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');
  const pin = (await read('../../react.sha')).trim();
  const variant = { source: 'main', mode: 'production', hostMode: 'mutation' };
  const report = JSON.parse(await read(`../../conformance/reports/grey-box-${pin.slice(0, 12)}-production.json`));
  const failures = report.checks.filter(({ ruling }) => ruling === 'R-096');
  expect(failures).toEqual(pinnedFlightFindings(variant, pin).filter(({ id }) => id === nativeConstructorAliasId));
  expect(failures.map(({ id, status }) => [id, status])).toEqual([[nativeConstructorAliasId, 'FAIL']]);
  const [failure] = failures;
  const { build } = report;
  const owner = { build, checks: [failure] };
  const grade = (check, reports = [{ build, checks: [check] }]) =>
    evaluateGate([check], { reports, variants: [variant] });

  expect(await grade(failure, [report])).toEqual({ unexpected: [], unused: [] });
  expect(await grade({ ...failure, status: 'PASS' })).toEqual({ unexpected: [], unused: [failure.id] });

  for (const reports of [
    null,
    [{ ...owner, build: { ...build, sha: pin.slice(0, 12) } }],
    [{ ...owner, build: { ...build, sha: '0'.repeat(40) } }],
    [{ ...owner, build: { ...build, mode: 'development' } }],
    [{ ...owner, build: { ...build, source: 'release' } }],
    [{ ...owner, build: { ...build, observation: 'black-box' } }],
    [{ ...owner, checks: [failure, failure] }],
    [owner, { build: { ...build, source: 'release' }, checks: [failure] }],
    [owner, { build, checks: [] }],
    [{ ...owner, checks: [{ ...failure }] }],
  ]) {
    expect(await grade(failure, reports)).toEqual({ unexpected: [failure.id], unused: [failure.id] });
  }

  for (const changed of [
    { ...failure, source: 'release' },
    { ...failure, mode: 'development' },
    { ...failure, hostMode: 'persistence' },
    { ...failure, ruling: 'R-097' },
    { ...failure, finding: 'File.lastModified differs between receiving windows.' },
  ]) {
    expect((await grade(changed)).unexpected).toEqual([changed.id]);
  }

  const entry = JSON.parse(await read('../../conformance/allowed.json')).find(({ id }) => id === failure.id);
  const assess = (check, allowed) => evaluateAllowList([check], [allowed], new Set(['R-096', 'R-097']), {
    reports: [{ build, checks: [check] }],
  });
  const otherId = 'flight-wire/other-root-alias/main/production/mutation';
  expect(assess({ ...failure, id: otherId }, { ...entry, id: otherId }).unexpected).toEqual([otherId]);
  expect(assess(failure, { ...entry, finding: undefined }).unexpected).toEqual([failure.id]);
  expect(assess({ ...failure, ruling: 'R-097' }, { ...entry, citation: 'R-097' }).unexpected).toEqual([failure.id]);
  expect(() => assess(failure, { ...entry, id: 'R-096', finding: undefined })).toThrow(/requires an exact Flight fixture/);
});

const build = { source: 'main', mode: 'development', sha: 'a'.repeat(40), observation: 'grey-box' };
const variants = [{ source: build.source, mode: build.mode, hostMode: 'mutation' }];
const plan = [{ build, grading: 'strict', checks: ['empty-root', 'update-queue/rebase'].map(name =>
  ({ ...variants[0], id: name + '/main/development/mutation', level: 'MUST', sourceTag: 'DERIVED' })) }];

function trial() {
  const reports = structuredClone(plan);
  for (const check of reports[0].checks) check.status = 'PASS';
  reports[0].checks[1].publications = ['', '13', '1234'];
  reports[0].checks[1].observations = { renders: 2, commits: 3, roots: 3, profilerCommits: 3 };
  return reports;
}

function grade(reports, expected = plan, complete = false) {
  return evaluateGate(reports.flatMap(r => r.checks), { reports, variants, complete }, expected);
}

test('a saved job needs the requested reports and ordered checks even without saved verdicts', async () => {
  expect(await grade(trial())).toEqual({ unexpected: [], unused: [] });
  for (const change of [
    reports => reports.pop(),
    reports => reports.push(...reports),
    ([r]) => r.checks.reverse(),
    ([r]) => r.checks.shift(),
    ([r]) => { r.checks[1] = r.checks[0]; },
    ([r]) => { r.build.sha = 'b'.repeat(40); },
    ([r]) => { r.checks[0].hostMode = 'persistence'; },
    ([r]) => { r.checks[0].status = 'INFO'; },
  ]) {
    const reports = trial();
    change(reports);
    await expect(grade(reports)).rejects.toThrow(/report|check/);
  }
});

test('saved grades distinguish every publication from the drained projection', async () => {
  const variant = { source: 'release', mode: 'production', hostMode: 'mutation' };
  const build = { source: variant.source, mode: variant.mode, observation: 'black-box', adapter: 'example.mjs' };
  const check = { ...variant, id: 'update-queue/rebase/release/production/mutation', level: 'MUST' };
  const every = { build, grading: 'strict', checks: [check] };
  const drained = { ...every, projection: 'drained' };
  const assess = (report, expected, complete = false, fields = {}) => {
    const checks = [{ ...check, status: 'PASS', publications: ['', '1234'], ...fields }];
    return evaluateGate(checks, { reports: [{ ...report, checks }], variants: [variant], complete }, [expected]);
  };
  await expect(assess(drained, every)).rejects.toThrow('report identity');
  await expect(assess(every, drained)).rejects.toThrow('report identity');
  expect(await assess(drained, drained)).toEqual({ unexpected: [], unused: [] });
  await expect(assess(every, every)).rejects.toThrow('Invalid queue publications');
  expect(await assess(every, every, false, { publications: ['', '13', '1234'] })).toEqual({ unexpected: [], unused: [] });
  for (const fields of [{ publications: undefined }, { publications: ['', '13'] },
    { publications: ['1234'] }, { drainedMatched: false }, { finding: 'Unexpected drained publication' }]) {
    await expect(assess(drained, drained, false, fields)).rejects.toThrow('Invalid queue');
  }
  await expect(assess(drained, drained, true)).rejects.toThrow('report identity');
});

test('standard, strict and partial report selections stay distinct', async () => {
  await expect(grade(trial(), plan, true)).rejects.toThrow('Incomplete strict');
  const reports = trial();
  reports[0].grading = 'standard';
  await expect(grade(reports)).rejects.toThrow('report identity');
  expect(await grade(reports, structuredClone(reports))).toEqual({ unexpected: [], unused: [] });
  await expect(grade(reports, reports, true)).rejects.toThrow('report grading');
});

test('the report inventory does not waive a new failure or a stale allowance', async () => {
  const reports = trial();
  const [first, second] = reports[0].checks;
  first.status = 'FAIL';
  second.id = 'update-queue/retain-render-adjustments/main/development/mutation';
  delete second.observations;
  second.publications = ['', '1', '13', '123'];
  const expected = structuredClone(reports);
  expect(await grade(reports, expected)).toEqual({ unexpected: [first.id], unused: [second.id] });
  second.publications = ['', '1', '13', '12'];
  await expect(grade(reports, expected)).rejects.toThrow('Invalid queue retention');
});

test('a selected generated leaf must account for its words in a partial inventory', async () => {
  const file = new URL('../../conformance/reports/black-box-19.3.1-production.json', import.meta.url);
  const { build, grading, checks } = JSON.parse(readFileSync(file));
  const row = checks.find(r => r.id === 'scheduler/generated/release/production/persistence');
  const { source, mode, hostMode } = row;
  const expected = [{ build, grading, checks: [row] }];
  const assess = check => evaluateGate([check], {
    reports: [{ build, grading, checks: [check] }], variants: [{ source, mode, hostMode }], complete: false,
  }, expected);
  expect(await assess(row)).toEqual({ unexpected: [], unused: [] });
  for (const change of [{ ran: 0 }, { invalidChecked: 0 }, { mismatches: 1, counterexamples: [{}] }]) {
    await expect(assess({ ...row, ...change })).rejects.toThrow('Invalid generated coverage');
  }
});

test.each([
  ['commit-phase', 'stutter'], ['render-phase', 'unwindSuffix'], ['lanes', 'stutter'],
])('a partial %s grade cannot reclassify checked words as exclusions', async (area, category) => {
  const pin = readFileSync(new URL('../../react.sha', import.meta.url), 'utf8').trim();
  const file = new URL(`../../conformance/reports/grey-box-${pin.slice(0, 12)}-production.json`, import.meta.url);
  const { build, grading, checks } = JSON.parse(readFileSync(file));
  const row = checks.find(r => r.id.startsWith(area + '/generated/'));
  const { source, mode, hostMode } = row;
  const assess = check => evaluateGate([check], {
    reports: [{ build, grading, checks: [check] }], variants: [{ source, mode, hostMode }], complete: false,
  }, [{ build, grading, checks: [row] }]);
  expect(await assess(row)).toEqual({ unexpected: [], unused: [] });
  for (const field of [category, 'outside']) {
    await expect(assess({ ...row, ran: row.ran - 1, [field]: row[field] + 1 })).rejects.toThrow('Invalid generated coverage');
  }
});

test('selected passes cannot carry failure diagnostics or unearned rulings', async () => {
  const pin = readFileSync(new URL('../../react.sha', import.meta.url), 'utf8').trim().slice(0, 12);
  const { build, grading, checks } = JSON.parse(readFileSync(
    new URL(`../../conformance/reports/grey-box-${pin}-production.json`, import.meta.url)));
  for (const prefix of ['scheduler/higher-priority-first/', 'update-queue/generated/', 'external-store/silent-between-readers-r001/']) {
    const row = checks.find(r => r.id.startsWith(prefix));
    const { id, source, mode, hostMode } = row;
    const assess = changes => {
      const selected = [{ ...row, ...changes }];
      return evaluateGate(selected, {
        reports: [{ build, grading, checks: selected }], variants: [{ source, mode, hostMode }], complete: false,
      }, [{ build, grading, checks: [row] }]);
    };
    expect(await assess({})).toEqual({ unexpected: [], unused: [] });
    for (const change of [{ ruling: 'R-158' }, { finding: 'adapter failed' }, { counterexample: {} },
      { failedRule: '0040#b4' }, { reason: 'unavailable' }, { capability: 'missing' }, { wallMs: -1 }]) {
      await expect(assess(change)).rejects.toThrow('Invalid pass diagnostics');
    }
    if (!id.includes('/generated/')) {
      await expect(assess({ mismatches: 1, counterexamples: [{}] })).rejects.toThrow('Invalid pass diagnostics');
    }
  }
});

test('partial queue passes require each pinned count and no private release observations', async () => {
  const pin = readFileSync(new URL('../../react.sha', import.meta.url), 'utf8').trim().slice(0, 12);
  for (const key of ['black-box-19.3.1', 'grey-box-f732f2ad70f3', 'grey-box-' + pin]) {
    const { build, grading, checks } = JSON.parse(readFileSync(
      new URL(`../../conformance/reports/${key}-production.json`, import.meta.url)));
    const row = checks.find(r => r.id.startsWith('update-queue/rebase/'));
    const { source, mode, hostMode } = row;
    const expected = [{ build, grading, checks: [row] }];
    const assess = observations => {
      const selected = [{ ...row, observations }];
      return evaluateGate(selected, {
        reports: [{ build, grading, checks: selected }], variants: [{ source, mode, hostMode }], complete: false,
      }, expected);
    };
    expect(await assess(row.observations)).toEqual({ unexpected: [], unused: [] });
    if (source === 'main') {
      await expect(assess(undefined)).rejects.toThrow('Invalid queue pass');
      for (const [field, value] of Object.entries(row.observations)) {
        await expect(assess({ ...row.observations, [field]: value + 1 })).rejects.toThrow('Invalid queue pass');
      }
    } else {
      await expect(assess({ renders: 2, commits: 3, roots: 3, profilerCommits: 0 })).rejects.toThrow('Invalid queue pass');
    }
  }
});

test('the historical main pair uses only its own measured queue calculation count', async () => {
  const pin = readFileSync(new URL('../../react.sha', import.meta.url), 'utf8').trim();
  const reports = ['development', 'production'].map(mode => JSON.parse(readFileSync(
    new URL(`../../conformance/reports/grey-box-f732f2ad70f3-${mode}.json`, import.meta.url))));
  const variants = reports.flatMap(({ build: { source, mode } }) =>
    ['mutation', 'persistence'].map(hostMode => ({ source, mode, hostMode })));
  const assess = reports => evaluateGate(reports.flatMap(r => r.checks),
    { reports, variants, complete: false }, structuredClone(reports));
  expect(await assess(reports)).toEqual({ unexpected: [], unused: [] });
  const relabelled = structuredClone(reports);
  relabelled[0].build.sha = pin;
  await expect(assess(relabelled)).rejects.toThrow('Changed retained observations: core-api/use-id');
  // Isolate the queue check from the independent useId reference.
  for (const report of reports) report.checks = report.checks.filter(r => r.id.startsWith('update-queue/'));
  expect(await assess(reports)).toEqual({ unexpected: [], unused: [] });
  for (const change of [
    report => { report.build.sha = pin; },
    report => { report.build.sha = report.build.sha.slice(0, 12); },
    report => { report.build.patches = []; },
    report => { report.checks.find(r => r.id.startsWith('update-queue/generated/')).observedCalculations = 1_259_416; },
  ]) {
    const altered = structuredClone(reports);
    change(altered[0]);
    await expect(assess(altered)).rejects.toThrow('Invalid generated result');
  }
});

test('saved queue grades need consistent counts and observations behind every replay identity', async () => {
  const file = new URL('../../conformance/reports/black-box-19.3.1-production.json', import.meta.url);
  const { build, grading, checks } = JSON.parse(readFileSync(file));
  const row = checks.find(check => check.id.startsWith('update-queue/generated/'));
  const { source, mode, hostMode } = row;
  const expected = [{ build, grading, checks: [row] }];
  const assess = check => {
    const reports = [{ build, grading, checks: [check] }];
    return evaluateGate([check], { reports, variants: [{ source, mode, hostMode }], complete: false }, expected);
  };
  expect(await assess(row)).toEqual({ unexpected: [], unused: [] });
  for (const change of [
    r => { r.matched = -1; r.mismatches = r.runs + 1; },
    r => { delete r.differential; },
    r => { r.differential.compared--; },
    r => { r.differential.different = 0; },
    r => { r.differential.different = r.mismatches + 1; },
    r => { r.observedCalculations = -1; },
    r => { r.observedCalculations = 0; },
    r => { r.observedCalculations++; },
    r => { r.matched--; r.mismatches++; r.differential.different++; },
    (_, w) => { w.accepted = true; },
    (_, w) => { delete w.pinned; },
    (_, w) => { delete w.publications; },
    (_, w) => { w.replays = w.replays.map(({ source, mode, hostMode }) => ({ source, mode, hostMode })); },
    (_, w) => { w.replays[0].publications = [false]; },
    (_, w) => { delete w.replays[0].accepted; },
    (_, w) => { w.replays[0].accepted = false; },
    (_, w) => { w.replays[0].finding = 'No matching queue behavior'; },
    (_, w) => { w.replays[0].publications = ['wrong']; },
    (_, w) => { w.pinned = ['forged']; },
    (_, w) => { w.publications = w.pinned; },
    (_, w) => { w.finding = 'unrelated failure'; },
    (_, w) => { w.observedCalculations++; },
    (_, w) => { w.replays[0].observedCalculations = 999; },
    (_, w) => {
      w.pinned = ['', '2', '24'];
      w.publications = [...w.pinned, '24'];
      for (const replay of w.replays) replay.publications = replay.source === 'main' ? w.pinned : w.publications;
    },
  ]) {
    const copy = structuredClone(row);
    change(copy, copy.counterexamples[0]);
    await expect(assess(copy)).rejects.toThrow(/generated/);
  }
});

test('a late staging error leaves all committed report bytes intact', async () => {
  const base = new URL('../../conformance/reports/', import.meta.url);
  const pin = readFileSync(new URL('../../react.sha', import.meta.url), 'utf8').slice(0, 12);
  const names = ['black-box-19.3.1', 'grey-box-' + pin].flatMap(prefix =>
    ['development', 'production'].map(mode => prefix + '-' + mode + '.json'));
  const original = names.map(name => readFileSync(new URL(name, base), 'utf8'));
  const reports = original.map(text => JSON.parse(text));
  await withScratch('reports-', async dir => {
    const dest = pathToFileURL(dir + '/');
    const read = () => names.map(name => readFileSync(new URL(name, dest), 'utf8'));
    const write = () => writeCommittedReports(reports, dest);
    await write();
    expect(read()).toEqual(original);
    reports[0].checks[0].version = 'changed';
    reports[3].checks[0].value = 1n;
    await expect(write()).rejects.toThrow(/BigInt/);
    expect(read()).toEqual(original);
    delete reports[3].checks[0].value;
    await write();
    expect(JSON.parse(read()[0])).toEqual(reports[0]);
  });
});

test('a release gesture without its entry cannot become a saved pass or conceal an observation', async () => {
  const file = new URL('../../conformance/reports/black-box-19.3.1-development.json', import.meta.url);
  const { build, grading, checks } = JSON.parse(readFileSync(file));
  const skipped = checks.find(row => row.status === 'SKIP');
  const { source, mode, hostMode, capability, reason, ...identity } = skipped;
  const pin = readFileSync(new URL('../../react.sha', import.meta.url), 'utf8').trim();
  const main = new URL(`../../conformance/reports/grey-box-${pin.slice(0, 12)}-${mode}.json`, import.meta.url);
  const { walks } = JSON.parse(readFileSync(main)).checks.find(r => r.id === skipped.id.replace('/release/', '/main/'));
  const pass = { ...identity, source, mode, hostMode, status: 'PASS', walks };
  const assess = async (row, available) => {
    const options = { reports: [{ build, grading, checks: [row] }], variants: [{ source, mode, hostMode }],
      complete: false, hasEntry: () => available };
    const result = await evaluateGate([row], options, [{ build, grading, checks: [skipped] }]);
    return result.unexpected;
  };
  expect(await assess(skipped, false)).toEqual([]);
  for (const invalid of [undefined, null, 0, 'true', Promise.resolve(false)]) {
    expect(await assess(skipped, invalid)).toEqual([skipped.id]);
    expect(await assess(pass, invalid)).toEqual([pass.id]);
  }
  expect(await assess(pass, true)).toEqual([]);
  await expect(assess({ ...pass, walks: undefined }, true)).rejects.toThrow('Invalid strict evidence');
  await expect(assess({ ...pass, capability, reason }, true)).rejects.toThrow('Invalid pass diagnostics');
  for (const row of [pass, { ...skipped, walks: [] },
    { ...skipped, finding: 'adapter failed' }, { ...skipped, ruling: 'R-002' }]) {
    expect(await assess(row, false)).toEqual([skipped.id]);
  }
});

test('complete grading accounts for every root schedule fixture even without drift comparison', async () => {
  const file = new URL('../../conformance/reports/black-box-19.3.1-development.json', import.meta.url);
  const { build, grading, checks } = JSON.parse(readFileSync(file));
  const rows = checks.filter(r => r.hostMode === 'mutation');
  const index = rows.findIndex(r => r.status === 'SKIP');
  const selected = rows[index];
  const { source, mode, hostMode } = selected;
  const assess = async (checks, complete = true) => {
    const reports = [{ build, grading, checks }];
    return (await evaluateGate(checks, { reports, variants: [{ source, mode, hostMode }], complete })).unexpected;
  };
  expect(await assess(rows)).toEqual([]);
  const without = rows.filter(r => r !== selected);
  expect(await assess(without)).toEqual(['missing/' + selected.id]);
  expect(await assess(without, false)).toEqual([]);
  const ordinary = rows.find(row => row.id.startsWith('root-schedule/') && row.status === 'PASS');
  expect(await assess([...without, ordinary])).toEqual(['invalid/' + ordinary.id, 'missing/' + selected.id]);
  expect(await assess([...without, { ...selected, status: 'PASS', source: 'main' }])).toEqual(['invalid/' + selected.id]);
  expect(await assess(rows.filter(row => row !== ordinary))).toEqual(['missing/' + ordinary.id]);
});

test('complete reports validate their own inventory and generated counts without a saved plan', async () => {
  const file = new URL('../../conformance/reports/black-box-19.3.1-development.json', import.meta.url);
  const { build, grading, checks } = JSON.parse(readFileSync(file));
  const rows = checks.filter(row => row.hostMode === 'mutation');
  const { source, mode, hostMode } = rows[0];
  const assess = async checks => (await evaluateGate(checks, {
    reports: [{ build, grading, checks }], variants: [{ source, mode, hostMode }], complete: true,
  })).unexpected;
  const empty = rows.find(row => row.id.startsWith('empty-root/'));
  const index = rows.findIndex(row => row.id.startsWith('update-queue/') && row.status === 'PASS');
  const generated = rows.findIndex(row => row.id.startsWith('update-queue/generated/'));
  const schedule = rows.findIndex(row => row.id.startsWith('root-schedule/generated/'));
  const rs = rows[schedule];
  const render = rows.findIndex(row => row.id.startsWith('render-phase/generated/'));
  expect(await assess(rows)).toEqual([]);
  for (const changed of [
    rows.with(render, { ...rows[render], ran: 1, outside: rows[render].outside + rows[render].ran - 1 }),
    rows.with(render, { ...rows[render], ran: rows[render].ran - 1, stutter: 1 }),
    rows.with(generated, { ...rows[generated], counterexamples: rows[generated].counterexamples.toReversed() }),
    rows.with(render, { ...rows[render], outsideBound: { constant: 'Limit', value: 42 } }),
    rows.with(schedule, { ...rs, mismatches: 1 }),
    rows.with(schedule, { ...rs, ran: 0, invalid: 0, invalidChecked: 0, words: 0 }),
    rows.with(schedule, { ...rs, invalidChecked: 0 }),
    rows.with(schedule, { ...rs, ran: rs.ran - 1, invalid: rs.invalid + 1, invalidChecked: rs.invalid + 1 }),
    rows.filter(row => row !== empty),
    rows.filter(row => row !== rows[index]),
    rows.with(index, empty),
    rows.with(index, { ...rows[index], status: 'succeeded' }),
    rows.with(generated, { ...rows[generated], runs: 1 }),
    rows.with(generated, { ...rows[generated], bound: 0, words: 0 }),
    rows.with(generated, { ...rows[generated], runs: rows[generated].runs - 1, matched: rows[generated].matched - 1,
      differential: { ...rows[generated].differential, compared: rows[generated].runs - 1 } }),
  ]) {
    expect(await assess(changed)).toContainEqual(expect.stringMatching(/^invalid-report\//));
  }
});


test('complete grading derives each variant from registered inputs and build pins', async () => {
  const file = new URL('../../conformance/reports/grey-box-' +
    readFileSync(new URL('../../react.sha', import.meta.url), 'utf8').slice(0, 12) + '-production.json', import.meta.url);
  const { build, grading, checks } = JSON.parse(readFileSync(file));
  const variants = ['mutation', 'persistence'].map(hostMode => ({ source: build.source, mode: build.mode, hostMode }));
  const assess = async (checks, selected = build) => (await evaluateGate(checks, {
    reports: [{ build: selected, grading, checks }], variants, complete: true,
  })).unexpected;
  expect(await assess(checks)).toEqual([]);
  for (const area of ['scheduler', 'strict-mode', 'reconciler', 'noop', 'core-api', 'dom-host', 'flight-wire']) {
    const missing = checks.filter(row => !row.id.startsWith(area + '/'));
    expect(await assess(missing)).toContainEqual(expect.stringMatching(/^invalid-report\/Incomplete strict/));
  }
  const extra = { ...checks[0], id: checks[0].id.replace('empty-root/', 'update-queue/unknown/') };
  expect(await assess([...checks, extra])).toContainEqual(expect.stringMatching(/^invalid-report\/Unknown strict/));
  expect(await assess(checks, { ...build, sha: 'a'.repeat(40) }))
    .toContainEqual(expect.stringMatching(/^invalid-report\/Unexpected strict/));
});


test('ordinary and generated failures cannot inject a second ruling into the summary', async () => {
  const file = new URL('../../conformance/reports/black-box-19.3.1-development.json', import.meta.url);
  const { checks } = JSON.parse(readFileSync(file));
  const generated = checks.find(r => r.id.startsWith('update-queue/generated/'));
  const ordinary = checks.find(r => r.ruling === 'R-002');
  const forged = [
    { ...generated, ruling: 'R-666' },
    { ...ordinary, counterexamples: [{ ruling: 'R-666' }] },
  ];
  expect((await evaluateGate(forged)).unexpected).toEqual(forged.map(r => r.id));
});

test('partial and live failures reject misplaced rulings and extra counterexamples', async () => {
  const pin = readFileSync(new URL('../../react.sha', import.meta.url), 'utf8').trim().slice(0, 12);
  for (const file of ['grey-box-' + pin, 'black-box-19.3.1']) {
    const { build, grading, checks } = JSON.parse(readFileSync(
      new URL(`../../conformance/reports/${file}-production.json`, import.meta.url)));
    const row = checks.find(r => r.ruling === 'R-096' || r.id.startsWith('update-queue/generated/release/'));
    const { id, source, mode, hostMode } = row;
    const expected = [{ build, grading, checks: [row] }];
    const assess = (entry, planned) => {
      const options = { complete: false, variants: [{ source, mode, hostMode }], reports: [{ build, grading, checks: [entry] }] };
      return planned ? evaluateGate([entry], options, expected) : evaluateGate([entry], options);
    };
    const forged = [{ ...row, counterexample: { ruling: 'R-002' } }, { ...row, wallMs: -9 }];
    if (row.counterexamples) {
      for (const change of [
        witness => { witness.replays[0].ruling = 'R-002'; },
        witness => { witness.replays[0].counterexample = {}; },
        witness => { witness.counterexamples = []; },
      ]) {
        const copy = structuredClone(row);
        change(copy.counterexamples[0]);
        forged.push(copy);
      }
    }
    for (const planned of [false, true]) {
      expect(await assess(row, planned)).toEqual({ unexpected: [], unused: [] });
      for (const bad of forged) expect((await assess(bad, planned)).unexpected).toContain(id);
    }
  }
});

test('live allowances require actual witnesses and own rulings visible to the summary', async () => {
  const { checks } = JSON.parse(readFileSync(
    new URL('../../conformance/reports/black-box-19.3.1-development.json', import.meta.url)));
  const ordinary = checks.find(r => r.ruling === 'R-002');
  const generated = checks.find(r => r.id.startsWith('update-queue/generated/'));
  const inherit = (obj, key) => {
    Object.setPrototypeOf(obj, { [key]: obj[key] });
    delete obj[key];
    return obj;
  };
  const inherited = structuredClone(generated);
  inherit(inherited.counterexamples[0], 'ruling');
  const forged = [inherit(ordinary, 'ruling'), inherited, { ...generated, counterexamples: Array(1) },
    inherit(generated, 'counterexamples')];
  expect((await evaluateGate(forged)).unexpected).toEqual(forged.map(r => r.id));
});

test('complete grades bind each fixed observation to its program even with an inventory-only plan', async () => {
  const pin = readFileSync(new URL('../../react.sha', import.meta.url), 'utf8').slice(0, 12);
  const file = new URL('../../conformance/reports/grey-box-' + pin + '-development.json', import.meta.url);
  const {build, grading, checks} = JSON.parse(readFileSync(file));
  const rows = checks.filter(row => row.hostMode === 'mutation');
  const {source, mode, hostMode} = rows[0];
  const plan = [{build, grading, checks: rows.map(row => {
    const {id, source, mode, hostMode, sourceTag, level, version, seed, bound, words, runs} = row;
    return {id, source, mode, hostMode, sourceTag, level, version, seed, bound, words, runs};
  })}];
  const options = checks => ({
    reports: [{build, grading, checks}], variants: [{source, mode, hostMode}], complete: true,
  });
  expect((await evaluateGate(rows, options(rows), plan)).unexpected).toEqual([]);
  for (const [prefix, alter] of [
    ['effects-refs/object-lifetime/', r => { r.observed.reverse(); }],
    ['render-commit/live-update/', r => { delete r.phases; }],
    ['dom-host/', r => { r.reactDOMSource = 'stale'; }],
    ['dom-host/ordered-edits/', r => { r.observed.snapshots.splice(1); }],
    ['fizz/', r => { r.observed.word.pop(); }],
    ['root-schedule/gesture-default-walk/', r => { r.walks.at(-1).at(-1).r1.lanes = 0; }],
  ]) {
    const updated = structuredClone(rows);
    alter(updated.find(row => row.id.startsWith(prefix)));
    await expect(evaluateGate(updated, options(updated), plan)).rejects.toThrow(/retained observations|strict evidence/);
    expect((await evaluateGate(updated, options(updated))).unexpected).toContainEqual(expect.stringMatching(/^invalid-report\//));
  }
});

test('the five-operation pin requires its measured calculations and full position coverage', async () => {
  const pin = readFileSync(new URL('../../react.sha', import.meta.url), 'utf8').trim().slice(0, 12);
  const { build, grading, checks } = JSON.parse(readFileSync(
    new URL(`../../conformance/reports/grey-box-${pin}-production.json`, import.meta.url)));
  const row = checks.find(check => check.id.startsWith('update-queue/generated/'));
  const { source, mode, hostMode } = row;
  Object.assign(row, queueCoverage(5), { bound: 5, observedCalculations: 23_437_575 });
  row.matched = row.runs;
  row.samples = scheduledExamples.map(([key, publications, , observedCalculations]) =>
    ({ key, publications, observedCalculations, accepted: true }));
  const assess = changes => {
    const selected = [{ ...row, ...changes }];
    const reports = [{ build, grading, checks: selected }];
    return evaluateGate(selected, { reports, variants: [{ source, mode, hostMode }], scheduled: true, complete: false }, reports);
  };
  expect(await assess({})).toEqual({ unexpected: [], unused: [] });
  for (const change of [{ observedCalculations: 23_437_574 }, { observedCalculations: 23_437_576 },
    { words: row.words - 1 }, { runs: row.runs - 1, matched: row.runs - 1 }]) {
    await expect(assess(change)).rejects.toThrow('Invalid generated result');
  }
});

test('scheduled reports cannot relabel four-operation runs or omit the longer differences', async () => {
  const { build, grading, checks } = JSON.parse(readFileSync(
    new URL('../../conformance/reports/black-box-19.3.1-production.json', import.meta.url)));
  const row = checks.find(check => check.id.startsWith('update-queue/generated/'));
  const { source, mode, hostMode } = row;
  Object.assign(row, queueCoverage(5), { bound: 5 });
  row.matched = row.runs - row.mismatches;
  row.differential.compared = row.runs;
  row.observedCalculations = 8_804_705;
  const assess = () => {
    const reports = [{ build, grading, checks: [row] }];
    return evaluateGate([row], { reports, variants: [{ source, mode, hostMode }], scheduled: true, complete: false }, reports);
  };
  await expect(assess()).rejects.toThrow('Invalid generated result');
  row.samples = scheduledExamples.map(([key, , publications, , observedCalculations]) =>
    ({ key, publications, observedCalculations, accepted: true }));
  await expect(assess()).rejects.toThrow('Invalid generated result');
});

test('selected fixed drivers must supply evidence even with a verdict-free plan', async () => {
  const file = new URL('../../conformance/reports/black-box-19.3.1-production.json', import.meta.url);
  const { build, checks } = JSON.parse(readFileSync(file));
  for (const area of ['scheduler', 'root-schedule', 'class-components', 'strict-mode', 'hydration']) {
    const row = checks.find(r => r.id.startsWith(area + '/') && r.status === 'PASS' && (area === 'scheduler' || r.observed) && !r.id.includes('/generated/'));
    const { id, source, mode, hostMode, level, sourceTag } = row;
    for (const grading of ['standard', 'strict']) {
      const expected = [{ build, grading, checks: [{ id, source, mode, hostMode, level, sourceTag }] }];
      const assess = selected => evaluateGate(selected, {
        variants: [{ source, mode, hostMode }], complete: false, reports: [{ build, grading, checks: selected }],
      }, expected);
      expect(await assess([row])).toEqual({ unexpected: [], unused: [] });
      const change = area === 'scheduler' ? { log: ['nonexistent'] } : { observed: undefined };
      await expect(assess([{ ...row, ...change }])).rejects.toThrow('Invalid strict evidence');
    }
  }
});

test('a one-row inventory cannot trim an otherwise well-formed driver observation', async () => {
  const file = new URL('../../conformance/reports/black-box-19.3.1-production.json', import.meta.url);
  const { build, grading, checks } = JSON.parse(readFileSync(file));
  for (const prefix of ['hydration/selective', 'dom-host/ordered-edits', 'fizz/inline', 'core-api/element-record']) {
    const row = checks.find(r => r.id.startsWith(prefix + '/'));
    const { id, source, mode, hostMode, level, sourceTag } = row;
    const expected = [{ build, grading, checks: [{ id, source, mode, hostMode, level, sourceTag }] }];
    const assess = selected => evaluateGate([selected], {
      variants: [{ source, mode, hostMode }], complete: false, reports: [{ build, grading, checks: [selected] }],
    }, expected);
    expect(await assess(row)).toEqual({ unexpected: [], unused: [] });
    const clipped = structuredClone(row);
    const { observed } = clipped;
    (observed.snapshots ?? observed.word ?? observed).pop();
    await expect(assess(clipped)).rejects.toThrow('Changed retained observations');
  }
});
