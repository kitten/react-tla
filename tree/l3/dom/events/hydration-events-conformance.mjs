import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {setTimeout} from 'node:timers/promises';
import {check} from '../../../../scripts/model-check.mjs';
import {tla} from '../conformance.mjs';

const [source, mode] = process.argv.slice(2);
const read = file => readFileSync(new URL(file, import.meta.url), 'utf8').trim();
if (!source) {
  for (const build of ['main', 'release']) {
    for (const variant of ['development', 'production']) {
      process.stdout.write(execFileSync(process.execPath,
        [fileURLToPath(import.meta.url), build, variant],
        {env: {...process.env, NODE_ENV: variant}, timeout: 20000, encoding: 'utf8'}));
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

  async function observe(kinds, alreadyReady = false) {
    document.body.innerHTML = '<main><!--$--><button>target</button><!--/$--></main>';
    const container = document.querySelector('main');
    const button = document.querySelector('button');
    const native = new Map();
    const log = [];
    const nativeSeen = [];
    const operations = [];
    let release, shell = false, laidOut = false, ready = alreadyReady;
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
    if (!alreadyReady) {
      for (let attempt = 0; !shell && attempt < 100; attempt++) await setTimeout(5);
      assert.ok(shell && !laidOut);
    }
    for (const kind of kinds) send(kind, alreadyReady);
    if (!alreadyReady) {
      assert.deepEqual(log, []);
      assert.deepEqual(nativeSeen, []);
      ready = true;
      release();
      operations.push('Hydrate', 'Notify');
      for (let attempt = 0; !laidOut && attempt < 100; attempt++) await setTimeout(5);
      assert.ok(laidOut, 'Suspense boundary failed to hydrate');
      if (kinds.at(-1) === 'mouseover') {
        for (let attempt = 0; log.length === 0 && attempt < 100; attempt++) await setTimeout(5);
        operations.push('Replay');
      }
      send('click');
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
