import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { release } from '../../../harness/load-react.mjs';
import { run } from '../../../kit/run.mjs';
import { checkModule } from '../../../scripts/checker.mjs';
import { fixtures } from './drive.mjs';

const tla = value => Array.isArray(value) ? '<<' + value.map(tla).join(', ') + '>>'
  : typeof value === 'boolean' ? (value ? 'TRUE' : 'FALSE') : JSON.stringify(value);

export function checkSamples(samples) {
  const scratch = mkdtempSync(join(tmpdir(), 'rtla-child-reconcile-'));
  try {
    for (const name of ['ChildReconcile', 'ChildReconcileContract']) {
      cpSync(new URL(name + '.tla', import.meta.url), join(scratch, name + '.tla'));
    }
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
    writeFileSync(join(scratch, 'Replay.tla'), [
      '---- MODULE Replay ----', 'EXTENDS ChildReconcileContract',
      'Algorithm == INSTANCE ChildReconcile WITH diff <- observation',
      'ReplayNext ==', ...events.map(e => '  \\/ Offer(' + e + ')'),
      'CallerCanOffer ==', ...events.map(e => '  /\\ ENABLED Offer(' + e + ')'),
      'PlanAgrees ==', ...(internal.length ? internal.flat() : ['  TRUE']),
      '====', '',
    ].join('\n'));
    // The sampled lists exceed every standalone explorer bound in replay.
    writeFileSync(join(scratch, 'Replay.cfg'), [
      'CONSTANTS Keys = {} Kinds = {} MaxChildren = 0',
      'INIT Init', 'NEXT ReplayNext', 'CHECK_DEADLOCK FALSE',
      'INVARIANTS CallerCanOffer PlanAgrees', '',
    ].join('\n'));
    const { status, output } = checkModule('Replay.tla', 'Replay.cfg', scratch);
    assert.ok(status === 0 && output.includes('No error has been found'),
      'Child-reconcile replay failed:\n' + output);
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

export function project(fixture, trace, source) {
  const grey = source === 'main';
  const events = trace.filter(e => e.event === 'host:child-reconcile')
    .map(({ seq, step, op, payload }) => ({ seq, step, op, value: JSON.parse(payload) }));
  const boundaries = op => events.filter(e => e.op === op);
  const begins = boundaries('before');
  const ends = boundaries('settled');
  const steps = fixture.steps.map((_, i) => i);
  assert.deepEqual(begins.map(e => e.step), steps);
  assert.deepEqual(ends.map(e => e.step), steps);
  if (!grey) assert.ok(!trace.some(e => e.event.startsWith('react:')));
  let previous = [];
  return fixture.steps.map(({ requested }, i) => {
    const begin = begins[i];
    const end = ends[i];
    const window = trace.filter(e => e.seq > begin.seq && e.seq < end.seq);
    const host = events.filter(e => e.seq > begin.seq && e.seq < end.seq);
    assert.ok(host.every(e => e.step === i && ['publish', 'start', 'end'].includes(e.op)));
    assert.deepEqual(begin.value, previous);
    const publications = host.filter(e => e.op === 'publish');
    assert.equal(publications.length, 1, 'Expected exactly one publication per requested list');
    const [{ value: visible, seq: publish }] = publications;
    assert.deepEqual(end.value, visible);
    const ended = host.filter(e => e.op === 'end').map(e => e.value);
    const began = host.filter(e => e.op === 'start').map(e => e.value);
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

export async function gradeChildReconcile(variant, fixture, mutatedBundle) {
  const row = { id: ['child-reconcile', fixture.id, variant.source, variant.mode, variant.hostMode].join('/'),
    ...variant, sourceTag: 'DERIVED', level: 'MUST' };
  try {
    const { trace, version } = await run({ ...variant, leaf: 'child-reconcile', fixture, mutatedBundle });
    if (variant.source === 'release') assert.equal(version, release.react);
    const observed = project(fixture, trace, variant.source);
    checkSamples(observed);
    return { ...row, status: 'PASS', observed };
  } catch (error) {
    return { ...row, status: 'FAIL', finding: error.message };
  }
}

export async function gradeChildReconcileFixtures(variant) {
  const rows = [];
  for (const fixture of fixtures) rows.push(await gradeChildReconcile(variant, fixture));
  return rows;
}
