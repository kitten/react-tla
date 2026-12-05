import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import Module, { createRequire } from 'node:module';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const [source, mode, fixture, mutant] = process.argv.slice(2);
const root = new URL('../../../', import.meta.url);
const main = source === 'main';
const published = createRequire(new URL('harness/package.json', root));
const { dependencies } = published('./package.json');
const { JSDOM } = published('jsdom');
const { window } = new JSDOM('<!doctype html><html data-before="old"><head data-before="old"><style>.external{color:red}</style></head><body data-before="old"><script></script></body></html>');
const doc = window.document;
const writeInLayout = fixture === 'layout-write';
const foreignDocument = fixture === 'owner-document' || writeInLayout;
const host = foreignDocument ? new JSDOM('<!doctype html>').window : window;
Object.assign(globalThis, { window: host, document: host.document });

const require = main ? createRequire(new URL('.react/source/build/node_modules/react/package.json', root)) : published;
if (main) {
  const pin = readFileSync(new URL('react.sha', root), 'utf8');
  for (const stamp of ['built', 'dom']) assert.equal(readFileSync(new URL(`.react/${stamp}.sha`, root), 'utf8'), pin);
} else {
  for (const name of ['react','react-dom','react-reconciler','scheduler'])
    assert.equal(require(name + '/package.json').version, dependencies[name]);
}
assert.equal(published('jsdom/package.json').version, dependencies.jsdom);
const { createElement: h, Activity, useLayoutEffect } = require('react');
const { flushSync } = require('react-dom');
let client;
if (mutant) {
  assert.ok(main);
  const filename = fileURLToPath(new URL(`.react/source/build/node_modules/react-dom/cjs/react-dom-client.${mode}.js`, root));
  const bundle = new Module(filename);
  bundle.filename = filename;
  bundle.paths = Module._nodeModulePaths(dirname(filename));
  bundle._compile(readFileSync(mutant, 'utf8'), filename);
  client = bundle.exports;
} else client = require('react-dom/client');

const nodes = { html: doc.documentElement, head: doc.head, body: doc.body };
const external = { head: nodes.head.firstChild, body: nodes.body.firstChild };
const kinds = Object.keys(nodes);
const steps = [], queries = [], snapshots = [], reads = [];
const frame = () => Object.fromEntries(kinds.map(kind => {
  const node = nodes[kind];
  const attribute = node.getAttribute('data-managed');
  assert.notEqual(attribute, '', 'An empty attribute is not absence in this projection');
  return [kind, {
    attached: node === (kind === 'html' ? doc.documentElement : doc[kind]) && node.isConnected,
    kept: kind === 'html' ? nodes.head.parentNode === node && nodes.body.parentNode === node
      : external[kind].parentNode === node,
    before: node.hasAttribute('data-before'),
    outside: node.hasAttribute('data-outside'),
    value: attribute ?? '',
  }];
}));
// Read binding presence independently of the observed operation. Only the pin exposes this probe.
const binding = () => Object.fromEntries(kinds.map(kind => [kind,
  Object.getOwnPropertyNames(nodes[kind]).some(key => key.startsWith('__reactFiber$') && nodes[kind][key] != null),
]));
const call = (op, kind = '', value = '') => steps.push({ call: { op, kind, value }, frame: frame(), bound: binding() });
let inLayout = false;
const settle = () => {
  if (inLayout) call('settle');
  inLayout = false;
};
const valueOf = props => props['data-managed'] ?? '';
if (main) globalThis.__rtlaObserveDOMSingletons = (name, [a,b,c,d], result) => {
  switch (name) {
    case 'isHostSingletonType':
    case 'isSingletonScope':
      queries.push([name, a, result]);
      return;
    case 'prepareForCommit':
      settle();
      call('prepare');
      return;
    case 'resetAfterCommit':
      call('reset');
      inLayout = true;
      return;
    case 'resolveSingletonInstance':
      settle();
      assert.equal(result, nodes[a], 'Resolve must return the existing node in the root document');
      call('resolve', a);
      return;
    case 'acquireSingletonInstance':
      assert.equal(c, nodes[a]);
      call('acquire', a, valueOf(b));
      return;
    case 'releaseSingletonInstance':
      assert.equal(a, nodes[b]);
      call('release', b);
      return;
    case 'commitUpdate':
      if (a === nodes[b]) {
        // Diffing identical props does not rewrite the attribute, even after a release.
        if (valueOf(c) !== valueOf(d)) call('update', b, valueOf(d));
        else call('unchanged', b);
      }
      return;
  }
};

