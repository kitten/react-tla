// Public DOM observations for R-250, R-237 and R-408. Run each build in a fresh process.
import assert from 'node:assert/strict';
import { setImmediate as turn } from 'node:timers/promises';
import { assertDOMStamps, domHostRequires, installHostDOM } from '../../../kit/host-replay.mjs';

const source = process.argv[2];
assert(['main', 'release'].includes(source));
assert(['production', 'development'].includes(process.env.NODE_ENV));
if (source === 'main') assertDOMStamps();
const { published, require } = domHostRequires(source);
const window = installHostDOM(published, '<div id="root"></div>', { pretendToBeVisual: true });
globalThis.Node = window.Node;
const React = require('react');
const { createPortal, flushSync, version } = require('react-dom');
const { createRoot } = require('react-dom/client');
assert.equal(version, React.version);
if (source === 'release') assert.equal(version, '19.3.1');
const h = React.createElement;
const id = key => document.getElementById(key);
const root = createRoot(id('root'));
const draw = tree => flushSync(() => root.render(tree));

function portalPosition() {
  const ref = React.createRef();
  const tree = target =>
    h(
      'div',
      { id: 'top' },
      h(
        'div',
        { id: 'origin' },
        target && createPortal(h(React.Fragment, { ref }, h('span'), h('b')), target),
      ),
      h('div', { id: 'outer' }, h('div', { id: 'target' })),
    );
  draw(tree(null));
  draw(tree(id('target')));
  const position = key => ref.current.compareDocumentPosition(id(key));
  assert.equal(position('top'), Node.DOCUMENT_POSITION_CONTAINS | Node.DOCUMENT_POSITION_PRECEDING);
  assert.equal(position('outer'), position('top'));
  assert.equal(position('origin'), Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC);
  draw(null);
}

function reorder(firstKey) {
  let next = 0;
  function Item({ name }) {
    const [token] = React.useState(() => ++next);
    return h('span', null, name + token);
  }
  const states = [];
  for (const keys of [
    [firstKey, 'z'],
    ['a', 'z'],
    ['z', 'a'],
  ]) {
    draw(keys.map(key => h(Item, { key, name: key === React.optimisticKey ? 't' : key })));
    states.push(id('root').textContent);
  }
  draw(null);
  return states;
}

const listeners = new Set();
const subscribe = fn => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
let value, events;
function write() {
  events.push(['write', listeners.size]);
  value++;
  for (const fn of listeners) fn();
}
window.customElements.define(
  'commit-trigger',
  class extends window.HTMLElement {
    connectedCallback() {
      if (this.hasAttribute('defer')) queueMicrotask(write);
      else write();
    }
  },
);
function Reader({ name }) {
  const n = React.useSyncExternalStore(subscribe, () => value);
  React.useLayoutEffect(() => {
    if (name === 'a') events.push([id('a').textContent, id('b').textContent, value]);
  });
  return h('span', { id: name }, n);
}
async function publication(defer) {
  const tree = target =>
    h(
      'section',
      null,
      h(Reader, { name: 'a' }),
      h(Reader, { name: 'b' }),
      target && h('commit-trigger', defer ? { defer: '' } : {}),
    );
  events = [];
  value = 0;
  draw(tree(false));
  await turn();
  React.startTransition(() => root.render(tree(true)));
  for (let i = 0; i < 100 && events.length < 4; i++) await turn();
  const fresh = ['0', '0', 0];
  const notify = ['write', 2];
  assert.deepEqual(events, [fresh, ...(defer ? [fresh, notify] : [notify, ['0', '0', 1]]), ['1', '1', 1]]);
  draw(null);
  assert.equal(listeners.size, 0);
}

try {
  portalPosition();
  assert.deepEqual(reorder('a'), ['a1z2', 'a1z2', 'z2a1']);
  if (source === 'main') {
    assert.equal(React.optimisticKey, Symbol.for('react.optimistic_key'));
    assert.deepEqual(reorder(React.optimisticKey), ['t1z2', 'a1z2', 'z2a3']);
  } else assert.equal(React.optimisticKey, undefined);
  await publication(false);
  await publication(true);
  console.log(source, version, process.env.NODE_ENV, 'portal, key and store observations matched');
} finally {
  root.unmount();
  window.close();
}
