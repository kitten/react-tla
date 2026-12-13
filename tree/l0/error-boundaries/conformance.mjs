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
  return withScratch('rtla-error-boundaries-', scratch => {
    cpSync(new URL('ErrorBoundariesContract.tla', import.meta.url), join(scratch, 'ErrorBoundariesContract.tla'));
    const offers = events.map(([kind, args]) => 'Offer(Event(' + tla(kind) + ', ' + tla(args) + '))');
    writeFileSync(join(scratch, 'Replay.tla'), [
      '---- MODULE Replay ----', 'EXTENDS ErrorBoundariesContract',
      'ReplayNext ==', ...offers.map(offer => '  \\/ ' + offer),
      'Agrees ==', ...offers.map(offer => '  /\\ ENABLED ' + offer),
      '====', '',
    ].join('\n'));
    writeFileSync(join(scratch, 'Replay.cfg'),
      'CONSTANTS MaxDepth = 0\nValues = {}\nINIT Init\nNEXT ReplayNext\nINVARIANT Agrees\nCHECK_DEADLOCK FALSE\n');
    const { status, output } = checkModule('Replay.tla', 'Replay.cfg', scratch);
    assert.ok(completedModelCheck({ status, output }), 'Error-boundaries contract replay failed:\n' + output);
  });
}

const paths = {
  'nearest-and-reset': ['plain', 'handles', 'handles'],
  'fallback-throws': ['plain', 'throws', 'handles'],
  'uncaught-and-remount': [],
};

export function project(fixture, trace, { source, mode }) {
  const grey = source === 'main';
  const raw = trace.filter(e => e.event === 'host:error-boundaries')
    .map(({ seq, step, op, payload }) => ({ seq, step, op, value: JSON.parse(payload) }));
  const begins = raw.filter(e => e.op === 'begin');
  const views = raw.filter(e => e.op === 'view');
  const steps = fixture.steps.map(e => e.op);
  assert.deepEqual(begins.map(e => e.step), steps);
  assert.deepEqual(views.map(e => e.step), steps);
  if (!grey) assert.ok(!trace.some(e => e.event.startsWith('react:')));
  const events = [];
  let before = ['empty', 0];
  let consumed = 0;
  const samples = views.map(({ step, seq, value }, i) => {
    const begin = begins[i].seq;
    assert.ok((i === 0 || views[i - 1].seq < begin) && begin < seq,
      'Expected disjoint step windows in request order');
    const entries = raw.filter(e => e.seq > begin && e.seq < seq);
    consumed += entries.length + 2;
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
      const turn = trace.filter(e => e.seq > begin && e.seq < seq);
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
  assert.equal(consumed, raw.length, 'Error observation outside a step window');
  checkOffers(events);
  return samples;
}

export async function gradeErrorBoundaries(variant, fixture, mutatedBundle) {
  const row = { id: ['error-boundaries', fixture.id, variant.source, variant.mode, variant.hostMode].join('/'),
    ...variant, sourceTag: 'DERIVED', level: 'MUST' };
  try {
    const { trace, version } = await run({ ...variant, leaf: 'error-boundaries', fixture, mutatedBundle });
    if (variant.source === 'release') assert.equal(version, release.react);
    return { ...row, status: 'PASS', observed: project(fixture, trace, variant) };
  } catch (error) {
    return { ...row, status: 'FAIL', finding: error.message };
  }
}

export async function gradeErrorBoundariesFixtures(variant) {
  const rows = [];
  for (const fixture of fixtures) rows.push(await gradeErrorBoundaries(variant, fixture));
  return rows;
}