function snap(label, values, managed, outside = false) {
  settle();
  const observed = frame();
  for (const [i, kind] of kinds.entries()) {
    assert.ok(observed[kind].attached && observed[kind].kept, 'Document node or unmanaged child was lost');
    assert.equal(observed[kind].value, values[i], `${label}/${kind} managed attribute`);
    assert.equal(observed[kind].before, false);
    assert.equal(observed[kind].outside, kind === 'body' && outside);
  }
  const children = [...doc.querySelectorAll('[data-child]')].map(n => [n.parentNode.localName, n.textContent, n.style.display]);
  assert.deepEqual(children, managed);
  snapshots.push({ label, observed, children });
}
const rootErrors = [];
const renderer = client.createRoot(doc, { onUncaughtError: e => rootErrors.push(e) });
const render = element => {
  flushSync(() => renderer.render(element));
  assert.deepEqual(rootErrors, []);
};
const unmount = () => {
  renderer.unmount();
  assert.deepEqual(rootErrors, []);
};
const props = value => ({ 'data-managed': value });
const child = (name, text) => h(name, { 'data-child': '' }, text);
function writeOutside() {
  nodes.body.setAttribute('data-outside', 'external');
  if (main) call('outside', 'body');
}
function LayoutReader({ name }) {
  useLayoutEffect(() => {
    reads.push([name, nodes.body.getAttribute('data-managed')]);
    if (writeInLayout && name === 'first') writeOutside();
  }, [name]);
  return null;
}
const tree = (value, key = 'a') => h('html', { ...props(value), key },
  h('head', props(value), child('noscript', 'head-child')),
  h('body', props(value), child('main', 'body-child'), h(LayoutReader, { name: value })));
const all = ['head', 'body'].map(kind => [kind, kind + '-child', '']);
const empty = ['', '', ''];
if (fixture === 'lifetime' || foreignDocument) {
  render(tree('first'));
  snap('mount', ['first','first','first'], all, writeInLayout);
  if (!writeInLayout) writeOutside();
  render(tree('second'));
  snap('update', ['second','second','second'], all, true);
  if (fixture === 'lifetime') {
    render(tree('third', 'replacement'));
    snap('replace', ['third','third','third'], all);
  }
  unmount();
  snap('unmount', empty, [], foreignDocument);
  assert.deepEqual(reads, fixture === 'lifetime'
    ? [['first','first'], ['second','second'], ['third','third']]
    : [['first','first'], ['second','second']]);
  if (foreignDocument) assert.equal(host.document.documentElement.outerHTML, '<html><head></head><body></body></html>');
} else if (fixture === 'activity') {
  function App({ mode, value }) {
    return h('html', props('shell'), h('head', props('shell')),
      h(Activity, { mode }, h(LayoutReader, { name: mode }), h('body', props(value), child('main', 'body-child'))));
  }
  render(h(App, { mode: 'visible', value: 'shown' }));
  snap('visible', ['shell','shell','shown'], [all[1]]);
  render(h(App, { mode: 'hidden', value: 'shown' }));
  snap('hidden', ['shell','shell',''], [['body','body-child','none']]);
  render(h(App, { mode: 'visible', value: 'shown' }));
  snap('revealed-unchanged', ['shell','shell','shown'], [all[1]]);
  render(h(App, { mode: 'hidden', value: 'shown' }));
  snap('hidden-for-update', ['shell','shell',''], [['body','body-child','none']]);
  render(h(App, { mode: 'visible', value: 'new' }));
  snap('revealed', ['shell','shell','new'], [all[1]]);
  render(h(App, { mode: 'hidden', value: 'new' }));
  snap('hidden-again', ['shell','shell',''], [['body','body-child','none']]);
  unmount();
  snap('delete-while-hidden', empty, []);
  assert.deepEqual(reads, [['visible',null], ['visible',null], ['visible','new']]);
} else throw new Error('Unknown singleton fixture ' + fixture);
console.log(JSON.stringify({ steps, queries, snapshots, reads }));
