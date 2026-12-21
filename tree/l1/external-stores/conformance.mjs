import { checkStoreInputs, storeViews } from '../../l0/external-store/observations.mjs';
import assert from 'node:assert/strict';
import { cpSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { release } from '../../../harness/adapter/load-react.mjs';
import { run } from '../../../kit/replay/run.mjs';
import { checkModule } from '../../../src/checker/checker.mjs';
import { reachedTraceAcceptance, withScratch } from '../../../kit/host-replay.mjs';

const start = 'dispatch start';
const mount = start + ' r0 r1 accept publish layout subscribe';
const resume = 'start r0 r1 accept publish layout';
const sync = 'sync publish layout';
export const fixtures = [
  { id: 'mounted-preemption', input: 'mount slice bump flush',
    script: mount + ' ' + start + ' r0 write n0 n1 ' + sync + ' ' + resume,
    syncCommits: [false, true, false], scheduled: 2, reviews: 1, samples: [] },
  { id: 'first-mount-review', input: 'slice bump flush',
    script: start + ' r0 write r1 retry publish layout subscribe',
    syncCommits: [false], scheduled: 0, reviews: 1, samples: [[0, 1]] },
  { id: 'subscription-gap', input: 'mount-gap',
    script: start + ' r0 r1 accept publish layout write subscribe ' + sync,
    syncCommits: [false, true], scheduled: 2, reviews: 0, samples: [] },
  { id: 'unchanged-and-changed-notifications', input: 'mount notify bump',
    script: mount + ' write n0 n1 write n0 n1 ' + sync,
    syncCommits: [false, true], scheduled: 2, reviews: 0, samples: [] },
  { id: 'two-notifying-writes', input: 'mount slice bump bump flush',
    script: mount + ' ' + start + ' r0 write n0 n1 write n0 n1 ' + sync + ' ' + resume,
    syncCommits: [false, true, false], scheduled: 4, reviews: 1, samples: [] },
];

function project(fixture, trace) {
  const views = storeViews(trace);
  checkStoreInputs(fixture.input.split(' '), views);
  let cursor = 0;
  let version = 0;
  const take = op => {
    const event = views[cursor++];
    assert.equal(event?.op, op, 'host observation ' + cursor);
    return event;
  };
  const read = reader => {
    const event = take('read');
    assert.equal(event.reader, reader);
    assert.equal(event.version, version);
    assert.equal(event.value, version);
    return String(event.value);
  };
  const steps = [];
  for (const op of fixture.script.split(' ')) {
    const step = { op };
    switch (op) {
      case 'dispatch': case 'start': step.lane = 'deferred'; break;
      case 'write': {
        const event = take(op);
        assert.equal(event.notify, 1);
        version = event.version;
        step.value = String(version);
        break;
      }
      case 'r0': case 'r1':
        step.op = 'read';
        step.value = read(Number(op[1]));
        break;
      case 'retry': case 'sync':
        step.value = read(0);
        assert.equal(read(1), step.value);
        break;
      case 'publish': {
        const event = take(op);
        assert.equal(event.version, version);
        step.values = JSON.parse(event.values).map(String);
        assert.equal(step.values.length, 2);
        break;
      }
      case 'n0': case 'n1': {
        const event = take('notify');
        assert.deepEqual([event.key, event.reader, event.version], [0, Number(op[1]), version]);
        continue;
      }
      case 'subscribe':
        for (const reader of [0, 1]) {
          const event = take(op);
          assert.deepEqual([event.key, event.reader], [0, reader]);
        }
        break;
    }
    steps.push(step);
  }
  assert.equal(cursor, views.length, 'unconsumed host observations');
  return { steps, views };
}

function greyEvidence(fixture, trace, views) {
  const of = name => trace.filter(e => e.event === 'react:' + name);
  const commits = of('commit');
  const roots = of('root');
  const screens = views.filter(e => e.op === 'publish');
  assert.equal(commits.length, screens.length);
  assert.equal(roots.length, screens.length);
  assert.deepEqual(commits.map(e => e.lanes === 2), fixture.syncCommits);
  const renders = of('render-start');
  const work = commits.map(({ lanes, seq }, i) => {
    const render = renders.findLast(e => e.seq < seq);
    assert.ok((roots[i - 1]?.seq ?? -1) < render?.seq && render.lanes === lanes);
    assert.ok(seq < screens[i].seq && screens[i].seq < roots[i].seq);
    return { lanes, pending: roots[i].pendingLanes, forceSync: render.forceSync };
  });
  assert.equal(work.at(-1).pending, 0);
  if (work.length === 3) {
    assert.equal(work[1].pending, work[2].lanes, 'sync publication consumed the deferred lane');
    assert.equal(work[1].forceSync, true);
  }
  const syncRequests = of('update-scheduled').filter(e => e.lane === 2).length;
  const reviews = of('store-consistency');
  const samples = of('store-consistency-sample');
  assert.equal(syncRequests, fixture.scheduled);
  assert.equal(reviews.length, fixture.reviews);
  assert.deepEqual(samples.map(e => [e.before, e.current]), fixture.samples);
  if (samples.length) {
    const [, resumed, retried] = views.filter(e => e.op === 'read');
    assert.ok(resumed.seq < reviews[0].seq && reviews[0].seq < samples[0].seq &&
      samples[0].seq < retried.seq, 'failed review must precede the retry');
  }
  return { work, syncRequests, reviews: reviews.length, samples: fixture.samples };
}

const tla = value => Array.isArray(value) ? '<<' + value.map(tla).join(', ') + '>>'
  : typeof value === 'object' ? '[' + Object.entries(value).map(([k, v]) => k + ' |-> ' + tla(v)).join(', ') + ']'
    : JSON.stringify(value);

export function replay(steps) {
  return withScratch('rtla-store-work-', scratch => {
    for (const [name, file] of [
      ['ExternalStores', 'ExternalStores.tla'],
      ['ExternalStoresContract', 'ExternalStoresContract.tla'],
      ['StoreWorkBoundary', 'StoreWorkBoundary.tla'],
      ['ExternalStoreContract', '../../../public/contracts/ExternalStoreContract.tla'],
      ['RenderCommitContract', '../../../public/contracts/RenderCommitContract.tla'],
      ['ConcurrentUpdatesContract', '../concurrent-updates/ConcurrentUpdatesContract.tla'],
      ['TraceExternalStores', 'TraceExternalStores.tla'],
    ]) {
      writeFileSync(join(scratch, name + '.tla'), readFileSync(new URL(file, import.meta.url)));
    }
    cpSync(new URL('TraceExternalStores.trace.cfg', import.meta.url), join(scratch, 'Trace.cfg'));
    writeFileSync(join(scratch, 'StoreObservation.tla'),
      '---- MODULE StoreObservation ----\nSteps == ' + tla(steps) + '\n====\n');
    const result = checkModule('TraceExternalStores.tla', 'Trace.cfg', scratch);
    assert.ok(reachedTraceAcceptance(result, { rows: steps.length, cursorStart: 1 }), result.output);
  });
}

export async function gradeStoreWork(variant, target = {}) {
  const { adapter, expectedVersion } = target instanceof URL ? { adapter: target } : target;
  const rows = [];
  for (const fixture of fixtures) {
    const { source, mode, hostMode } = variant;
    const row = { id: ['external-stores', fixture.id, source, mode, hostMode].join('/'),
      sourceTag: 'DERIVED', level: 'MUST', ...variant };
    try {
      const { trace, version } = await run({
        ...variant, leaf: 'external-store',
        fixture: { steps: fixture.input.split(' ').map(op => ({ op })) },
        ...(expectedVersion !== undefined ? { expectedVersion } : {}),
      }, adapter);
      if (source === 'release') {
        assert.equal(version, expectedVersion ?? release.react);
        assert.ok(!trace.some(e => e.event.startsWith('react:')));
      }
      const { steps, views } = project(fixture, trace);
      const observed = {
        steps,
        ...(source === 'main' ? { internal: greyEvidence(fixture, trace, views) } : {}),
      };
      replay(steps);
      rows.push({ ...row, status: 'PASS', observed });
    } catch (error) {
      rows.push({ ...row, status: 'FAIL', finding: error.message });
    }
  }
  return rows;
}
