import assert from 'node:assert/strict';
import { release } from '../../../harness/adapter/load-react.mjs';
import { run } from '../../../kit/replay/run.mjs';
import { checkModule } from '../../../src/checker/checker.mjs';
import { fixtures } from './drive.mjs';
import { checkHostOfferReplay, mapHostTraceWindows, tlaHostTuple as tla } from '../../../kit/host-replay.mjs';

export function checkSamples(samples) {
  return checkHostOfferReplay('rtla-child-reconcile-', import.meta.url, ['ChildReconcile.tla', 'ChildReconcileContract.tla'], () => {
    const events = samples.map(({ before, requested, visible, began, ended }) =>
      'Event(' + [before, requested, visible, began, ended].map(tla).join(', ') + ')');
    const internal = samples.flatMap(({ before, requested, placements }, i) => {
      if (!placements) return [];
      const matches = 'Algorithm!Matches(' + tla(before.map(([description]) => description)) + ', ' + tla(requested) + ')';
      const plan = i === 0 ? tla(requested.map(() => false)) : 'Algorithm!PlacementPlan(' + matches + ')';
      return [
        '  /\\ observation = ' + events[i] + ' =>',
        '     /\\ ' + tla(placements.map(p => p.old)) + ' = ' + matches,
        '     /\\ ' + tla(placements.map(p => p.place)) + ' = ' + plan,
      ];
    });
    const source = [
      '---- MODULE Replay ----', 'EXTENDS ChildReconcileContract',
      'Algorithm == INSTANCE ChildReconcile WITH diff <- observation',
      'ReplayNext ==', ...events.map(e => '  \\/ Offer(' + e + ')'),
      'CallerCanOffer ==', ...events.map(e => '  /\\ ENABLED Offer(' + e + ')'),
      'PlanAgrees ==', ...(internal.length ? internal.flat() : ['  TRUE']),
      '====', '',
    ].join('\n');
    // The sampled lists exceed every standalone explorer bound in replay.
    const config = [
      'CONSTANTS Keys = {} Kinds = {} MaxChildren = 0',
      'INIT Init', 'NEXT ReplayNext', 'CHECK_DEADLOCK FALSE',
      'INVARIANTS CallerCanOffer PlanAgrees', '',
    ].join('\n');
    return { source, config };
  }, checkModule, 'Child-reconcile replay failed:\n');
}

export function project(fixture, trace, source) {
  const grey = source === 'main';
  let previous = [];
  const seenLifetimes = new Set();
  return mapHostTraceWindows(trace, {
    event: 'host:child-reconcile', expectedSteps: () => fixture.steps.map((_, i) => i),
    startOp: 'before', endOp: 'settled', grey,
    outside: 'Child observation outside a step window',
  }, (begin, end, host, i, within) => {
    const requested = fixture.steps[i].requested;
    const window = trace.filter(within);
    assert.ok(host.every(e => e.step === i && ['publish', 'start', 'end'].includes(e.op)));
    assert.deepEqual(begin.value, previous);
    const publications = host.filter(e => e.op === 'publish');
    assert.equal(publications.length, 1, 'Expected exactly one publication per requested list');
    const [{ value: visible, seq: publish }] = publications;
    assert.deepEqual(end.value, visible);
    const ended = host.filter(e => e.op === 'end').map(e => e.value);
    const began = host.filter(e => e.op === 'start').map(e => e.value);
    const retained = new Set(previous.map(([, lifetime]) => lifetime));
    for (const [, lifetime] of visible) {
      assert.ok(retained.has(lifetime) || !seenLifetimes.has(lifetime),
        'A retired state lifetime reappeared in the visible list');
    }
    for (const [, lifetime] of visible) seenLifetimes.add(lifetime);
    const sample = { before: previous, requested, visible, began, ended };
    previous = visible;

    if (grey) {
      const render = window.filter(e => e.event === 'react:render-start');
      const commit = window.filter(e => e.event === 'react:commit');
      assert.equal(render.length, 1);
      assert.equal(commit.length, 1);
      assert.ok(render[0].forceSync && render[0].seq < commit[0].seq && commit[0].seq < publish);
      const placed = window.filter(e => e.event === 'react:child-placement');
      assert.deepEqual(placed.map(e => [e.index, e.key]), requested.map(([key], j) => [j+1, key]));
      assert.ok(placed.every(e => render[0].seq < e.seq && e.seq < commit[0].seq));
      sample.placements = placed.map(({ key, old, place }) => ({ key, old, place }));
    }
    return sample;
  });
}

export async function gradeChildReconcile(variant, fixture, mutatedBundle, target = {}) {
  const { adapter, expectedVersion } = target instanceof URL ? { adapter: target } : target;
  const row = { id: ['child-reconcile', fixture.id, variant.source, variant.mode, variant.hostMode].join('/'),
    ...variant, sourceTag: 'DERIVED', level: 'MUST' };
  try {
    const { trace, version } = await run({
      ...variant, leaf: 'child-reconcile', fixture, mutatedBundle,
      ...(expectedVersion !== undefined ? { expectedVersion } : {}),
    }, adapter);
    if (variant.source === 'release') assert.equal(version, expectedVersion ?? release.react);
    const observed = project(fixture, trace, variant.source);
    checkSamples(observed);
    return { ...row, status: 'PASS', observed };
  } catch (error) {
    return { ...row, status: 'FAIL', finding: error.message };
  }
}

export async function gradeChildReconcileFixtures(variant, target) {
  const rows = [];
  for (const fixture of fixtures) rows.push(await gradeChildReconcile(variant, fixture, undefined, target));
  return rows;
}
