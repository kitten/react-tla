import {watchWindowErrors} from '../../../kit/window-errors.mjs';
import { checkTraceCursor } from '../../../kit/replay-validation.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {check} from '../../../src/models/engine/model-check.mjs';

const rootURL = new URL('../../../', import.meta.url);
const published = createRequire(new URL('harness/package.json', rootURL));
const pinned = createRequire(new URL('.react/source/build/node_modules/react/package.json', rootURL));
const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const caller = read('FragmentListenersCaller.tla');
const modules = {
  FragmentListeners: read('FragmentListeners.tla'),
  RefsContract: read('../../l0/refs/RefsContract.tla'),
};

async function accepts(counts, detached) {
  const result = await check({
    source: caller.replace('\n====', `
ReplayNext == /\\ Advance
   ${[4, 6, 7, 11, 12].map((pos, i) => `/\\ (pos' = ${pos} => delivered' = ${counts[i]})`).join('\n   ')}
   /\\ (pos' = 13 => (held' = "clear") = ${detached ? 'TRUE' : 'FALSE'})
ReplaySpec == CallerInit /\\ [][ReplayNext]_<<vars,pos>>
NeverAccepted == pos < 13
====`),
    config: 'SPECIFICATION ReplaySpec\nCONSTANTS Budget = 0 Children = {} Options = {}\nINVARIANT NeverAccepted\nCHECK_DEADLOCK FALSE',
    loadModule: name => modules[name],
  });
  if (result.status === 'invariant-violation' && result.violation.name === 'NeverAccepted') {
    checkTraceCursor(result, {cursor: 'pos', start: 0, rows: 13});
    return true;
  }
  assert.equal(result.status, 'success', result.failure?.message);
  return false;
}

export async function observeFragmentListeners({source}) {
  const {JSDOM} = published('jsdom');
  const {window} = new JSDOM('<div id="app"></div>');
  const checkWindowErrors = watchWindowErrors(window);
  const {document, Event} = window;
  Object.assign(globalThis, {window, document});
  const req = source === 'main' ? pinned : published;
  const {Fragment, createElement: h, createRef} = req('react');
  const {createRoot} = req('react-dom/client');
  const {flushSync} = req('react-dom');
  const root = createRoot(document.getElementById('app'));
  const ref = createRef();
  const render = keys => flushSync(() => root.render(h(Fragment, {ref}, keys.map(key => h('button', {key, id: key})))));
  const type = 'example';
  let calls = 0;
  const listener = () => {calls++;};
  const click = node => {node.dispatchEvent(new Event(type)); return calls;};
  render(['a']);
  const handle = ref.current;
  const removed = document.getElementById('a');
  handle.addEventListener(type, listener);
  render(['a', 'b']);
  assert.equal(ref.current, handle);
  const b = document.getElementById('b');
  const added = click(b);
  render(['b']);
  assert.equal(ref.current, handle);
  const deleted = click(removed);
  const retained = click(b);
  handle.removeEventListener(type, listener);
  render(['b', 'a']);
  handle.addEventListener(type, listener, {once: true});
  const once = click(b);
  const afterOnce = click(document.getElementById('a'));
  flushSync(() => root.unmount());
  const detached = ref.current === null;
  const counts = [added, deleted, retained, once, afterOnce];
  assert.ok(await accepts(counts, detached), `Fragment listener trace rejected: ${JSON.stringify(counts)}`);
  assert.equal(await accepts([added, deleted + 1, retained, once, afterOnce], detached), false);
  checkWindowErrors();
  window.close();
  return [{added, deleted, retained, once, afterOnce, detached}];
}
