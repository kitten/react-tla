import assert from 'node:assert/strict';
import {setImmediate} from 'node:timers/promises';
import {fileURLToPath} from 'node:url';
import {checkObservations} from '../../../src/models/replay/check-observations.mjs';
import {hydrationHost} from './hydration-host.mjs';

const [source, mode] = process.argv.slice(2);
const {window, project, render, h, useMemo, useSyncExternalStore, useLayoutEffect, hydrateRoot, flushSync} =
  hydrationHost(source, mode);

// @ref LLP 0447#b3
// The adapter's provisional dependency tracking starts in render. A committed
// subscribe can claim its own registration and release older abandoned ones.
async function observe(scenario, leak = false) {
  const server = Object.freeze({version: 0, label: 'one'});
  const transfer = JSON.parse(JSON.stringify(server));
  let client = Object.freeze({version: 0, label: scenario === 'equal' ? 'one' : 'three'});
  const container = window.document.querySelector('main');
  const trace = [{state: {scenario, phase: 'start'}}];
  const active = new Map(), committed = new Map(), attempts = [], commits = [], recoveries = [], notified = [];
  const log = (phase, state) => trace.push({state: {phase, ...structuredClone(state)}});
  const listeners = () => ({
    attempts, notified, active: [...active.keys()], committed: [...committed.keys()],
    provisional: [...active.keys()].filter(id => !committed.has(id)),
  });
  function Reader({serverSide}) {
    const subscribe = useMemo(() => {
      if (serverSide) return () => assert.fail('Subscribed on the server');
      const id = attempts.push(attempts.length + 1);
      active.set(id, null);
      return notify => {
        for (const [old, handler] of active) {
          if (old !== id && !handler && !leak) active.delete(old);
        }
        const deliver = () => {
          notified.push(id);
          notify();
        };
        active.set(id, deliver);
        committed.set(id, deliver);
        log('subscribed', listeners());
        return () => {
          assert(active.delete(id));
          assert(committed.delete(id));
        };
      };
    }, []);
    const local = serverSide ? server : client;
    const snapshot = useSyncExternalStore(subscribe,
      () => scenario === 'transfer' ? client : client.version,
      () => scenario === 'transfer' ? transfer : local.version);
    const label = scenario === 'transfer' ? snapshot.label : local.label;
    if (!serverSide && !committed.size) {
      const localVersion = scenario === 'transfer' ? snapshot.version : snapshot;
      log(attempts.length === 1 ? 'read' : 'retry', {localVersion, first: label, ...listeners()});
    }
    useLayoutEffect(() => {
      assert.equal(container.textContent, label);
      commits.push(container.textContent);
    });
    return h('span', null, label);
  }
  const {html, errors} = await render(h(Reader, {serverSide: true}));
  assert.deepEqual(errors, []);
  container.innerHTML = html;
  const original = container.firstChild;
  log('shell', {serverVersion: server.version, shell: original.textContent, initial: client.label});
  let app;
  flushSync(() => {
    app = hydrateRoot(container, h(Reader, {serverSide: false}), {
      onRecoverableError(error) {
        assert.match(error.message, /Hydration failed|#418\b/);
        recoveries.push(error);
      },
    });
  });
  for (let i = 0; i < 100 && (!committed.size || container.textContent !== client.label); i++) await setImmediate();
  assert.equal(committed.size, 1);
  log('ready', {commits, retained: container.firstChild === original, recovered: recoveries.length, ...listeners()});
  flushSync(() => {
    client = Object.freeze({version: 1, label: 'later'});
    for (const notify of committed.values()) notify();
  });
  log('updated', {commits, ...listeners()});
  flushSync(() => app.unmount());
  log('removed', listeners());
  return trace;
}

function complete(trace) {
  const retry = trace[0].state.scenario === 'split' ? ['retry'] : [];
  assert.deepEqual(trace.map(row => row.state.phase),
    ['start', 'shell', 'read', ...retry, 'subscribed', 'ready', 'updated', 'removed']);
}

try {
  const traces = [];
  for (const scenario of ['equal', 'split', 'transfer']) traces.push(await observe(scenario));
  const abandoned = await observe('split', true);
  for (const trace of [...traces, abandoned]) complete(trace);
  assert.throws(() => complete(traces[1].slice(0, -1)), assert.AssertionError);
  assert.throws(() => complete([...traces[0], traces[0].at(-1)]), assert.AssertionError);
  const falseReuse = structuredClone(traces[1]);
  falseReuse.find(row => row.state.phase === 'ready').state.retained = true;
  const skipped = structuredClone(traces[2]);
  skipped.find(row => row.state.phase === 'ready').state.commits = ['three'];
  const misdirected = structuredClone(traces[1]);
  misdirected.find(row => row.state.phase === 'updated').state.notified = [1];
  const stale = structuredClone(traces[0]);
  stale.at(-1).state.active = [1];
  checkObservations('l0/external-store/HydrationOwnership', traces, {
    rejects: [abandoned, falseReuse, skipped, stale, misdirected],
    libraries: ['public/contracts', 'public/environments', 'tree/l0/hydration'].map(p => fileURLToPath(new URL(p, project))),
  });
  console.log(JSON.stringify({source, mode, traces, abandoned}));
} finally {
  window.close();
}
