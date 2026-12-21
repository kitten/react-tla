import { stepWindows } from '../../../kit/replay-validation.mjs';
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { release } from '../../../harness/adapter/load-react.mjs';
import { run } from '../../../kit/replay/run.mjs';
import { checkModule } from '../../../src/checker/checker.mjs';
import { reachedTraceAcceptance, stageModelFiles, withScratch } from '../../../kit/host-replay.mjs';

export const cases = [
  { id: 'resume-through-stable-provider', topology: 'foreign' },
  { id: 'preempt-and-rebase-same-provider', topology: 'foreign', urgent: 1 },
  { id: 'preempt-with-foreign-provider', topology: 'foreign', urgent: 2 },
  { id: 'preempt-with-shadowing-provider', topology: 'shadow', urgent: 2 },
];

export function fixture({ topology, urgent }) {
  return [
    { op: 'mount', topology }, { op: 'defer', provider: 1, version: 1 }, { op: 'slice' },
    ...(urgent ? [{ op: 'sync', provider: urgent, version: 2 }] : []), { op: 'drain' },
  ];
}

export function project(test, inputs, events) {
  const windows = stepWindows(inputs, events, 'view');
  const steps = [];
  const add = (op, fields = {}) => steps.push({ op, ...fields });
  let prior;
  for (const [i, { op, topology, provider, version }] of inputs.entries()) {
    const batch = windows[i];
    const view = batch.at(-1);
    assert.equal(view.data.pending, !['mount', 'drain'].includes(op));
    const publications = batch.filter(e => e.op === 'publish');
    const reads = batch.filter(e => e.op === 'read').map(e => e.data);
    if (op === 'mount') {
      add('arrange', { topology });
      add('mount');
    } else if (op === 'defer' || op === 'sync') {
      const lane = op === 'defer' ? 'deferred' : 'sync';
      add('offer', { lane, provider, version });
      if (op === 'sync') {
        add('abort');
        add('capture', { lane });
        add('admit');
      }
    } else if (op === 'slice') {
      assert.deepEqual(reads, [{ id: 1, version: 1 }]);
      add('capture', { lane: 'deferred' });
    } else if (op === 'drain') {
      if (test.urgent) add('capture', { lane: 'deferred' });
      add('admit');
    }

    const changes = ['mount', 'sync'].includes(op) || (op === 'drain' && test.urgent !== 1);
    assert.equal(publications.length, Number(changes));
    assert.deepEqual(batch.slice(1, -1).map(e => e.op),
      [...reads.map(() => 'read'), ...publications.map(() => 'publish')]);
    if (changes) {
      const { readings } = publications[0].data;
      const seen = new Set();
      for (const { id, version } of reads) {
        assert.ok(Number.isInteger(id) && id >= 1 && id <= readings.length && !seen.has(id));
        assert.equal(version, readings[id - 1], 'Reader disagrees with the published version');
        seen.add(id);
      }
      for (const [index, value] of readings.entries()) {
        const resumed = op === 'drain' && !test.urgent && index === 0;
        if (resumed) assert.ok(!seen.has(1) && value === 1, 'Resume must retain the sliced read');
        else if (prior?.readings[index] !== value) assert.ok(seen.has(index + 1), 'Missing changed reader');
      }
      add('publish', publications[0].data);
      add('layout');
      prior = publications[0].data;
    } else if (op !== 'slice') {
      assert.deepEqual(reads, []);
    }
    if (!changes && op === 'drain') {
      // The rebased same-provider commit can acknowledge work without touching the host.
      add('publish', prior);
      add('layout');
    }
    assert.deepEqual(view.data.snapshot, prior);
    add('view', view.data.snapshot);
  }
  return steps;
}

