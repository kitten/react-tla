import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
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
    const retained = [...objects].map(([event, identity]) => ({
      identity, target: event.target?.id ?? '', current: event.currentTarget?.id ?? '',
    }));
    flushSync(() => roots.reverse().forEach(instance => instance.unmount()));
    return {topology, stop, log, retained};
  }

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
    if (result.status === 'success') return false;
    assert.equal(result.status, 'invariant-violation', JSON.stringify(result.failure));
    assert.equal(result.violation.name, 'NeverAccepted');
    return true;
  }
  for (const topology of ['plain', 'portal', 'nested', 'sibling', 'scroll']) {
    for (const stop of ['none', 'native', 'synthetic']) {
      const trace = observe(topology, stop);
      assert.ok(await accepts(trace), JSON.stringify(trace));
    }
  }
  const control = observe('portal', 'none');
  assert.equal(await accepts({...control, log: [...control.log].reverse()}), false);
  console.log(`PASS ${source}/${mode}: 15 dispatch traces and reversed portal control`);
}
