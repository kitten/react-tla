import assert from 'node:assert/strict';
import { cpSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { release } from '../../../harness/adapter/load-react.mjs';
import { run } from '../../../kit/replay/run.mjs';
import { checkModule } from '../../../scripts/checker.mjs';
import { fixtures } from './drive.mjs';
import { completedModelCheck, withScratch } from '../../../kit/host-replay.mjs';

const tla = value => Array.isArray(value) ? `<<${value.map(tla).join(', ')}>>`
  : value instanceof Set ? `{${[...value].map(tla).join(', ')}}`
  : typeof value === 'boolean' ? (value ? 'TRUE' : 'FALSE') : JSON.stringify(value);

export function checkObservations(events) {
  return withScratch('rtla-transitions-', scratch => {
    cpSync(new URL('../../../public/contracts/TransitionsContract.tla', import.meta.url), join(scratch, 'TransitionsContract.tla'));
    const predicates = events.map(([kind, args]) => `  /\\ Allows(Event(${tla(kind)}, ${tla(args)}))`);
    writeFileSync(join(scratch, 'Replay.tla'), [
      '---- MODULE Replay ----', 'EXTENDS TransitionsContract',
      "ReplayNext == UNCHANGED observation",
      'Agrees ==', ...predicates, '====', '',
    ].join('\n'));
    writeFileSync(join(scratch, 'Replay.cfg'),
      'CONSTANTS Values = {}\nRequests = {}\nMaxCallbackCount = 0\nMaxOptimisticLength = 0\nWaitingQueueLength = 0\n' +
      'INIT Init\nNEXT ReplayNext\nINVARIANT Agrees\nCHECK_DEADLOCK FALSE\n');
    const { status, output } = checkModule('Replay.tla', 'Replay.cfg', scratch);
    assert.ok(completedModelCheck({ status, output }), `Transitions contract replay failed:\n${output}`);
  });
}

function project(fixture, trace, grey) {
  const host = trace.filter(e => e.event === 'host:transitions')
    .map(({ seq, step, op, payload }) => ({ seq, step, op, value: JSON.parse(payload) }));
  const of = op => host.filter(e => e.op === op);
  const views = of('view');
  const publications = of('publish');
  assert.deepEqual(views.map(e => e.step), fixture.steps.map(e => e.op));
  assert.ok(publications.length && publications.every(e => e.value !== null));
  for (const view of views) {
    assert.deepEqual(view.value, publications.findLast(e => e.seq < view.seq)?.value);
  }
  for (const { value } of [...views, ...publications]) {
    if (!value.error) assert.equal(value.stable, true, 'useTransition start changed identity');
  }
  const events = [];
  const record = (kind, ...args) => events.push([kind, args]);
  const shown = ({ pendingA, pendingB }) => new Set([...(pendingA ? [1] : []), ...(pendingB ? [2] : [])]);
  const before = views[0].value;
  const signals = trace.filter(e => e.event.startsWith('react:transitions-'))
    .map(({ event, step, count, lane }) => [event.split('-').at(-1), step, count, lane]);
  if (!grey) {
    assert.ok(!trace.some(e => e.event.startsWith('react:')), 'Release must use public observations only');
  }

  switch (fixture.id) {
    case 'scope': {
      const calls = of('callback');
      const [returned] = of('returned');
      assert.deepEqual(calls.map(e => e.value), ['global', 'async']);
      assert.ok(returned && returned.step === 'global');
      const [global, drained, resumeStart, resume, final] = views.slice(1);
      const resumeSettle = of('settle')[0];
      assert.deepEqual([global, drained, resumeStart, resume, final].map(e => e.value.value), [1, 11, 11, 12, 22],
        'Explicit scope did not separate urgent and transition publications');
      assert.deepEqual(publications.map(e => e.value.value), [0, 1, 11, 12, 22]);
      assert.ok(resumeSettle.seq > calls[1].seq);
      record('scope', calls.filter(e => e.seq < returned.seq).length, returned.value.undefined, true,
        global.value.value !== drained.value.value);
      record('scope', 1, returned.value.undefined, false, resume.value.value === resumeStart.value.value);
      if (grey) {
        assert.equal(signals.length, 2);
        assert.deepEqual(signals.map(a => a.slice(0, 3)), [['join', 'start-await', 0], ['settle', 'settle-scope', 1]]);
        assert.ok(signals[1][3] > 0);
      }
      break;
    }
    case 'entanglement': {
      const [a, b, first, last] = views.slice(1).map(e => e.value);
      record('pending', new Set(), new Set(), shown(before));
      record('pending', new Set([1]), new Set([1]), shown(a));
      record('pending', new Set([1, 2]), new Set([1, 2]), shown(b));
      for (const { step, value } of publications.filter(e => e.step === 'settle-a')) {
        record('pending', new Set([1, 2]), new Set([2]), shown(value));
      }
      assert.deepEqual(shown(first), new Set([1, 2]), 'Pending cleared before the last overlapping Action settled');
      record('pending', new Set([1, 2]), new Set([2]), shown(first));
      assert.deepEqual(shown(last), new Set(), 'Pending remained visible after the completed fixture drained');
      record('pending', new Set([1, 2]), new Set(), shown(last));
      if (grey) {
        assert.equal(signals.length, 4);
        const lane = signals[1][3];
        assert.ok(lane > 0);
        assert.deepEqual(signals, [
          ['join', 'start-a', 0, 0], ['join', 'start-b', 1, lane],
          ['settle', 'settle-a', 2, lane], ['settle', 'settle-b', 1, lane],
        ], 'Overlapping completion did not use one counted scope');
      }
      break;
    }
    case 'optimistic': {
      assert.deepEqual(views.map(e => e.value.base), [10, 10, 20, 20]);
      for (const { step, value } of publications) {
        record('optimistic', value.base, ['optimistic', 'rebase'].includes(step) ? [5] : [], value.optimistic);
      }
      assert.deepEqual(views.map(e => e.value.optimistic), [10, 15, 25, 20]);
      if (grey) {
        assert.deepEqual(signals.map(a => a.slice(0, 3)), [['join', 'optimistic', 0], ['settle', 'settle-optimistic', 1]]);
        assert.ok(signals[1][3] > 0);
      }
      break;
    }
    case 'deferred': {
      const scheduled = ['initial', 'background', 'urgent', 'urgent', 'background', 'background'];
      assert.deepEqual(publications.map(e => e.step), ['mount', 'drain', 'urgent-one', 'urgent-two', 'drain', 'deferred-three']);
      assert.deepEqual(publications.map(e => e.value.input), [1, 1, 2, 3, 3, 4]);
      publications.forEach(({ value }, i) => record('deferred', scheduled[i],
        publications[i - 1]?.value.deferred ?? 0, value.input, 0, value.deferred));
      assert.equal(signals.length, 0);
      break;
    }
    case 'action-failure':
    case 'actions': {
      const failed = fixture.id === 'action-failure';
      const starts = of('action');
      const settled = of('settle');
      assert.deepEqual(settled.map(e => e.value), failed ? [1] : [1, 2]);
      assert.ok(starts[0]?.seq < settled[0].seq);
      record('start', [1, 2], false, before.state, starts[0].value.id, starts[0].value.previous);
      if (failed) {
        record('failure', true, starts.length !== 1,
          publications.some(e => e.seq > settled[0].seq && !e.value.error));
        assert.deepEqual(views.at(-1).value, { error: true });
      } else {
        assert.ok(starts.length === 2 && settled[0].seq < starts[1].seq && starts[1].seq < settled[1].seq);
        record('start', [2], false, 1, starts[1].value.id, starts[1].value.previous);
      }
      for (const { seq, value } of [...views.slice(1), ...publications.filter(e => e.step !== 'mount')]) {
        if (value.error) continue;
        const outstanding = failed || seq < settled[1].seq;
        record('action', outstanding, before.state, 12, value.actionPending, value.state);
      }
      if (grey) {
        const lane = signals[1]?.[3];
        assert.ok(lane > 0);
        assert.deepEqual(signals.slice(0, 2), [
          ['join', 'actions', 0, 0], ['settle', failed ? 'reject-first' : 'settle-first', 1, lane],
        ]);
        assert.equal(signals.length, failed ? 2 : 4);
        if (!failed) {
          assert.ok(signals[3][3] > 0);
          assert.deepEqual(signals.slice(2), [['join', 'settle-first', 0, 0], ['settle', 'settle-second', 1, signals[3][3]]]);
        }
      }
      break;
    }
    default: throw new Error(`Unknown transitions fixture ${fixture.id}`);
  }
  checkObservations(events);
  return {
    views: views.map(e => [e.step, e.value]),
    publications: publications.map(e => [e.step, e.value]),
    calls: host.filter(e => ['action', 'callback', 'returned', 'settle'].includes(e.op))
      .map(e => [e.step, e.op, e.value]),
    ...(grey ? { signals } : {}),
  };
}

export async function gradeTransitions(variant, fixture, mutatedBundle, target = {}) {
  const { adapter, expectedVersion } = target instanceof URL ? { adapter: target } : target;
  const row = { id: `transitions/${fixture.id}/${variant.source}/${variant.mode}/${variant.hostMode}`,
    ...variant, sourceTag: 'DERIVED', level: 'MUST' };
  try {
    const { trace, version } = await run({
      ...variant, leaf: 'transitions', fixture, mutatedBundle,
      ...(expectedVersion !== undefined ? { expectedVersion } : {}),
    }, adapter);
    if (variant.source === 'release') assert.equal(version, expectedVersion ?? release.react);
    return { ...row, status: 'PASS', observed: project(fixture, trace, variant.source === 'main') };
  } catch (error) {
    return { ...row, status: 'FAIL', finding: error.message };
  }
}

export async function gradeTransitionsFixtures(variant, target) {
  const rows = [];
  for (const fixture of fixtures) rows.push(await gradeTransitions(variant, fixture, undefined, target));
  return rows;
}
