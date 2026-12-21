import { expect, test } from 'vitest';
import { fixtures } from '../../tree/l0/update-queue/drive.mjs';
import { makeTraceChecker } from '../../tree/l0/update-queue/checks.mjs';
import { selectLeaves } from '../reporting/changed.mjs';
import { alphabet, bound, explore, positionsFor, replay, replayWindows, sequences, stepsFor } from './explore.mjs';

test('enumerates each word through the configured bound exactly once', () => {
  const words = [...sequences()];
  expect(words[0]).toEqual([]);
  expect(new Set(words.map((word) => word.join('/'))).size).toBe(words.length);
  expect([...Array(bound + 1)].map((_, length) => words.filter((word) => word.length === length).length))
    .toEqual([...Array(bound + 1)].map((_, length) => alphabet.length ** length));
  expect(words).toEqual([...sequences()]);
  const runs = words.reduce((sum, word) => sum + [...positionsFor(word)].length, 0);
  expect([words.length, runs]).toEqual([54241, 475981]);
});

function stepSignature(steps) {
  const labels = new Map();
  const groups = new Map();
  const canonicalLabel = (label) => {
    if (!labels.has(Number(label))) labels.set(Number(label), labels.size + 1);
    return labels.get(Number(label));
  };
  return JSON.stringify(steps.map(({ op, id, priority, kind, group, unless }) => {
    const lane = priority ?? 'sync';
    const label = id === undefined ? null : canonicalLabel(id);
    const guard = unless === undefined ? null : canonicalLabel(unless);
    let transitionGroup;
    if (op === 'update' && lane === 'transition') {
      const name = group ?? 'transition-a';
      if (!groups.has(name)) groups.set(name, groups.size);
      transitionGroup = groups.get(name);
    }
    return [op, label, lane, kind ?? 'append', guard, transitionGroup];
  }));
}

test('all committed fixtures within the bound are generated up to label renaming', () => {
  const generated = new Set([...sequences()].map((word) => stepSignature(stepsFor(word))));
  const missing = fixtures.filter(({ steps }) => !generated.has(stepSignature(steps.slice(0, -1))));
  expect(missing.map(({ id }) => id)).toEqual(['five-append-requests']);
});

const build = { source: 'release', mode: 'production', hostMode: 'mutation' };
const publications = ({ events }) => events.filter(({ event }) => event === 'host:queue-publication')
  .map(({ value }) => value);

test('the counter position is reproducible alone and in a differently ordered replay', async () => {
  const word = ['flush', 'adjust', 'yield', 'transition-a'];
  const inputs = [...positionsFor(word)];
  const runs = await Array.fromAsync(replay(build, inputs));
  const reversed = await Array.fromAsync(replay(build, [...inputs].reverse()));
  expect(reversed.map(publications).reverse()).toEqual(runs.map(publications));
  for (const run of runs) {
    expect(publications(run)).toEqual(run.position === 9 ? ['', '24', '24'] : ['', '2', '24']);
  }
  const alone = await Array.fromAsync(replay(build, [{ sequence: word, position: 9 }]));
  expect(publications(alone[0])).toEqual(['', '24', '24']);
});

test('urgent-only words do not depend on the transition counter', async () => {
  for (const sequence of [['urgent-adjust', 'commit', 'value', 'restart'], ['flush', 'eager', 'urgent', 'yield']]) {
    expect([...positionsFor(sequence)]).toEqual([{ sequence, position: null }]);
    const runs = await Array.fromAsync(replay(build, Array.from({ length: 10 }, (_, position) => ({ sequence, position }))));
    for (const run of runs) expect(publications(run)).toEqual(publications(runs[0]));
  }
});

test('parallel batches publish the same values as a serial replay', async () => {
  const inputs = [];
  for (const word of sequences(2)) for (const item of positionsFor(word)) inputs.push(item);
  const serial = await Array.fromAsync(replay(build, inputs, 1));
  const parallel = await Array.fromAsync(replay(build, inputs, 4));
  expect(parallel.map(publications)).toEqual(serial.map(publications));
});

