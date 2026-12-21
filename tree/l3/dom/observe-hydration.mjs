import {watchWindowErrors} from '../../../kit/window-errors.mjs';
import { releasePins as dependencies } from '../../../harness/release-pins.mjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { compileHostBundle } from '../../../kit/host-replay.mjs';

const [source, mode, fixture, mutant] = process.argv.slice(2);
const root = new URL('../../../', import.meta.url);
const main = source === 'main';
const published = createRequire(new URL('harness/package.json', root));
const { JSDOM } = published('jsdom');
const markup = {
  match: '<section><!--noise--><input type="hidden" name="token">hello<!-- --> world<b>tail</b></section>',
  attributes: '<p data-value="server">same</p>',
  root: '<section><em>other</em></section>',
  text: '<section>server<!-- --> tail</section>',
  boundary: '<!--$--><em>other</em><!--/$--><footer>keep</footer>',
  selective: '<!--$--><!--$--><button>first</button><!--/$--><!--/$--><!--$--><button>second</button><!--/$--><footer>keep</footer>',
  activity: '<!--&--><strong>inside</strong><!--/&--><footer>keep</footer>',
  document: '<!doctype html><html><head><meta name="description" content="kept"><noscript></noscript></head><body><main>body</main></body></html>',
};
assert.ok(Object.hasOwn(markup, fixture));
const { window } = new JSDOM(fixture === 'document' ? markup.document :
  '<!doctype html><div id="app">' + markup[fixture] + '</div>');
const doc = window.document;
const checkWindowErrors = watchWindowErrors(window);
const container = fixture === 'document' ? doc : doc.getElementById('app');
Object.assign(globalThis, { window, document: doc });
const require = main ? createRequire(new URL('.react/source/build/node_modules/react/package.json', root)) : published;
if (main) {
  const pin = readFileSync(new URL('react.sha', root), 'utf8');
  for (const stamp of ['built', 'dom']) assert.equal(readFileSync(new URL(`.react/${stamp}.sha`, root), 'utf8'), pin);
} else {
  for (const name of ['react','react-dom','react-reconciler','scheduler'])
    assert.equal(require(name + '/package.json').version, dependencies[name]);
}
assert.equal(published('jsdom/package.json').version, dependencies.jsdom);
const { createElement: h, Activity, Suspense, useLayoutEffect } = require('react');
require('react-dom');
let client;
if (mutant) {
  assert.ok(main);
  const filename = fileURLToPath(new URL(`.react/source/build/node_modules/react-dom/cjs/react-dom-client.${mode}.js`, root));
  client = compileHostBundle(filename, readFileSync(mutant, 'utf8'));
} else client = require('react-dom/client');

const initial = [];
const ids = new Map([[container, 'root']]);
function identify(node) {
  if (node == null) return '';
  if (!ids.has(node)) ids.set(node, 'n' + ids.size);
  return ids.get(node);
}
function record(node) {
  return { id: identify(node), parent: identify(node.parentNode),
    kind: node.nodeType === 1 ? node.localName : node.nodeType === 3 ? '#' : '!',
    text: node.nodeType === 1 ? '' : node.nodeValue,
    hidden: node.nodeType === 1 && node.localName === 'input' && node.type === 'hidden',
    name: node.nodeType === 1 ? node.getAttribute('name') ?? '' : '',
  };
}
function scan(node, out) {
  for (const child of node.childNodes) {
    if (![1,3,8].includes(child.nodeType)) continue;
    out.push(record(child));
    scan(child, out);
  }
}
scan(container, initial);
const calls = [];
const originalIds = [...ids];
const warnings = [];
console.error = (...args) => warnings.push(String(args[0]));
const bound = node => Object.getOwnPropertyNames(node).some(key => key.startsWith('__reactFiber$') && node[key] != null);
if (main) globalThis.__rtlaObserveDOMHydration = (op, [a,b,c,d], result) => {
  const query = op.startsWith('get') || op.startsWith('can');
  const binding = op.startsWith('hydrate');
  const clear = op.startsWith('clear') && op.includes('Boundary');
  if (clear && op.endsWith('FromContainer')) assert.equal(a,container);
  calls.push({
    op, a: clear ? identify(b) : identify(typeof a === 'string' ? (op.startsWith('getFirst') ? b : null) : a),
    arg: typeof a === 'string' ? a : typeof b === 'string' ? b : '',
    resume: typeof a === 'string' ? identify(op.startsWith('getNext') ? b : c) : '',
    scope: op === 'canHydrateInstance' ? d : Boolean(op.startsWith('can') && (op === 'canHydrateTextInstance' ? c : b)),
    result: query ? (typeof result === 'boolean' ? String(result) : identify(result)) : result === false ? 'false' : '',
    bound: binding && bound(a),
    retained: originalIds.filter(([node]) => node.isConnected).map(([, id]) => id),
  });
};

