import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {setTimeout} from 'node:timers/promises';
import {check} from '../../../../scripts/model-check.mjs';
import {observeTextSync, tlaHostValue as tla} from '../../../../kit/host-replay.mjs';

const [source, mode] = process.argv.slice(2);
const read = file => readFileSync(new URL(file, import.meta.url), 'utf8').trim();
if (!source) {
  for (const build of ['main', 'release']) {
    for (const variant of ['development', 'production']) {
      process.stdout.write(observeTextSync(
        fileURLToPath(import.meta.url), [build, variant], variant, 20000));
    }
  }
} else {
  const published = createRequire(new URL('../../../../harness/package.json', import.meta.url));
  const require = source === 'main'
    ? createRequire(new URL('../../../../.react/source/build/node_modules/react/package.json', import.meta.url))
    : published;
  if (source === 'main') {
    for (const stamp of ['built', 'dom']) {
      assert.equal(read(`../../../../.react/${stamp}.sha`), read('../../../../react.sha'));
    }
  }
  assert.equal(process.env.NODE_ENV, mode);
  const {JSDOM} = published('jsdom');
  const {window} = new JSDOM();
  Object.assign(globalThis, {window, document: window.document});
  const {createElement: h, Suspense, useLayoutEffect} = require('react');
  const {hydrateRoot} = require('react-dom/client');
  const {flushSync} = require('react-dom');
  const {unstable_scheduleCallback: schedule, unstable_NormalPriority: normalPriority} = require('scheduler');

  async function observe(kinds, canHydrateSynchronously = false) {
    document.body.innerHTML = '<main><!--$--><button>target</button><!--/$--></main>';
    const container = document.querySelector('main');
    const button = document.querySelector('button');
    const native = new Map();
    const log = [];
    const nativeSeen = [];
    const operations = [];
    let release, shell = false, laidOut = false, ready = canHydrateSynchronously;
    const promise = new Promise(resolve => { release = resolve; });
    const record = event => log.push({id: event.nativeEvent.detail, kind: event.type,
      stage: native.get(event.nativeEvent.detail) === event.nativeEvent ? 'native' : 'replay'});
    function Child() {
      if (!ready) throw promise;
      return h('button', {onClick: record, onMouseOver: record, onMouseOut: record,
        onMouseMove: record}, 'target');
    }
    function Boundary() {
      useLayoutEffect(() => { laidOut = true; }, []);
      return h(Child);
    }
    function App() {
      useLayoutEffect(() => { shell = true; }, []);
      return h(Suspense, {fallback: null}, h(Boundary));
    }
    button.addEventListener('click', ev => nativeSeen.push(ev.detail));
    button.addEventListener('mouseover', ev => nativeSeen.push(ev.detail));
    const root = hydrateRoot(container, h(App), {
      onRecoverableError: error => { throw error; },
    });
    const send = (kind, syncSucceeds = false) => {
      const id = native.size + 1;
      const event = new window.MouseEvent(kind, {bubbles: true, detail: id});
      native.set(id, event);
      operations.push(`Receive(${tla(kind)}, ${tla(syncSucceeds)})`);
      button.dispatchEvent(event);
    };
    if (!canHydrateSynchronously) {
      for (let attempt = 0; !shell && attempt < 100; attempt++) await setTimeout(5);
      assert.ok(shell && !laidOut);
    } else {
      assert.ok(!shell && !laidOut, 'The fixture hydrated before the capture delivery');
    }
    for (const kind of kinds) send(kind, canHydrateSynchronously);
    if (!canHydrateSynchronously) {
      assert.deepEqual(log, []);
      assert.deepEqual(nativeSeen, []);
      ready = true;
      release();
      operations.push('Hydrate', 'Notify');
      for (let attempt = 0; !laidOut && attempt < 100; attempt++) await setTimeout(5);
      assert.ok(laidOut, 'Suspense boundary failed to hydrate');
      // Replay can run at commit or in a normal-priority callback. Give queued
      // work a turn even in cases where no replay is expected.
      await new Promise(resolve => schedule(normalPriority, resolve));
      if (kinds.at(-1) === 'mouseover') {
        operations.push('Replay');
      }
      send('click');
    } else {
      assert.ok(shell && laidOut, 'The capture delivery did not hydrate synchronously');
      assert.deepEqual(nativeSeen, [1]);
    }
    assert.equal(document.querySelector('button'), button);
    flushSync(() => root.unmount());
    return {operations, log};
  }
  async function accepts({operations, log}) {
    const config = read('DOMHydrationEvents.cfg').replace('SPECIFICATION Spec', 'SPECIFICATION TraceSpec')
      .replace(/^INVARIANTS .*$/m, 'INVARIANT NeverAccepted');
    const actions = operations.map((operation, index) => `[] cursor = ${index} -> ${operation}`);
    const first = actions.shift().replace('[]', 'CASE');
    const trace = `---- MODULE DOMHydrationEventReplay ----
EXTENDS DOMHydrationEvents
VARIABLE cursor
TraceInit == Init /\\ cursor = 0
TraceNext ==
  /\\ ${[first, ...actions, '[] OTHER -> FALSE'].join('\n     ')}
  /\\ cursor' = cursor + 1
TraceSpec == TraceInit /\\ [][TraceNext]_<<vars,cursor>>
NeverAccepted == ~(cursor = ${operations.length} /\\ log = ${tla(log)})
====
`;
    const result = await check({source: trace, config, loadModule: name =>
      ['DOMHydrationEvents', 'DOMHydrationEventContract'].includes(name) ? read(name + '.tla')
        : name === 'DOMHydration' ? read('../DOMHydration.tla') : undefined});
    if (result.status === 'success') return false;
    assert.equal(result.status, 'invariant-violation', JSON.stringify(result.failure));
    assert.equal(result.violation.name, 'NeverAccepted');
    return true;
  }
  const replay = await observe(['mouseover', 'mouseover']);
  const traces = [replay, await observe(['mouseover', 'mouseout']), await observe(['click', 'mousemove']),
    await observe(['click'], true)];
  for (const trace of traces) assert.ok(await accepts(trace), JSON.stringify(trace));
  const [first, ...rest] = replay.log;
  assert.equal(first.stage, 'replay');
  assert.equal(await accepts({...replay, log: [{...first, id: 1}, ...rest]}), false);
  console.log(`PASS ${source}/${mode}: four hydration traces and stale replay control`);
}