function grey(test, trace, events) {
  const of = name => trace.filter(e => e.event === 'react:' + name);
  const commits = of('commit');
  const roots = of('root');
  const renders = of('render-start');
  const starts = events.filter(e => e.op === 'start');
  const views = events.filter(e => e.op === 'view');
  const within = (e, i) => starts[i].seq < e.seq && e.seq < views[i].seq;
  assert.equal(commits.length, test.urgent ? 3 : 2);
  assert.equal(roots.length, commits.length);
  const slice = renders.find(e => within(e, 2));
  assert.ok(slice && !slice.forceSync && slice.lanes !== commits[0].lanes);
  const read = events.find(e => e.step === 3 && e.op === 'read');
  assert.ok(slice.seq < read.seq && commits.every(e => !within(e, 2)));
  const last = commits.length - 1;
  assert.ok(within(commits[0], 0) && within(commits[last], starts.length - 1));
  assert.equal(commits[last].lanes, slice.lanes);
  assert.equal(roots[last].pendingLanes, 0);
  if (test.urgent) {
    const sync = renders.find(e => within(e, 3));
    const retry = renders.find(e => within(e, 4));
    assert.ok(sync?.forceSync && sync.lanes === commits[0].lanes && sync.seq < commits[1].seq);
    assert.ok(within(commits[1], 3) && commits[1].lanes === sync.lanes);
    assert.equal(roots[1].pendingLanes, slice.lanes);
    assert.ok(retry && retry.lanes === slice.lanes && retry.seq < commits[2].seq);
  }
  return {
    sliceLane: slice.lanes,
    commits: commits.map((e, i) => {
      const publication = events.find(p => p.op === 'publish' && e.seq < p.seq && p.seq < roots[i].seq);
      assert.ok(e.seq < roots[i].seq);
      assert.equal(Boolean(publication), !(test.urgent === 1 && i === last));
      return { lanes: e.lanes, pending: roots[i].pendingLanes, hostPublication: Boolean(publication) };
    }),
  };
}

const tla = value => Array.isArray(value) ? '<<' + value.map(tla).join(', ') + '>>'
  : typeof value === 'object' ? '[' + Object.entries(value).map(([k, v]) => k + ' |-> ' + tla(v)).join(', ') + ']'
  : JSON.stringify(value);

export function replay(steps) {
  return withScratch('rtla-context-propagation-', scratch => {
    stageModelFiles(scratch, import.meta.url, ['ContextPropagation.tla', 'ContextPropagationContract.tla',
      'ContextPropagationBoundary.tla', '../../l0/context/ContextContract.tla',
      '../concurrent-updates/ConcurrentUpdatesContract.tla', '../../../public/contracts/RenderCommitContract.tla',
      'TraceContextPropagation.tla', 'TraceContextPropagation.trace.cfg']);
    writeFileSync(join(scratch, 'ContextPropagationObservation.tla'),
      '---- MODULE ContextPropagationObservation ----\nSteps == ' + tla(steps) + '\n====\n');
    const result = checkModule('TraceContextPropagation.tla', 'TraceContextPropagation.trace.cfg', scratch);
    assert.ok(reachedTraceAcceptance(result, { rows: steps.length, cursorStart: 1 }), result.output);
  });
}

export async function gradeContextPropagation(variant, target = {}) {
  const { adapter, expectedVersion } = target instanceof URL ? { adapter: target } : target;
  return Promise.all(cases.map(async test => {
    const { source, mode, hostMode } = variant;
    const row = { id: ['context-propagation', test.id, source, mode, hostMode].join('/'),
      sourceTag: 'DERIVED', level: 'MUST', ...variant };
    try {
      const inputs = fixture(test);
      const { trace, version } = await run({
        ...variant, leaf: 'context-propagation', fixture: { steps: inputs },
        ...(expectedVersion !== undefined ? { expectedVersion } : {}),
      }, adapter);
      if (source === 'release') {
        assert.equal(version, expectedVersion ?? release.react);
        assert.ok(!trace.some(e => e.event.startsWith('react:')));
      }
      const events = trace.filter(e => e.event === 'host:context-propagation')
        .map(({ data, seq, step, op }) => ({ seq, step, op, data: JSON.parse(data) }));
      const steps = project(test, inputs, events);
      const internal = source === 'main' ? grey(test, trace, events) : undefined;
      replay(steps);
      return { ...row, status: 'PASS', observed: { steps, ...(internal ? { internal } : {}) } };
    } catch (error) {
      return { ...row, status: 'FAIL', finding: error.message };
    }
  }));
}
