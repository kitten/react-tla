import assert from 'node:assert/strict';
import {checkTraceCursor} from '../../../kit/replay-validation.mjs';
import {readFileSync} from 'node:fs';
import {tlaTraceValue} from '../../../kit/host-replay.mjs';
import {check} from '../../../src/models/engine/model-check.mjs';
import {classHost} from '../../../harness/adapter/class-host.mjs';
import {assertPinnedReactHead} from '../../../src/models/replay/check-observations.mjs';

const [source, mode] = process.argv.slice(2);
assert(['main', 'release'].includes(source));
assert(['development', 'production'].includes(mode));
assert.equal(process.env.NODE_ENV, mode);
if (source === 'main') assertPinnedReactHead();

// @ref LLP 0444#b1
async function capture(schedule) {
  const {react, scheduler, host, root, reconciler, flush, sync} = classHost({
    source, mode, hostMode: 'mutation', instrumentMain: false,
  });
  const h = react.createElement;
  const events = [];
  const listeners = new Set();
  let version = 'v0', selected = 'server';
  function write() {
    version = 'v1';
    selected = 'client';
    events.push(['write', listeners.size]);
  }
  function subscribe(cb) {
    listeners.add(cb);
    events.push(['subscribe', listeners.size]);
    return () => {
      assert(listeners.delete(cb));
      events.push(['unsubscribe', listeners.size]);
    };
  }
  function snapshot() {
    events.push(['getter', version]);
    return version;
  }
  const Reader = react.memo(function Reader() {
    const text = selected;
    if (schedule === 'split') write();
    const sample = react.useSyncExternalStore(subscribe, snapshot);
    events.push(['read', sample]);
    scheduler.log('reader');
    react.useLayoutEffect(() => {
      if (schedule === 'gap') write();
    }, []);
    return h('label', {text});
  });
  function Writer({armed}) {
    if (armed && version === 'v0') {
      write();
      queueMicrotask(() => {
        events.push(['notify', listeners.size]);
        for (const notify of listeners) notify();
      });
    }
    return null;
  }
  function render(armed) {
    reconciler.updateContainer([h(Reader, {key: 'r'}), h(Writer, {key: 'w', armed})], root, null, null);
  }
  host.setCommitObserver(stage => {
    if (stage === 'publish' && host.container.children.length) {
      events.push(['publish', host.container.children[0].props.text]);
    }
  });
  if (schedule === 'review') {
    react.startTransition(() => render(false));
    host.drainMicrotasks();
    scheduler.unstable_flushNumberOfYields(1);
    assert.deepEqual(scheduler.unstable_clearLog(), ['reader']);
    write();
  } else {
    sync(() => render(false));
  }
  flush();
  if (schedule === 'deferred') {
    sync(() => render(true));
    flush();
    assert.equal(host.container.children[0].props.text, 'server');
    assert.equal(events.some(([kind]) => kind === 'notify'), false);
    await Promise.resolve();
    flush();
  }
  assert.equal(host.container.children[0].props.text, schedule === 'split' ? 'server' : 'client');
  sync(() => reconciler.updateContainer(null, root, null, null));
  flush();
  assert.equal(listeners.size, 0);
  return events;
}

function offers(schedule, events) {
  const word = [];
  let i = 0;
  function take(kind) {
    const entry = events[i++];
    assert.equal(entry?.[0], kind, '0444#b1 ' + schedule + ' event ' + i);
    return entry[1];
  }
  function read(kind) {
    const current = take('getter');
    if (mode === 'development') assert.equal(take('getter'), current);
    word.push([kind, current, take('read')]);
  }
  function publish(first, requested) {
    word.push(['Publish', take('publish')]);
    if (first && schedule === 'gap') assert.equal(take('write'), 0);
    if (first) assert.equal(take('subscribe'), 1);
    word.push(['Listen', 'first', 'none', first ? 'first' : 'none']);
    word.push(['Refresh', take('getter'), requested]);
  }
  if (schedule === 'split') {
    assert.equal(take('write'), 0);
  } else if (schedule === 'review') {
    read('Read');
    assert.equal(take('write'), 0);
    word.push(['Review', take('getter'), true]);
  } else {
    read('ReadSync');
    publish(true, schedule === 'gap');
    if (schedule === 'deferred') {
      assert.equal(take('write'), 1);
      assert.equal(take('notify'), 1);
      word.push(['Notify', take('getter'), true]);
    }
  }
  // A second render with a matching getter supplies the positive
  // witness for the retry or request in these three isolated schedules.
  read('ReadSync');
  publish(schedule === 'review' || schedule === 'split', false);
  assert.equal(take('unsubscribe'), 0);
  word.push(['Detach', 'first']);
  assert.equal(i, events.length);
  return word;
}

const modules = {
  ExternalStoreContract: readFileSync(new URL('../../../public/contracts/ExternalStoreContract.tla', import.meta.url), 'utf8'),
  ExternalStoreEnvironment: readFileSync(new URL('../../../public/environments/ExternalStoreEnvironment.tla', import.meta.url), 'utf8'),
};

// @ref LLP 0444#b2
async function accepts(word) {
  const clauses = word.map(([name, ...args], i) =>
    '  \\/ /\\ cursor = ' + i + ' /\\ Env!' + name + '(' + args.map(tlaTraceValue).join(', ') + ')');
  const result = await check({
    source: String.raw`---- MODULE StoreReplay ----
EXTENDS Naturals
VARIABLES observation, subscription, sampled, installed, phase, retryNeeded, cursor
Project(token) == IF token = "v0" THEN "server" ELSE "client"
Env == INSTANCE ExternalStoreEnvironment WITH Snapshots <- {"v0","v1"}, Subscriptions <- {"first"}
Init == Env!Init /\ cursor = 0
Choose ==
${clauses.join('\n')}
Next == Choose /\ cursor' = cursor + 1
NeverAccepted == cursor < ${word.length}
====`,
    config: 'INIT Init\nNEXT Next\nINVARIANT NeverAccepted\nCHECK_DEADLOCK FALSE',
    loadModule: name => modules[name],
  });
  if (result.status === 'success') return false;
  checkTraceCursor(result, { rows: word.length, start: 0 });
  return true;
}

const reports = {};
for (const schedule of ['review', 'gap', 'deferred']) {
  const events = await capture(schedule);
  const word = offers(schedule, events);
  assert(await accepts(word), '0444#b1 rejected ' + schedule);
  const lost = structuredClone(word);
  const edge = {review: 'Review', gap: 'Refresh', deferred: 'Notify'}[schedule];
  lost.find(([name]) => name === edge)[2] = false;
  assert(!await accepts(lost), '0444#b1 accepted a missed request in ' + schedule);
  const stale = structuredClone(word);
  stale.findLast(([name]) => name === 'Publish')[1] = 'server';
  assert(!await accepts(stale), '0444#b2 accepted stale text in ' + schedule);
  reports[schedule] = {events, word};
}
const split = await capture('split');
const bad = offers('split', split);
assert(!await accepts(bad), '0444#b2 accepted a real split read');
reports.split = {events: split, word: bad, rejected: true};
console.log(JSON.stringify(reports));
