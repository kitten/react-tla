import assert from 'node:assert/strict';
import { release } from '../../../harness/adapter/load-react.mjs';
import { run } from '../../../kit/replay/run.mjs';
import { checkModule } from '../../../src/checker/checker.mjs';
import { fixtures } from './drive.mjs';
import { checkHostOfferReplay, mapHostTraceWindows, tlaHostTuple as tla } from '../../../kit/host-replay.mjs';

export function checkOffers(events) {
  return checkHostOfferReplay('rtla-strict-mode-', import.meta.url, ['../../../public/contracts/StrictModeContract.tla'], () => {
    const source = [
      '---- MODULE Replay ----', 'EXTENDS StrictModeContract',
      'ReplayNext ==',
      ...events.map(args => '  \\/ Offer(Event(' + args.map(tla).join(', ') + ', NoWindow))'),
      'EachOffered ==',
      ...events.map(args => '  /\\ ENABLED Offer(Event(' + args.map(tla).join(', ') + ', NoWindow))'),
      '====', '',
    ].join('\n');
    const config =
      'CONSTANTS MaxEffects = 0\nValues = {}\nINIT Init\nNEXT ReplayNext\nINVARIANT EachOffered\nCHECK_DEADLOCK FALSE\n';
    return { source, config };
  }, checkModule, 'Strict Mode contract replay failed:\n');
}

export function checkWindowOffers(events) {
  return checkHostOfferReplay('rtla-strict-window-', import.meta.url, ['../../../public/contracts/StrictModeContract.tla'], () => {
    const word = events.map(([dev, strict, op, value, layout, passive, trace, window]) => {
      const args = [dev, strict, op, value, layout, passive, trace].map(tla);
      args.push(window ? 'Window(' + window.map(tla).join(', ') + ')' : 'NoWindow');
      return 'Event(' + args.join(', ') + ')';
    });
    const source = [
      '---- MODULE Replay ----', 'EXTENDS StrictModeContract',
      'VARIABLE cursor',
      'Word == <<' + word.join(', ') + '>>',
      'ReplayInit == Init /\\ cursor = 1',
      'ReplayNext ==',
      '  /\\ cursor <= Len(Word)',
      '  /\\ Offer(Word[cursor])',
      "  /\\ cursor' = cursor + 1",
      'Accepted == IF cursor <= Len(Word)',
      "            THEN /\\ ENABLED (ReplayNext /\\ Offer(Word[cursor]) /\\ cursor' = 1 + cursor)",
      "                 /\\ ~ENABLED (ReplayNext /\\ (cursor' # 1 + cursor \\/ observation' # Word[cursor]))",
      '            ELSE observation.replayWindow.outcome # "seen"',
      '====', '',
    ].join('\n');
    const config =
      'CONSTANTS MaxEffects = 0\nValues = {}\nINIT ReplayInit\nNEXT ReplayNext\nINVARIANT Accepted\nCHECK_DEADLOCK FALSE\n';
    return { source, config };
  }, checkModule, 'Strict Mode window replay failed:\n');
}

function projectWindow(reader, dev, value, observed) {
  const passive = [['setup', 'sub'], ['setup', 'writer']];
  const mount = observed.slice();
  let window;
  if (dev) {
    const write = mount.findIndex(([op]) => op === 'write');
    assert.ok(write >= 2, 'Expected a store write after both cleanups');
    assert.deepEqual(mount.slice(write - 2, write + 3), [
      ['cleanup', 'sub'], ['cleanup', 'writer'], ['write', [8, 0]], ...passive,
    ]);
    const [, [snapshot]] = mount.splice(write, 1)[0];
    window = [reader, reader === 'store' ? 'seen' : 'missed', snapshot];
  }
  const published = mount.findIndex(([op]) => op === 'publish');
  const nextRender = mount.findIndex(([op], i) => i > published && op === 'render');
  const update = nextRender < 0 ? [] : mount.splice(nextRender);
  const events = [[dev, true, 'mount', 7, [], passive, mount, window]];
  if (update.length) events.push([dev, true, 'update', value, [], [], update]);
  checkWindowOffers(events);
  assert.equal(update.length > 0, dev && reader === 'store');
  assert.equal(value, dev && reader === 'store' ? 8 : 7);
}

export function project(fixture, trace, { source, mode }) {
  const grey = source === 'main';
  const dev = mode === 'development';
  const events = [];
  const samples = mapHostTraceWindows(trace, {
    event: 'host:strict-mode', expectedSteps: () => fixture.steps.map(e => e.op),
    startOp: 'begin', endOp: 'end', grey,
    outside: 'Strict Mode observation outside a step window',
  }, (start, { step, value }, entries, i, within) => {
    assert.ok(entries.every(e => e.step === step));
    const observed = entries.map(e => [e.op, e.value]);
    if (fixture.reader) {
      assert.equal(start.value, 0);
      projectWindow(fixture.reader, dev, value, observed);
      return { step, value, trace: observed };
    }
    const before = start.value;
    const mount = step === 'mount' || step === 'remount';
    const unmount = step === 'unmount';
    const expected = unmount ? 0 : mount ? 7 : 8;
    assert.equal(before, [0, 7, 8, 8, 0][i]);
    assert.equal(value, expected);
    const ordinary = kind => !fixture[kind] || step === 'same-deps' ? [] : [
      ...(!mount ? [['cleanup', [kind, before]]] : []),
      ...(!unmount ? [['setup', [kind, expected]]] : []),
    ];
    events.push([dev, fixture.strict, mount ? 'mount' : unmount ? 'unmount' : 'update',
      expected, ordinary('layout'), ordinary('passive'), observed]);

    let internal;
    if (grey) {
      const turn = trace.filter(within);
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
  if (!fixture.reader) checkOffers(events);
  return samples;
}

export async function gradeStrictMode(variant, fixture, mutatedBundle, target = {}) {
  const { adapter, expectedVersion } = target instanceof URL ? { adapter: target } : target;
  const row = { id: ['strict-mode', fixture.id, variant.source, variant.mode, variant.hostMode].join('/'),
    ...variant, sourceTag: 'DERIVED', level: 'MUST' };
  try {
    const { trace, version } = await run({
      ...variant, leaf: 'strict-mode', fixture, mutatedBundle,
      ...(expectedVersion !== undefined ? { expectedVersion } : {}),
    }, adapter);
    if (variant.source === 'release') assert.equal(version, expectedVersion ?? release.react);
    return { ...row, status: 'PASS', observed: project(fixture, trace, variant) };
  } catch (error) {
    return { ...row, status: 'FAIL', finding: error.message };
  }
}

export async function gradeStrictModeFixtures(variant, target) {
  const rows = [];
  for (const fixture of fixtures) rows.push(await gradeStrictMode(variant, fixture, undefined, target));
  return rows;
}
