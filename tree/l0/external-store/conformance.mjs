import { checkStoreInputs, checkStoreReview, storeViews } from './observations.mjs';
import assert from 'node:assert/strict';
import { cpSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { release } from '../../../harness/adapter/load-react.mjs';
import { run } from '../../../kit/replay/run.mjs';
import { checkModule } from '../../../src/checker/checker.mjs';
import { fixtures } from './drive.mjs';
import { completedModelCheck, withScratch } from '../../../kit/host-replay.mjs';

const name = 'external-store';
const same = (actual, expected, message) => assert.deepEqual(actual, expected, message);

function tla(value) {
  if (Array.isArray(value)) return '{' + value.map(tla).join(', ') + '}';
  if (typeof value === 'boolean') return value ? 'TRUE' : 'FALSE';
  if (typeof value === 'object') return '[' +
    Object.entries(value).map(([key, entry]) => `${key} |-> ${tla(entry)}`).join(', ') + ']';
  return JSON.stringify(typeof value === 'number' ? String(value) : value);
}

export function checkObservations(observations) {
  return withScratch('rtla-store-', scratch => {
    cpSync(new URL('../../../public/contracts/ExternalStoreContract.tla', import.meta.url), join(scratch, 'ExternalStoreContract.tla'));
    writeFileSync(join(scratch, 'Replay.tla'), [
      '---- MODULE Replay ----',
      'EXTENDS ExternalStoreContract',
      'ReplayNext == UNCHANGED observation',
      `Agrees == observation.kind = "idle" => \\A e \\in ${tla(observations)} : Allows(e)`,
      '====', '',
    ].join('\n'));
    writeFileSync(join(scratch, 'Replay.cfg'),
      'CONSTANTS Snapshots = {} Subscriptions = {}\nINIT Init\nNEXT ReplayNext\nINVARIANT Agrees\nCHECK_DEADLOCK FALSE\n');
    const { status, output } = checkModule('Replay.tla', 'Replay.cfg', scratch);
    if (!completedModelCheck({ status, output })) throw new Error(`Store replay failed:\n${output}`);
  });
}

function project(fixture, trace, grey) {
  const views = storeViews(trace);
  const of = op => views.filter(view => view.op === op);
  const reads = of('read');
  const publications = of('publish');
  const screens = publications.map(p => JSON.parse(p.values));
  const writes = of('write');
  const listeners = views.filter(v => v.op === 'subscribe' || v.op === 'unsubscribe' || v.op === 'notify');
  const checks = trace.filter(v => v.event === 'react:store-snapshot-check').map(v => v.value);
  const reviews = trace.filter(v => v.event === 'react:store-consistency').length;
  const samples = trace.filter(v => v.event === 'react:store-consistency-sample')
    .map(({ before, current }) => ({ before, current }));
  const sync = trace.filter(v => v.event === 'react:update-scheduled' && v.lane === 2).length;
  const observations = reads.map(({ version, value }) => ({ kind: 'read', current: version, returned: value }));
  const pair = (op, key, version) => [0, 1].map(reader => [op, reader, key, version]);
  const listenerLog = listeners.map(({ op, reader, key, version }) => [op, reader, key, version]);
  const key = n => String(n);
  const none = 'none';
  const listen = (before, desired, step) => {
    for (const reader of [0, 1]) {
      const at = op => listeners.find(v => v.op === op && v.step === step && v.reader === reader);
      const removed = at('unsubscribe');
      const added = at('subscribe');
      observations.push({kind: 'listen', before, desired,
        removed: removed ? key(removed.key) : none, added: added ? key(added.key) : none});
    }
  };
  const request = (kind, before, current, requested) => observations.push({ kind, before, current, requested });
  const review = (offered, retry) => observations.push({ kind: 'review', samples: offered, retry });
  let internal;

  switch (fixture.id) {
    case 'subscription-lifecycle':
      same(screens, [[0, 0], [1, 1], [1, 1], [2, 2], []], 'Publication after notification or subscription change');
      same(listenerLog, [
        ...pair('subscribe', 0), ...pair('notify', 0, 0), ...pair('notify', 0, 1),
        ...pair('unsubscribe', 0), ...pair('subscribe', 1), ...pair('notify', 1, 2), ...pair('unsubscribe', 1),
      ], 'Subscription cleanup, replacement and notification order');
      listen(none, '0', 'mount');
      listen('0', '1', 'replace');
      listen('1', none, 'unmount');
      same(reads.filter(r => r.step === 'notify').length, 0, 'Unchanged snapshot scheduled a render');
      for (const { version } of of('notify')) request('notify', Math.max(0, version - 1), version,
        reads.some(r => r.step === (version === 0 ? 'notify' : 'bump') && r.version === version));
      internal = { checks: [0,0,0,0,0,0,1,1,1,1,1,1,2,2], reviews: 0, samples: [], sync: 4 };
      break;
    case 'notification-between-readers':
      same(writes.map(w => [w.version, w.notify]), [[1, 1]]);
      same(listenerLog, [...pair('subscribe', 0), ...pair('notify', 0, 1)]);
      listen(none, '0', 'mount');
      same(screens[0], [0, 0]);
      assert.ok(screens.length > 1 && screens.slice(1).every(s => s.length === 2 && s.every(v => v === 1)),
        'A notifying write must not publish stale or mixed readers in this replay');
      request('notify', 0, 1, reads.some(r => r.step === 'flush' && r.value === 1));
      internal = { checks: [0,0,0,0,1,1], reviews: 1, samples: [], sync: 2 };
      break;
    case 'silent-between-readers-r001':
      same(writes.map(w => [w.version, w.notify]), [[1, 0]]);
      same(listenerLog, pair('subscribe', 0));
      same(screens, [[0, 0], [0, 1]], 'R-001 witness');
      review([{ before: 1, current: 1 }], false);
      internal = { checks: [0,0,1], reviews: 1, samples: [{ before: 1, current: 1 }], sync: 0 };
      break;
    case 'validate-new-readers': {
      same(writes.map(w => [w.version, w.notify]), [[1, 0]]);
      same(listenerLog, pair('subscribe', 0));
      const beforePublish = reads.filter(r => r.seq < publications[0]?.seq);
      same(beforePublish.slice(0, 2).map(r => [r.reader, r.value]), [[0, 0], [1, 1]],
        'Fixture must complete a mixed first attempt before review');
      const retry = beforePublish.slice(2).some(r => r.reader === 0);
      review([{ before: beforePublish[0].value, current: writes[0].version }], retry);
      same(screens, [[1, 1]], 'Consistency review failed to discard the stale first attempt');
      internal = { checks: [1,1], reviews: 1, samples: [{ before: 0, current: 1 }], sync: 0 };
      break;
    }
    case 'repair-before-subscribe':
      same(listenerLog, pair('subscribe', 0));
      same(writes.map(w => [w.version, w.notify]), [[1, 1]]);
      assert.ok(publications[0].seq < writes[0].seq && writes[0].seq < listeners[0].seq);
      same(screens, [[0, 0], [1, 1]], 'Unobserved write before subscription was not repaired');
      request('refresh', screens[0][0], writes[0].version, screens.length > 1);
      internal = { checks: [0,0,1,1], reviews: 0, samples: [], sync: 2 };
      break;
    default: throw new Error(`Missing store projection for ${fixture.id}`);
  }
  if (grey) {
    same({ checks, reviews, samples, sync }, internal, 'Pinned internal store checks or sync requests differed');
    // Review can stop at the first mismatch. Every comparison it did make is reported.
    if (reviews > 0) {
      const retry = fixture.id === 'validate-new-readers';
      checkStoreReview(trace, views, retry);
      review(samples, retry);
    }
  } else {
    assert.ok(!trace.some(v => v.event.startsWith('react:')), 'Release must use only public observations');
  }
  checkStoreInputs(fixture.steps.map(step => step.op), views);
  checkObservations(observations);
  return {
    reads: reads.map(({ step, reader, value, revision }) => [step, reader, value, revision]),
    publications: screens,
    listeners: listeners.map(({ op, reader, key, version }) => version === undefined
      ? [op, reader, key] : [op, reader, key, version]),
    writes: writes.map(({ step, version, notify }) => [step, version, notify]),
    ...(grey ? { internal: { checks, reviews, samples, sync } } : {}),
  };
}

export async function gradeExternalStore(variant, fixture, mutatedBundle, target = {}) {
  const { adapter, expectedVersion } = target instanceof URL ? { adapter: target } : target;
  const row = { id: `${name}/${fixture.id}/${variant.source}/${variant.mode}/${variant.hostMode}`,
    ...variant, sourceTag: 'DERIVED', level: 'MUST' };
  try {
    const { trace, version } = await run({
      ...variant, leaf: name, fixture, mutatedBundle,
      ...(expectedVersion !== undefined ? { expectedVersion } : {}),
    }, adapter);
    if (variant.source === 'release') same(version, expectedVersion ?? release.react, 'Loaded React release');
    return { ...row, status: 'PASS', observed: project(fixture, trace, variant.source === 'main'),
      ...(fixture.id === 'silent-between-readers-r001' ? { ruling: 'R-001' } : {}) };
  } catch (error) {
    return { ...row, status: 'FAIL', finding: error.message };
  }
}

export async function gradeExternalStores(variant, target) {
  const rows = [];
  for (const fixture of fixtures) rows.push(await gradeExternalStore(variant, fixture, undefined, target));
  return rows;
}