test('sharded generation matches one checker', async () => {
  const sharded = await explore(build, undefined, 2);
  const serial = await explore(build, makeTraceChecker({ seed: 0 }), 2);
  expect(sharded.evidence.runs).toBeGreaterThan(1536);
  expect(sharded.publications).toEqual(serial.publications);
  expect(sharded.evidence.observedCalculations).toBe(serial.evidence.observedCalculations);
  expect(sharded.evidence.mismatches).toBe(serial.evidence.mismatches);
}, 20_000);

test('per-change selects a changed leaf and its parent', () => {
  expect(selectLeaves([])).toEqual([]);
  expect(selectLeaves(['tree/l0/lanes/lanes.ts'])).toEqual(['lanes', 'update-queue', 'concurrent-updates', 'reconciler', 'class-components', 'core-api']);
  expect(selectLeaves(['tree/l1/concurrent-updates/ConcurrentUpdates.tla']))
    .toEqual(['concurrent-updates', 'update-queue', 'lanes', 'render-phase', 'reconciler', 'class-components', 'core-api']);
  expect(selectLeaves(['tree/l0/child-reconcile/ChildReconcileContract.tla']))
    .toEqual(['child-reconcile', 'reconciler', 'class-components', 'core-api']);
  expect(selectLeaves(['tree/l3/fragment-refs/FragmentListeners.tla']))
    .toContain('core-api');
  expect(selectLeaves(['public/contracts/StrictModeContract.tla'])).toContain('strict-mode');
  expect(selectLeaves(['public/contracts/UpdateQueueContract.tla'])).toContain('update-queue');
  expect(selectLeaves(['public/contracts/ReconcilerContract.tla'])).toContain('reconciler');
  expect(selectLeaves(['public/environments/UpdateQueueEnvironment.tla']))
    .toEqual(selectLeaves(['tree/l0/update-queue/UpdateQueue.tla']));
  expect(selectLeaves(['public/environments/RootEnvironment.tla']))
    .toEqual(selectLeaves(['tree/l2/reconciler/Reconciler.tla']));
  expect(selectLeaves(['scripts/build/java-bin/java'])).toEqual(selectLeaves(['scripts/build/run.sh']));
  expect(selectLeaves(['kit/replay/core-api.mjs']))
    .toEqual(selectLeaves(['llp/0317-memoization.explainer.md']));
  for (const file of ['leaves.mjs', 'word-guards.mjs', 'capabilities.mjs']) {
    expect(selectLeaves(['kit/replay/' + file])).toEqual(selectLeaves(['kit/host-replay.mjs']));
  }
  for (const file of ['adapter/load-react.mjs', 'trace/events.d.ts', 'probes/transform.mjs',
    'flight/flight-server.mjs']) {
    expect(selectLeaves(['harness/' + file])).toEqual(selectLeaves(['harness/adapter.mjs']));
  }
  for (const file of ['kit/replay/run.mjs', 'kit/replay/pair-worker.mjs', 'kit/reporting/pairs.mjs',
    'kit/adapter-protocol.mjs', 'scripts/build/targets/react.sh', 'scripts/build/targets/helpers.sh']) {
    expect(selectLeaves([file]), file).toEqual(selectLeaves(['harness/adapter.mjs']));
    expect(selectLeaves([file]), file).toContain('empty-root');
  }
  expect(selectLeaves(['kit/replay/explore.mjs'])).toContain('update-queue');
  expect(selectLeaves(['kit/reporting/report.mjs'])).toEqual([]);
});