const errors = [], layouts = [], clicks = [], events = [], snapshots = [];
function recordEvent(op, name) {
  events.push({op, name});
  recordCheckpoint(op, name);
}
function recordCheckpoint(op, arg) {
  calls.push({op, a:'', arg, resume:'', scope:false, result:'', bound:false,
    retained: originalIds.filter(([node]) => node.isConnected).map(([, id]) => id)});
}
const tick = () => new Promise(resolve => setImmediate(resolve));
async function until(test, label) {
  for (let i = 0; i < 100 && !test(); i++) await tick();
  assert.ok(test(), label);
}
function layout(name, node) {
  layouts.push(name);
  recordEvent('layout', name);
  assert.ok(node?.isConnected, name + ' was not connected in layout');
}
function Marker({name, selector}) {
  useLayoutEffect(() => layout(name, doc.querySelector(selector)), []);
  return null;
}
const mark = (name, selector) => h(Marker, {name, selector});
const keep = () => h('footer', null, 'keep');
const suspense = children => h(Suspense, {fallback: h('small', null, 'loading')}, children);
let open = false, releaseFirst;
const pending = new Promise(resolve => { releaseFirst = resolve; });
function Button({name}) {
  if (name === 'first' && !open) throw pending;
  return h('button', {onClick: () => { clicks.push(name); recordEvent('click', name); }}, name, mark(name, name === 'second' ? 'button:nth-of-type(2)' : 'button:first-of-type'));
}
const fixtures = {
  match: () => h('section', null, 'hello', ' world', h('b', null, 'tail'), mark('shell','section')),
  attributes: () => h('p', {'data-value':'client'}, 'same', mark('shell','p')),
  root: () => h('section', null, h('b', null, 'client'), mark('shell','section')),
  text: () => h('section', null, 'client', ' tail', mark('shell','section')),
  boundary: () => [suspense(h('b', null, 'client', mark('boundary','b'))), keep()],
  selective: () => [suspense(suspense(h(Button,{name:'first'}))), suspense(h(Button,{name:'second'})), keep()],
  activity: () => [h(Activity, {mode:'visible'}, h('strong',null,'inside',mark('activity','strong'))), keep()],
  document: () => h('html', null, h('head', null, h('meta',{name:'description',content:'kept'}), h('noscript')),
    h('body', null, h('main',null,'body',mark('shell','main')))),
};
function App() {
  return h(require('react').Fragment, null, ...[fixtures[fixture]()].flat().map((child,i) => h(require('react').Fragment,{key:i},child)),
    fixture === 'selective' ? mark('shell','footer') : null);
}
const before = [...ids.keys()];
const old = selector => doc.querySelector(selector);
const original = {
  match: old('section'), attributes: old('p'), root: old('section'), text: old('section'),
  boundary: old('em'), selective: old('button'), activity: old('strong'), document: old('main'),
}[fixture];
const footer = old('footer');
const second = doc.querySelectorAll('button')[1];
function snapshot(label) {
  const frame = [];
  scan(container, frame);
  snapshots.push({ label, frame: frame.map(n => [n.id,n.parent,n.kind,n.text]),
    events: [...events], errors: errors.length });
  recordCheckpoint('snapshot', label);
}
const renderer = client.hydrateRoot(container, h(App), {
  onRecoverableError: e => errors.push(e),
  onUncaughtError: e => { throw e; },
});
if (fixture === 'selective') {
  await until(() => layouts.includes('shell'), 'shell did not settle');
  snapshot('shell');
  original.dispatchEvent(new window.MouseEvent('click', {bubbles:true}));
  assert.deepEqual(clicks, []);
  assert.deepEqual(layouts, ['shell']);
  snapshot('blocked');
  assert.equal(original.isConnected, true);
  assert.equal(second.isConnected, true);
  assert.ok(!layouts.includes('first') && !layouts.includes('second'));
  second.dispatchEvent(new window.MouseEvent('click', {bubbles:true}));
  assert.deepEqual(clicks, ['second']);
  assert.ok(!layouts.includes('first'));
  snapshot('selected');
  open = true;
  releaseFirst();
  await until(() => layouts.includes('first'), 'first boundary did not resume');
  original.dispatchEvent(new window.MouseEvent('click', {bubbles:true}));
  assert.deepEqual(clicks, ['second','first']);
} else {
  const label = { boundary:'boundary', activity:'activity' }[fixture] ?? 'shell';
  await until(() => layouts.includes(label), 'no layout for ' + label);
}
const recovered = ['root','text','boundary'].includes(fixture);
assert.equal(errors.length, Number(recovered), errors.map(e => e.message).join(' | '));
assert.equal(original.isConnected, !recovered);
assert.equal(old('footer'), footer);
if (fixture === 'match') {
  assert.deepEqual([...ids.keys()].filter(n => n === container || n.isConnected), before);
  assert.equal(original.textContent, 'hello worldtail');
}
if (fixture === 'attributes') {
  assert.equal(original.getAttribute('data-value'), 'server');
  assert.equal(warnings.some(w => w.includes("some attributes") && w.includes("didn't match")),
    mode === 'development');
}
if (fixture === 'document')
  for (const n of before.filter(n => ['html','head','body','meta','noscript','main'].includes(n.localName)))
    assert.ok(n.isConnected, n.localName);
if (fixture === 'root' || fixture === 'text') assert.match(container.textContent,/^client/);
if (fixture === 'boundary') assert.equal(container.textContent,'clientkeep');
snapshot('settled');
const observation = JSON.stringify({initial, calls: main ? calls : [], snapshots});
delete globalThis.__rtlaObserveDOMHydration;
renderer.unmount();
checkWindowErrors();
console.log(observation);
window.close();
