import assert from 'node:assert/strict';
import { test } from 'vitest';
import { replay } from '../../../kit/replay/explore.mjs';
import { transitionPositions } from '../../../harness/adapter/transition-counter.mjs';
import { expectAbsent, expectWitness, traceVerifier } from './verify.mjs';

// The yield takes label 3 but no queue ID.
const sequence = ['transition-a', 'transition-b', 'yield', 'urgent'];
const inputs = [0, 9].map(position => ({ position, sequence }));

function publications(events) {
  const labels = new Map();
  const words = [];
  const phases = [];
  for (const row of events) {
    switch (row.event) {
      case 'host:queue-request':
        assert.equal(row.id, labels.size + 1);
        labels.set(String(row.label), row.id);
        break;
      case 'host:commit-start':
      case 'host:commit-end':
        phases.push(row.event);
        break;
      case 'host:commit-phase':
        phases.push(row.phase);
        break;
      case 'host:queue-publication':
        assert.deepEqual(phases.splice(0), ['host:commit-start', 'prepare', 'mutation', 'reset', 'host:commit-end']);
        words.push([...row.value].map(label => {
          assert.ok(labels.has(label));
          return labels.get(label);
        }));
        break;
    }
  }
  assert.deepEqual([...labels.keys()], ['1', '2', '4']);
  assert.deepEqual(phases, []);
  assert.deepEqual(words.shift(), []);
  assert.equal(events.at(-1).event, 'host:queue-drain');
  assert.equal(events.at(-1).value, '124');
  return words;
}

function project({ events, position }) {
  const rows = events.slice(events.findIndex(row => row.event === 'host:queue-request'));
  const reads = rows.filter(row => row.event === 'react:queue-render');
  const a = 256 << position;
  const b = 256 << ((position + 1) % transitionPositions);
  const lanes = [a, b];
  const rank = lane => {
    if (lane === 2) return 'sync';
    assert.ok(lane === a || lane === b);
    return lane === a ? 'd' : 'linked';
  };
  const queued = lanes.map((lane, i) => [i + 1, lane]);
  assert.deepEqual(reads.map(r => JSON.parse(r.queued).map(([id, lane]) => [id, lane])),
    [queued, [...queued, [3, 2]], [...queued, [3, 0]]]);
  assert.deepEqual(reads.map(r => r.classes), [a | b, 2, a | b], 'effective hook lanes');
  assert.deepEqual(rows.filter(r => r.event === 'react:root').map(r => r.pendingLanes), [a | b, 0]);

  const turns = [];
  let active;
  for (const row of rows) {
    if (row.event === 'host:queue-request') turns.push(['schedule', rank([...lanes, 2][row.id - 1])]);
    if (row.event === 'react:render-start') {
      if (active) turns.push(['cancel', active]);
      active = rank(row.lanes);
      turns.push(['start', active]);
    }
    if (row.event === 'host:queue-yield' && active) turns.push(['yield', active]);
    if (row.event === 'react:commit') {
      assert.equal(rank(row.lanes), active);
      turns.push(['finish', active]);
      active = undefined;
    }
  }
  assert.equal(active, undefined);
  return [turns, publications(events)];
}

test('ordinary and wrapped task leadership match linked joint queue histories', async () => {
  const config = { mode: 'development', hostMode: 'mutation' };
  const projections = new Map();
  for await (const trace of replay({ source: 'main', ...config }, inputs)) {
    projections.set(trace.position, project(trace));
  }
  assert.equal(projections.size, 2);
  for await (const trace of replay({ source: 'release', ...config }, inputs)) {
    const [turns, words] = projections.get(trace.position);
    assert.deepEqual(publications(trace.events), words);
    assert.deepEqual(words, [[3], [1, 2, 3]]);
    const wrap = trace.position === 9;
    const verify = traceVerifier('composition-queue/QueueComposition', 'LinkedRuntimeTrace',
      'CONSTANT Linked = TRUE' + (wrap ? '\nCONSTANT FirstLane <- WrappedFirstLane' : ''));
    expectWitness(verify([turns, words], true));
    if (wrap) {
      const wrongRoot = structuredClone(turns);
      for (const turn of wrongRoot) {
        if (['start', 'yield', 'cancel'].includes(turn[0])) turn[1] = 'd';
        if (turn[0] === 'cancel') break;
      }
      expectAbsent(verify([wrongRoot, words], true));
      expectAbsent(verify([turns, [[1, 2], words[1]]], true));
    }
    projections.delete(trace.position);
  }
  assert.equal(projections.size, 0);
}, 30_000);
