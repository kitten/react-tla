import {watchWindowErrors} from '../../../../kit/window-errors.mjs';
import { checkTraceCursor } from '../../../../kit/replay-validation.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {setTimeout} from 'node:timers/promises';
import {check, parseValue} from '../../../../src/models/engine/model-check.mjs';
import {
  assertDOMStamps, domHostRequires, installHostDOM,
  modelTraceAccepted, replayDOMVariants, tlaHostValue as tla,
} from '../../../../kit/host-replay.mjs';

const [source, mode] = process.argv.slice(2);
const read = file => readFileSync(new URL(file, import.meta.url), 'utf8').trim();
if (!source) {
  replayDOMVariants(import.meta.url);
} else {
  const {published, require} = domHostRequires(source);
  if (source === 'main') assertDOMStamps();
  assert.equal(process.env.NODE_ENV, mode);
  const window = installHostDOM(published);
  const checkWindowErrors = watchWindowErrors(window);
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
    return {operations, log, kinds, synchronous: canHydrateSynchronously};
  }
  const accepted = [];
  async function accepts({operations, log, kinds, synchronous}) {
    const config = read('DOMHydrationEvents.cfg').replace('SPECIFICATION Spec', 'SPECIFICATION TraceSpec')
      .replace(/^INVARIANTS .*$/m, 'INVARIANT NeverAccepted');
    const actions = operations.map((operation, index) => `[] cursor = ${index} -> ${operation}`);
    const first = actions.shift().replace('[]', 'CASE');
    const replaySource = `---- MODULE DOMHydrationEventReplay ----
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
    const result = await check({source: replaySource, config, loadModule: name =>
      ['DOMHydrationEvents', 'DOMHydrationEventContract'].includes(name) ? read(name + '.tla')
        : name === 'DOMHydration' ? read('../DOMHydration.tla') : undefined});
    if (!modelTraceAccepted(result)) return false;
    checkTraceCursor(result, {rows: operations.length, start: 0});
    const inputs = [], deliveries = [];
    const trace = result.violation.trace;
    let cursor = 0;
    const checkpoint = (id, waiting, committed = false, closed = false) => {
      const {state} = trace[cursor++];
      assert.deepEqual(state.inputs, parseValue(tla(inputs)), 'Wrong hydration input');
      assert.deepEqual(state.log, parseValue(tla(deliveries)), 'Wrong hydration delivery checkpoint');
      assert.deepEqual(state.slot, parseValue(tla({id, waiting})), 'Wrong hydration replay slot');
      for (const [field, present] of Object.entries({committed, closed})) {
        const markers = state.host.range[state.host.domain.indexOf(field)];
        assert.deepEqual(markers.elements, present ? ['boundary'] : [], 'Wrong hydration ' + field);
      }
    };
    checkpoint(0, false);
    for (const kind of kinds) {
      const id = inputs.length + 1;
      const stage = kind === 'click' ? synchronous ? 'sync' : 'stop' : kind === 'mouseover' ? 'queue' : 'drop';
      inputs.push({id, kind, stage});
      if (synchronous) deliveries.push({id, kind, stage: 'native'});
      checkpoint(stage === 'queue' ? id : 0, stage === 'queue', synchronous, synchronous);
    }
    if (!synchronous) {
      const queued = kinds.at(-1) === 'mouseover' ? inputs.length : 0;
      checkpoint(queued, queued !== 0, true); // Hydrate leaves the slot unchanged.
      checkpoint(queued, false, true, true); // Notify removes the blocker.
      if (queued) {
        deliveries.push({id: queued, kind: 'mouseover', stage: 'replay'});
        checkpoint(0, false, true, true);
      }
      deliveries.push({id: inputs.length + 1, kind: 'click', stage: 'native'});
      inputs.push({id: inputs.length + 1, kind: 'click', stage: 'deliver'});
      checkpoint(0, false, true, true);
    }
    assert.equal(cursor, trace.length, 'Wrong hydration program length');
    assert.deepEqual(trace.at(-1).state.log, parseValue(tla(log)), 'Wrong hydration deliveries');
    accepted.push([synchronous, ...kinds]);
    return true;
  }
  const replay = await observe(['mouseover', 'mouseover']);
  const traces = [replay, await observe(['mouseover', 'mouseout']), await observe(['click', 'mousemove']),
    await observe(['click'], true)];
  for (const trace of traces) assert.ok(await accepts(trace), JSON.stringify(trace));
  assert.deepEqual(accepted, [
    [false, 'mouseover', 'mouseover'], [false, 'mouseover', 'mouseout'],
    [false, 'click', 'mousemove'], [true, 'click'],
  ], 'Wrong hydration cases');
  const [first, ...rest] = replay.log;
  assert.equal(first.stage, 'replay');
  // Add a delivery during commitment and erase it at notification.
  // The final log and all blocker and slot observations still agree.
  const early = replay.operations.map(op => {
    if (op === 'Hydrate') return `host' = Commit /\\ UNCHANGED <<inputs, slot>> /\\ log' = ${tla([first])}`;
    if (op === 'Notify') return `Hydration!Step(Tree, host, Notice, host') /\\ UNCHANGED inputs /\\ slot' = [slot EXCEPT !.waiting = FALSE] /\\ log' = <<>>`;
    return op;
  });
  await assert.rejects(accepts({...replay, operations: early}), /Wrong hydration delivery checkpoint/);
  assert.equal(await accepts({...replay, log: [{...first, id: 1}, ...rest]}), false);
  checkWindowErrors();
  console.log(`PASS ${source}/${mode}: four hydration traces and stale replay control`);
}
