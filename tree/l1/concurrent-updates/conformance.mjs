import { checkTraceCursor } from '../../../kit/replay-validation.mjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { check } from '../../../src/models/engine/model-check.mjs';
import { run } from '../../../kit/replay/run.mjs';
import { fixtures } from './drive.mjs';

const read = (name) => readFileSync(new URL(name, import.meta.url), 'utf8');
const modules = Object.fromEntries([
  ['ConcurrentUpdates', 'ConcurrentUpdates.tla'],
  ['ConcurrentUpdatesContract', 'ConcurrentUpdatesContract.tla'],
  ['FiberLanesBoundary', 'FiberLanesBoundary.tla'],
  ['HookPendingBoundary', 'HookPendingBoundary.tla'],
  ['UpdateQueueContract', '../../../public/contracts/UpdateQueueContract.tla'],
  ['LaneSelection', '../../l0/lanes/LaneSelection.tla'],
  ['RenderPhaseContract', '../../l0/render-phase/RenderPhaseContract.tla'],
].map(([name, file]) => [name, read(file)]));
const source = read('TraceUpdates.tla');
const config = read('TraceUpdates.trace.cfg');

function project(fixture, trace, grey) {
  const markers = trace.filter(({ event }) => event === 'host:concurrent-window');
  assert.equal(markers.length, fixture.steps.length);
  const steps = [];
  const windows = [];
  const offered = new Set();
  const deferred = [];
  let paused = false;
  let last = trace.find(({ event }) => event === 'host:concurrent-mounted').seq;
  let staged = false;
  let published = [];
  let deferredMask = 0;
  let rootChoice = 0;
  const step = (op, options) => steps.push({ op, lane: '', value: [], extra: [], ...options });
  const offer = (lane) => {
    if (!offered.has(lane)) step('offer', { lane });
    offered.add(lane);
  };
  const start = (lane, extra = []) => {
    [lane, ...extra].forEach((item) => offered.delete(item));
    step('prepare', { lane, extra });
    step('begin'); // Parent bailout still visits the hook.
  };

  for (const [i, marker] of markers.entries()) {
    const window = JSON.parse(marker.data);
    const { op, ids = [] } = fixture.steps[i];
    const { before, after, reads, publications, more, prior, lanes } = window;
    assert.equal(window.op, op);
    assert.deepEqual(before, published);
    step('observe', { value: before });
    const interval = trace.slice(last + 1, marker.seq);
    last = marker.seq;
    const renders = interval.filter((e) => e.event === 'react:render-start').map((e) => e.lanes);
    const commits = interval.filter((e) => e.event === 'react:commit').map((e) => e.lanes);
    if (grey) {
      assert.equal(commits.length, publications.length);
      assert.deepEqual(lanes.pending, []);
    }
    if (op === 'defer') {
      const lane = `d${deferred.length + 1}`;
      deferred.push(lane);
      staged = true;
      ids.forEach(() => step('dispatch', { lane }));
      assert.deepEqual(reads, []);
      assert.deepEqual(publications, []);
      assert.equal(more, true);
      if (grey) {
        const bit = lanes.root & ~prior.root;
        assert(bit > 0 && (bit & (bit - 1)) === 0, 'expected one new deferred lane');
        deferredMask |= bit;
        rootChoice ||= bit;
        assert.equal(lanes.root, deferredMask);
        assert.equal(lanes.hook & deferredMask, deferredMask);
        assert.deepEqual(renders, []);
      }
    } else {
      if (op === 'sync') {
        ids.forEach(() => step('dispatch', { lane: 'sync' }));
        if (paused) step('discard');
        paused = false;
        step('transfer');
        staged = false;
        deferred.forEach(offer);
        offer('sync');
        start('sync');
        if (grey) {
          assert.equal(renders.length, 1);
          assert.equal(commits[0], renders[0]);
          assert(renders[0] > 0 && (renders[0] & deferredMask) === 0);
          assert.equal(lanes.root, deferredMask);
          assert.equal(lanes.parent & deferredMask, deferredMask);
        }
      } else if (paused) {
        assert.equal(op, 'drain');
        step('resume');
      } else {
        if (staged) step('transfer');
        staged = false;
        deferred.forEach(offer);
        if (op === 'slice') step('yield-on');
        start(deferred[0], deferred.slice(1));
      }

      if (grey && op !== 'sync') {
        assert.deepEqual(renders, [rootChoice]);
        if (deferred.length > 1) {
          assert.equal(prior.edges.find(([lane]) => lane === rootChoice)?.[1], deferredMask,
            'entangled selection must be witnessed before render');
        }
      }
      assert.equal(reads.length, paused ? 0 : 1);
      if (!paused) step('read', { value: reads[0] });

      if (op === 'slice') {
        assert.deepEqual(publications, []);
        assert.equal(more, true);
        if (grey) {
          assert.equal(lanes.root, deferredMask);
          assert.equal(lanes.parent & deferredMask, deferredMask);
          assert.deepEqual(lanes.base.map(({ id }) => id), fixture.steps.slice(0, i).flatMap((s) => s.ids ?? []));
          assert.equal(lanes.base.reduce((mask, entry) => mask | entry.lane, 0), deferredMask);
        }
        paused = true;
        step('pause');
      } else {
        assert.equal(publications.length, 1);
        assert.equal(more, op === 'sync');
        if (grey && op === 'drain') {
          assert.deepEqual(commits, [rootChoice]);
          assert.equal(lanes.root, 0);
          assert.deepEqual(lanes.base, []);
        }
        paused = false;
        step('begin');
        step('finish');
        step('commit', { value: publications[0] });
        published = publications[0];
      }
    }
    assert.deepEqual(after, published);
    step('observe', { value: after });
    windows.push({ ...window, ...(grey ? { renders, commits } : {}) });
  }
  assert.deepEqual(published, fixture.steps.flatMap((s) => s.ids ?? []));
  return { steps, windows };
}

const serialize = (s) =>
  `[op |-> ${JSON.stringify(s.op)}, lane |-> ${JSON.stringify(s.lane)}, ` +
  `value |-> <<${s.value.join(',')}>>, extra |-> <<${s.extra.map((lane) => JSON.stringify(lane)).join(',')}>>]`;

export async function gradeConcurrentUpdates(variant, target = {}) {
  const { adapter, expectedVersion } = target instanceof URL ? { adapter: target } : target;
  return Promise.all(fixtures.map(async (fixture) => {
    const { source: build, mode, hostMode } = variant;
    const base = { id: `concurrent-updates/${fixture.id}/${build}/${mode}/${hostMode}`,
      sourceTag: 'DERIVED', level: 'MUST', ...variant };
    try {
      const { trace } = await run({
        ...variant, leaf: 'concurrent-updates', fixture,
        ...(expectedVersion !== undefined ? { expectedVersion } : {}),
      }, adapter);
      const { windows, steps } = project(fixture, trace, build === 'main');
      const observation = `---- MODULE UpdateObservation ----\nSteps == <<${steps.map(serialize).join(',')}>>\n====\n`;
      const result = await check({ source, config, workers: 1,
        loadModule: (name) => name === 'UpdateObservation' ? observation : modules[name] });
      assert(result.status === 'invariant-violation' && result.violation?.name === 'NeverAccepted',
        `trace did not reach its endpoint (${result.failure?.message ?? result.violation?.name ?? result.status})`);
      checkTraceCursor(result, { rows: steps.length, cursor: 'position' });
      return { ...base, status: 'PASS', observed: windows };
    } catch (error) {
      return { ...base, status: 'FAIL', finding: error.message };
    }
  }));
}
