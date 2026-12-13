import assert from 'node:assert/strict';
import { cpSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { release } from '../../../harness/load-react.mjs';
import { run } from '../../../kit/run.mjs';
import { checkModule } from '../../../scripts/checker.mjs';
import { fixtures } from './drive.mjs';
import { completedModelCheck, withScratch } from '../../../kit/host-replay.mjs';

const tla = value => Array.isArray(value) ? '<<' + value.map(tla).join(', ') + '>>'
  : typeof value === 'boolean' ? (value ? 'TRUE' : 'FALSE') : JSON.stringify(value);

export function checkOffers(events) {
  return withScratch('rtla-strict-mode-', scratch => {
    cpSync(new URL('StrictModeContract.tla', import.meta.url), join(scratch, 'StrictModeContract.tla'));
    writeFileSync(join(scratch, 'Replay.tla'), [
      '---- MODULE Replay ----', 'EXTENDS StrictModeContract',
      'ReplayNext ==',
      ...events.map(args => '  \\/ Offer(Event(' + args.map(tla).join(', ') + '))'),
      'EachOffered ==',
      ...events.map(args => '  /\\ ENABLED Offer(Event(' + args.map(tla).join(', ') + '))'),
      '====', '',
    ].join('\n'));
    writeFileSync(join(scratch, 'Replay.cfg'),
      'CONSTANTS MaxEffects = 0\nValues = {}\nINIT Init\nNEXT ReplayNext\nINVARIANT EachOffered\nCHECK_DEADLOCK FALSE\n');
    const { status, output } = checkModule('Replay.tla', 'Replay.cfg', scratch);
    assert.ok(completedModelCheck({ status, output }), 'Strict Mode contract replay failed:\n' + output);
  });
}

export function project(fixture, trace, { source, mode }) {
  const grey = source === 'main';
  const dev = mode === 'development';
  const raw = trace.filter(e => e.event === 'host:strict-mode')
    .map(({ seq, step, op, payload }) => ({ seq, step, op, value: JSON.parse(payload) }));
  const begins = raw.filter(e => e.op === 'begin');
  const ends = raw.filter(e => e.op === 'end');
  const steps = fixture.steps.map(e => e.op);
  assert.deepEqual(begins.map(e => e.step), steps);
  assert.deepEqual(ends.map(e => e.step), steps);
  if (!grey) assert.ok(!trace.some(e => e.event.startsWith('react:')));
  const events = [];
  let consumed = 0;
  const samples = ends.map(({ step, seq, value }, i) => {
    const begin = begins[i].seq;
    assert.ok((i === 0 || ends[i - 1].seq < begin) && begin < seq,
      'Expected disjoint step windows in request order');
    const before = begins[i].value;
    const mount = step === 'mount' || step === 'remount';
    const unmount = step === 'unmount';
    const expected = unmount ? 0 : mount ? 7 : 8;
    assert.equal(before, [0, 7, 8, 8, 0][i]);
    assert.equal(value, expected);
    const ordinary = kind => !fixture[kind] || step === 'same-deps' ? [] : [
      ...(!mount ? [['cleanup', [kind, before]]] : []),
      ...(!unmount ? [['setup', [kind, expected]]] : []),
    ];
    const entries = raw.filter(e => e.seq > begin && e.seq < seq);
    consumed += entries.length + 2;
    assert.ok(entries.every(e => e.step === step));
    const observed = entries.map(e => [e.op, e.value]);
    events.push([dev, fixture.strict, mount ? 'mount' : unmount ? 'unmount' : 'update',
      expected, ordinary('layout'), ordinary('passive'), observed]);

    let internal;
    if (grey) {
      const turn = trace.filter(e => e.seq > begin && e.seq < seq);
      const work = turn.filter(e => e.event === 'react:render-start');
      const commits = turn.filter(e => e.event === 'react:commit');
      const passes = turn.filter(e => e.event === 'react:profile' && e.marker === 'render-started');
      const pending = turn.filter(e => e.event === 'react:root').map(e => e.pendingLanes);
      const renders = entries.filter(e => e.op === 'render');
      const publish = entries.find(e => e.op === 'publish');
      assert.deepEqual(work.map(e => [e.lanes, e.forceSync]), [[2, true]]);
      assert.deepEqual(commits.map(e => e.lanes), [2]);
      if (dev) assert.deepEqual(passes.map(e => e.lanes), [2]);
      assert.deepEqual(pending, [0]);
      assert.ok(work[0].seq < commits[0].seq && commits[0].seq < publish?.seq);
      assert.ok(renders.every(e => work[0].seq < e.seq && e.seq < commits[0].seq));
      internal = { renders: work.map(e => e.lanes), commits: commits.map(e => e.lanes),
        ...(dev ? { profilePasses: passes.map(e => e.lanes) } : {}), pending };
    }
    return { step, value, trace: observed, ...(grey ? { internal } : {}) };
  });
  assert.equal(consumed, raw.length, 'Strict Mode observation outside a step window');
  checkOffers(events);
  return samples;
}

export async function gradeStrictMode(variant, fixture, mutatedBundle) {
  const row = { id: ['strict-mode', fixture.id, variant.source, variant.mode, variant.hostMode].join('/'),
    ...variant, sourceTag: 'DERIVED', level: 'MUST' };
  try {
    const { trace, version } = await run({ ...variant, leaf: 'strict-mode', fixture, mutatedBundle });
    if (variant.source === 'release') assert.equal(version, release.react);
    return { ...row, status: 'PASS', observed: project(fixture, trace, variant) };
  } catch (error) {
    return { ...row, status: 'FAIL', finding: error.message };
  }
}

export async function gradeStrictModeFixtures(variant) {
  const rows = [];
  for (const fixture of fixtures) rows.push(await gradeStrictMode(variant, fixture));
  return rows;
}
