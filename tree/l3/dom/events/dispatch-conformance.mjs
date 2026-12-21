import {watchWindowErrors} from '../../../../kit/window-errors.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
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
  const {createElement: h} = require('react');
  const {createPortal, flushSync} = require('react-dom');
  const {createRoot} = require('react-dom/client');

  function observe(topology, stop) {
    document.body.innerHTML = '<main></main><aside></aside>';
    const main = document.querySelector('main');
    const aside = document.querySelector('aside');
    const root = createRoot(main);
    const log = [];
    const objects = new Map();
    const kind = topology === 'scroll' ? 'Scroll' : 'Click';
    const handler = phase => event => {
      if (!objects.has(event)) objects.set(event, objects.size + 1);
      log.push({phase, target: event.currentTarget.id, identity: objects.get(event)});
      if (log.length === 1 && stop === 'native') event.nativeEvent.stopPropagation();
      if (log.length === 1 && stop === 'synthetic') event.stopPropagation();
      event.persist();
    };
    const props = id => ({id, ['on' + kind + 'Capture']: handler('capture'), ['on' + kind]: handler('bubble')});
    const target = h('div', props('target'));
    const subtree = h('div', props('parent'), target);
    const roots = [root];
    flushSync(() => {
      if (topology === 'portal') {
        root.render(h('div', props('parent'), h('div', {id: 'portal-slot'})));
      } else if (topology === 'nested') {
        root.render(h('div', props('outer'), h('div', {id: 'inner-slot'})));
      } else if (topology === 'sibling') {
        root.render(h('div', props('outer')));
      } else root.render(subtree);
    });
    if (topology === 'portal') {
      const slot = document.getElementById('portal-slot');
      flushSync(() => root.render(h('div', props('parent'),
        h('div', {id: 'portal-slot'}), createPortal(target, slot))));
    } else if (topology === 'nested' || topology === 'sibling') {
      const inner = createRoot(topology === 'nested' ? document.getElementById('inner-slot') : aside);
      roots.push(inner);
      flushSync(() => inner.render(topology === 'nested' ? subtree : target));
    }
    const node = document.getElementById('target');
    node.dispatchEvent(new window.Event(kind.toLowerCase(), {bubbles: kind !== 'Scroll'}));
    const retained = [...objects].map(([event, identity]) => {
      assert.equal(event.target, node);
      assert.equal(event.currentTarget, null);
      return {identity, target: event.target.id, current: ''};
    });
    flushSync(() => roots.reverse().forEach(instance => instance.unmount()));
    return {topology, stop, log, retained};
  }

  const wrapperCounts = {plain: 2, portal: 4, nested: 4, sibling: 2, scroll: 2};
  async function accepts({topology, stop, log, retained}) {
    const source = `---- MODULE DOMDispatchReplay ----
EXTENDS DOMDispatch
TraceInit == Init /\\ topology = "${topology}" /\\ stop = "${stop}"
Done == ~live /\\ (nativeStop > 0 \\/ index = Len(Wrappers))
Observed ==
  LET normalized == [i \\in DOMAIN log |->
    [phase |-> log[i].phase, target |-> log[i].target,
     identity |-> CHOOSE j \\in DOMAIN retained : retained[j].identity = log[i].wrapper]]
  IN /\\ normalized = ${tla(log)}
     /\\ [i \\in DOMAIN retained |->
           [identity |-> i, target |-> retained[i].target, current |-> retained[i].current]]
         = ${tla(retained)}
TraceSpec == TraceInit /\\ [][Next]_vars
NeverAccepted == ~(Done /\\ Observed)
====
`;
    const config = read('DOMDispatch.cfg').replace('SPECIFICATION Spec', 'SPECIFICATION TraceSpec')
      .replace(/^INVARIANTS .*$/m, 'INVARIANT NeverAccepted');
    const result = await check({source, config, loadModule: name =>
      ['DOMDispatch', 'DOMDispatchContract'].includes(name) ? read(name + '.tla') : undefined});
    if (!modelTraceAccepted(result)) return false;
    // Empty portal wrappers still advance the native index. Each active
    // wrapper adds an invoke/return pair per handler and a final leave.
    const portal = topology === 'portal';
    const wrappers = wrapperCounts[topology];
    const last = stop === 'none' ? wrappers : portal ? 2 : 1;
    const positions = [0];
    for (let index = 1; index <= last; index++) {
      positions.push(index);
      if (portal && (index === 1 || index === 4)) continue;
      const identity = portal ? index - 1 : index;
      const deliveries = log.filter(event => event.identity === identity).length;
      positions.push(...Array(2 * deliveries + 1).fill(index));
    }
    assert.deepEqual(result.violation.trace.map(({state}) => state.index), positions,
      'Incomplete acceptance trace: dispatch wrappers');
    for (const {state} of result.violation.trace) {
      assert.deepEqual([state.topology, state.stop], [topology, stop], 'Wrong dispatch input');
    }
    const {state} = result.violation.trace.at(-1);
    assert.deepEqual([state.live, state.nativeStop, state.syntheticStop],
      [false, stop === 'none' ? 0 : last, stop === 'synthetic'], 'Wrong propagation stop');
    const wrapper = id => portal ? id + 1 : id;
    assert.deepEqual(state.log, parseValue(tla(log.map(({phase, target, identity}) =>
      ({phase, target, wrapper: wrapper(identity)})))), 'Wrong dispatch log');
    assert.deepEqual(state.retained, parseValue(tla(retained.map(event =>
      ({...event, identity: wrapper(event.identity)})))), 'Wrong retained event');
    assert.ok(remaining.delete(topology + '/' + stop), 'Unexpected dispatch case');
    return true;
  }
  const remaining = new Set(Object.keys(wrapperCounts).flatMap(topology =>
    ['synthetic', 'native', 'none'].map(stop => topology + '/' + stop)));
  for (const topology of ['plain', 'portal', 'nested', 'sibling', 'scroll']) {
    for (const stop of ['none', 'native', 'synthetic']) {
      const trace = observe(topology, stop);
      assert.ok(await accepts(trace), JSON.stringify(trace));
    }
  }
  assert.equal(remaining.size, 0, 'Missing dispatch case');
  const control = observe('portal', 'none');
  assert.equal(await accepts({...control, log: [...control.log].reverse()}), false);
  checkWindowErrors();
  console.log(`PASS ${source}/${mode}: 15 dispatch traces and reversed portal control`);
}
