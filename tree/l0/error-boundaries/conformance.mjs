import assert from 'node:assert/strict';
import { release } from '../../../harness/adapter/load-react.mjs';
import { run } from '../../../kit/replay/run.mjs';
import { checkModule } from '../../../src/checker/checker.mjs';
import { fixtures } from './drive.mjs';
import { checkHostOfferReplay, mapHostTraceWindows, tlaHostTuple as tla } from '../../../kit/host-replay.mjs';

export function checkOffers(events) {
  return checkHostOfferReplay('rtla-error-boundaries-', import.meta.url, ['ErrorBoundariesContract.tla'], () => {
    const offers = events.map(([kind, args]) => 'Offer(Event(' + tla(kind) + ', ' + tla(args) + '))');
    const source = [
      '---- MODULE Replay ----', 'EXTENDS ErrorBoundariesContract',
      'ReplayNext ==', ...offers.map(offer => '  \\/ ' + offer),
      'Agrees ==', ...offers.map(offer => '  /\\ ENABLED ' + offer),
      '====', '',
    ].join('\n');
    const config =
      'CONSTANTS MaxDepth = 0\nValues = {}\nINIT Init\nNEXT ReplayNext\nINVARIANT Agrees\nCHECK_DEADLOCK FALSE\n';
    return { source, config };
  }, checkModule, 'Error-boundaries contract replay failed:\n');
}

const paths = {
  'nearest-and-reset': ['plain', 'handles', 'handles'],
  'fallback-throws': ['plain', 'throws', 'handles'],
  'uncaught-and-remount': [],
};

export function project(fixture, trace, { source, mode }) {
  const grey = source === 'main';
  const events = [];
  let before = ['empty', 0];
  const samples = mapHostTraceWindows(trace, {
    event: 'host:error-boundaries', expectedSteps: () => fixture.steps.map(e => e.op),
    startOp: 'begin', endOp: 'view', grey,
    outside: 'Error observation outside a step window',
  }, (_begin, { step, value }, entries, i, within) => {
    assert.ok(entries.every(e => e.step === step && ['publish', 'report', 'caught-by', 'throw'].includes(e.op)));
    const of = op => entries.filter(e => e.op === op);
    const publications = of('publish');
    const reports = of('report');
    const handlers = of('caught-by');
    const report = reports[0]?.value;
    assert.equal(publications.length, 1, 'Expected one publication for ' + step);
    assert.deepEqual(publications[0].value, value);
    assert.ok(reports.every(e => e.seq > publications[0].seq), 'Error reported before publication');
    assert.ok(handlers.every(e => e.seq > publications[0].seq), 'Boundary notified before publication');
    assert.ok(value.length <= 1 && value.every(([, , hidden]) => !hidden), 'Failed children were retained or hidden');
    const view = value.length ? value[0].slice(0, 2) : ['empty', 0];
    const notification = report ? [report.channel, handlers[0]?.value[0] ?? 0] : [];
    if (step === 'fail') {
      assert.equal(reports.length, 1);
      const message = fixture.id === 'fallback-throws' ? 'fallback' : 'child';
      assert.deepEqual(report, { channel: report.channel, message, cause: null, stack: true });
      assert.deepEqual(handlers.map(e => e.value),
        report.channel === 'caught' && view[0] === 'fallback' ? [[view[1], message]] : []);
      events.push(['fault', [paths[fixture.id], [view], notification]]);
    } else if (step === 'transient') {
      assert.equal(reports.length, 1);
      assert.equal(report.cause, 'child');
      assert.equal(report.stack, true);
      assert.equal(handlers.length, 0);
      events.push(['recovered', [before[1], [view], notification]]);
    } else {
      assert.equal(reports.length, 0);
      assert.equal(handlers.length, 0);
      if (step === 'repair-input' || (step === 'replace-key' && fixture.id === 'nearest-and-reset')) {
        events.push(['reset', [step === 'replace-key', before, 7, view, notification]]);
      } else {
        assert.deepEqual(view, ['child', step === 'increment' ? 9 : 7]);
      }
    }

    let internal;
    if (grey) {
      const turn = trace.filter(within);
      const work = turn.filter(e => e.event === 'react:render-start');
      const passes = turn.filter(e => e.event === 'react:profile' && e.marker === 'render-started');
      const direct = step !== 'fail' && step !== 'transient';
      const lanes = direct ? 2 : 32;
      assert.deepEqual(work.map(e => [e.lanes, e.forceSync]), [[lanes, direct]]);
      const profiled = mode === 'development';
      if (profiled) assert.deepEqual(passes.map(e => e.lanes), direct ? [lanes] : [lanes, lanes]);
      const reads = turn.filter(e => e.event === 'react:queue-render');
      if (!direct) {
        assert.deepEqual(reads.map(e => [e.classes, e.base]), [[lanes, before[1]], [lanes, before[1]]]);
        if (profiled) assert.ok(reads.every((e, j) => e.seq > passes[j].seq &&
          e.seq < (passes[j + 1]?.seq ?? publications[0].seq)));
      }
      const throws = of('throw');
      assert.deepEqual(throws.map(e => e.value), direct ? [] : step === 'fail' ? ['child', 'child'] : ['child']);
      assert.ok(throws.every((e, j) => e.seq > reads[j].seq &&
        e.seq < (reads[j + 1]?.seq ?? publications[0].seq)));
      const commits = turn.filter(e => e.event === 'react:commit');
      assert.deepEqual(commits.map(e => e.lanes), [lanes]);
      assert.ok(commits[0].seq < publications[0].seq);
      assert.ok([...passes, ...reads].every(e => e.seq < commits[0].seq));
      const pending = turn.filter(e => e.event === 'react:root').map(e => e.pendingLanes);
      assert.deepEqual(pending, [0]);
      internal = { lanes, forceSync: work[0].forceSync,
        ...(profiled ? { profilePasses: passes.map(e => e.lanes) } : {}),
        ...(!direct ? { retryReads: reads.map(e => [e.classes, e.base]) } : {}),
        throws: throws.map(e => e.value), commits: commits.map(e => e.lanes), pending };
    }
    before = view;
    return { step, view, notification,
      ...(report ? { error: report.cause ?? report.message } : {}), ...(grey ? { internal } : {}) };
  });
  checkOffers(events);
  return samples;
}

export async function gradeErrorBoundaries(variant, fixture, mutatedBundle, target = {}) {
  const { adapter, expectedVersion } = target instanceof URL ? { adapter: target } : target;
  const row = { id: ['error-boundaries', fixture.id, variant.source, variant.mode, variant.hostMode].join('/'),
    ...variant, sourceTag: 'DERIVED', level: 'MUST' };
  try {
    const { trace, version } = await run({
      ...variant, leaf: 'error-boundaries', fixture, mutatedBundle,
      ...(expectedVersion !== undefined ? { expectedVersion } : {}),
    }, adapter);
    if (variant.source === 'release') assert.equal(version, expectedVersion ?? release.react);
    return { ...row, status: 'PASS', observed: project(fixture, trace, variant) };
  } catch (error) {
    return { ...row, status: 'FAIL', finding: error.message };
  }
}

export async function gradeErrorBoundariesFixtures(variant, target) {
  const rows = [];
  for (const fixture of fixtures) rows.push(await gradeErrorBoundaries(variant, fixture, undefined, target));
  return rows;
}