test('a clean per-change gate regenerates nothing', async () => {
  const { report } = await import('../reporting/report.mjs');
  const { reportDrift } = await import('../reporting/report-files.mjs');
  const result = await report(['--strict', '--per-change'], { fullDefault: true, changed: [] });
  expect(result.checks).toEqual([]);
  expect(await reportDrift(result.reports, result.variants, result.scope)).toEqual([]);
});

test('a scheduled gate cannot select a scope that disables generation', async () => {
  const { report } = await import('../reporting/report.mjs');
  await expect(report(['--strict', '--scheduled', '--per-change'], { gate: true, changed: [] }))
    .rejects.toThrow('--scheduled cannot be used with --per-change');
});

test('report writes require the full strict gate', async () => {
  const { report } = await import('../reporting/report.mjs');
  await expect(report(['--write-reports'])).rejects.toThrow(/requires --strict and rejects --scheduled and --per-change/);
  await expect(report(['--strict', '--scheduled', '--write-reports'])).rejects.toThrow(/requires --strict and rejects --scheduled and --per-change/);
});

test('report writes cannot replace a partial matrix', async () => {
  const { report } = await import('../reporting/report.mjs');
  await expect(report(['--strict', '--write-reports', '--source', 'main'], { fullDefault: true }))
    .rejects.toThrow(/requires both sources, modes and hosts/);
});

test('replays the R-158 release witness including its duplicate final publication', async () => {
  const { replay: replayWitness } = await import('../../src/api.mjs');
  const { default: allowed } = await import('../../conformance/allowed.json', { with: { type: 'json' } });
  const { scope } = allowed.find(row => row.id === 'R-158');
  const { witnesses } = scope.find(s => s.mode === build.mode && s.hostMode === build.hostMode);
  const input = witnesses.find(w => w.position === 0 && w.sequence.join('/') === 'adjust-unless/deferred-identity/yield/value');
  const results = await Array.fromAsync(replayWitness(build, [input]));
  expect(results.map(publications)).toEqual([['', '1', '41', '41']]);
});

test('scheduled queue windows preserve batch order without reading ahead', () => {
  let consumed = 0;
  function* inputs() {
    while (consumed < 2 * 128 * 1536 + 1) yield consumed++;
  }
  const windows = replayWindows(inputs());
  const first = windows.next().value;
  expect(consumed).toBe(128 * 1536);
  expect(first).toHaveLength(128);
  expect(first.every((batch, i) => batch.length === 1536 &&
    batch.every((v, j) => v === i * 1536 + j))).toBe(true);
  expect(windows.next().value[0][0]).toBe(128 * 1536);
  expect(windows.next().value).toEqual([[2 * 128 * 1536]]);
  expect(windows.next().done).toBe(true);
});

test('per-change includes every impacted leaf of shared public specifications', () => {
  for (const [file, leaves] of Object.entries({
    'contracts/StrictModeContract': ['suspense', 'strict-mode', 'reconciler'],
    'contracts/ActivityContract': ['activity', 'reconciler'],
    'contracts/RenderCommitContract': ['external-stores', 'context-propagation', 'suspense-transitions'],
    'contracts/ReconcilerContract': ['lanes-scheduler-work-loop', 'class-components'],
    'environments/StoreBoundaryEnvironment': ['suspense'],
    'environments/ResourceAttemptEnvironment': ['suspense', 'suspense-transitions'],
    'environments/ActionQueueEnvironment': ['concurrent-updates', 'transitions', 'scheduler'],
    'contracts/TransitionsContract': ['concurrent-updates', 'scheduler'],
    'contracts/UpdateQueueContract': ['transitions', 'scheduler'],
    'environments/UpdateQueueClassSelection': ['scheduler'],
    'environments/ExternalStoreEnvironment': ['external-store'],
    'environments/SchedulerEnvironment': ['scheduler'],
    'environments/HookObservationEnvironment': ['core-api'],
  })) {
    expect(selectLeaves(['public/' + file + '.tla']), file).toEqual(expect.arrayContaining(leaves));
  }
});
