import assert from 'node:assert/strict';
import {setImmediate} from 'node:timers/promises';
import {fileURLToPath} from 'node:url';
import {checkObservations} from '../../../scripts/model/check-observations.mjs';
import {hydrationHost} from './hydration-host.mjs';

const [source, mode] = process.argv.slice(2);
const {window, project, render, h, useSyncExternalStore, useLayoutEffect, hydrateRoot, flushSync} =
  hydrationHost(source, mode);

async function observe(scenario) {
  const container = window.document.querySelector('main');
  const failure = new Error('server getter failed');
  const origin = Object.freeze({version: 0, value: 'one'});
  const transferred = Object.freeze(JSON.parse(JSON.stringify(origin)));
  let client = Object.freeze({version: 0, value: scenario === 'equal' ? 'one' : 'three'});
  const separate = scenario === 'separate';
  const split = scenario === 'split';
  let hydrating = false, hydrationText = 'none';
  let serverReads = 0, clientRead = false, subscriptions = 0, cleanups = 0;
  const commits = [], listeners = new Set(), recovered = [];
  const subscribe = callback => {
    subscriptions++;
    listeners.add(callback);
    return () => {
      cleanups++;
      assert(listeners.delete(callback));
    };
  };
  const get = () => {
    clientRead = true;
    if (separate) return client;
    return split ? client.version : client.value;
  };
  const server = scenario === 'missing' ? undefined : () => {
    serverReads++;
    if (scenario === 'throw') throw failure;
    if (separate) return hydrating ? transferred : origin;
    if (split) return (hydrating ? client : origin).version;
    return hydrating && scenario === 'mismatch' ? 'two' : origin.value;
  };
  function App({store}) {
    const selected = store().value;
    const snapshot = useSyncExternalStore(subscribe, get, server);
    const value = split ? selected : separate ? snapshot.value : snapshot;
    if (split) assert.equal(snapshot, store().version);
    if (hydrating && !clientRead && hydrationText === 'none') hydrationText = value;
    useLayoutEffect(() => {
      assert.equal(container.textContent, value);
      if (!commits.length) assert.equal(subscriptions, 0);
      commits.push(value);
    });
    return h('span', null, value);
  }
  const trace = [{state: {scenario, mode: mode === 'development' ? 'dev' : 'prod'}}];
  function record(phase, extra = {}) {
    trace.push({state: {phase, serverReads, clientRead, subscriptions, cleanups, commits: [...commits], ...extra}});
  }
  const {html, error, errors} = await render(h(App, {store: () => origin}));
  assert.equal(errors.length, error ? 1 : 0);
  if (error) {
    assert.equal(error, errors[0]);
    if (error !== failure) assert.match(error.message, /Missing getServerSnapshot/);
  }
  // Erroring Fizz requests produce no shell. Exercise hydration separately
  // against an existing span with the successful control's server text.
  container.innerHTML = html ?? '<span>one</span>';
  const original = container.firstChild;
  assert.equal(original.nodeName, 'SPAN');
  record('fizz', {shell: error ? (error === failure ? 'throw' : 'missing') : original.textContent});
  serverReads = 0;
  hydrating = true;
  let root;
  flushSync(() => {
    root = hydrateRoot(container, h(App, {store: () => client}), {onRecoverableError: e => recovered.push(e)});
  });
  for (let tick = 0; tick < 100 && (!listeners.size || container.textContent !== client.value); tick++) {
    await setImmediate();
  }
  assert.equal(container.textContent, client.value);
  assert.equal(listeners.size, 1);
  assert(recovered.length <= 1);
  let recovery = 'none';
  if (recovered.length) {
    const {cause, message} = recovered[0];
    if (cause === failure) recovery = 'throw';
    else if (cause) {
      assert.match(cause.message, /Missing getServerSnapshot|#407\b/);
      recovery = 'missing';
    } else {
      assert.match(message, /Hydration failed|#418\b/);
      recovery = 'mismatch';
    }
  }
  record('hydrated', {hydrationText, retained: original === container.firstChild, recovery});
  client = Object.freeze({version: 1, value: 'four'});
  flushSync(() => { for (const notify of listeners) notify(); });
  record('notified');
  flushSync(() => root.unmount());
  assert.equal(listeners.size, 0);
  record('removed');
  return trace;
}

try {
  const traces = [];
  for (const scenario of ['equal', 'changed', 'missing', 'throw', 'mismatch', 'separate', 'split']) {
    traces.push(await observe(scenario));
  }
  const bad = structuredClone(traces[1]);
  bad[2].state.commits = ['three'];
  const split = structuredClone(traces[6]);
  split[2].state.retained = true;
  const separate = structuredClone(traces[5]);
  separate[2].state.commits = ['three'];
  checkObservations('l0/external-store/ServerSnapshot', traces, {
    rejects: [bad, separate, split],
    libraries: [fileURLToPath(new URL('../../../public/contracts', import.meta.url))],
  });
  console.log(JSON.stringify({source, mode, traces}));
} finally {
  window.close();
}
