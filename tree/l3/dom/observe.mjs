import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import Module, { createRequire } from 'node:module';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

const [source, mode, fixture, mutant] = process.argv.slice(2);
const root = new URL('../../../', import.meta.url);
const pin = readFileSync(new URL('react.sha', root), 'utf8');
const main = source === 'main';
const published = createRequire(new URL('harness/package.json', root));
const { dependencies } = published('./package.json');
const { JSDOM } = published('jsdom');
const { window } = new JSDOM('<!doctype html><div id="root"><i>old</i></div>');
Object.assign(globalThis, { window, document: window.document });
const container = document.getElementById('root');

const require = main ? createRequire(new URL('.react/source/build/node_modules/react/package.json', root)) : published;
if (main) {
  for (const stamp of ['built', 'dom']) assert.equal(readFileSync(new URL(`.react/${stamp}.sha`, root), 'utf8'), pin);
} else {
  for (const name of ['react','react-dom','react-reconciler','scheduler']) {
    assert.equal(require(name + '/package.json').version, dependencies[name]);
  }
}
assert.equal(published('jsdom/package.json').version, dependencies.jsdom);
const React = require('react');
const { createElement: h } = React;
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

const identities = new Map();
const steps = [];
const id = node => {
  if (node === container) return '';
  assert.ok(identities.has(node), 'Unallocated tree identity');
  return identities.get(node);
};
const children = node => [...node.childNodes].filter(n => identities.has(n)).map(id);
const inline = node => [...node.childNodes].filter(n => !identities.has(n)).map(n => {
  assert.equal(n.nodeType, 3, 'Unexpected unmanaged node inside an element');
  return n.data;
}).join('');
const projectedDisplay = props => (props.style?.display ?? '').trim();
const frame = () => ({
  roots: children(container), ids: [...identities.values()],
  nodes: [...identities.keys()].map(node => node.nodeType === 3
    ? { kind: 'text', label: '', value: node.data, direct: '', display: '', children: [] }
    : { kind: 'element', label: node.localName, value: node.getAttribute('data-n') ?? '',
        direct: inline(node), display: node.style.display, children: children(node) }),
});
if (main) globalThis.__rtlaObserveDOMHost = (name, [a,b,c,d], result) => {
  const call = { op: '', x: '', p: '', before: '', kind: '', label: '', value: '', direct: '', display: '', paint: false };
  const surface = (op, props, paint) => Object.assign(call, { op, x: id(a), kind: 'element',
    value: String(props['data-n'] ?? ''), direct: ['string','number','bigint'].includes(typeof props.children)
      ? String(props.children) : '', display: projectedDisplay(props), paint });
  switch (name) {
    case 'createInstance':
    case 'createTextInstance':
      assert.equal(name === 'createInstance' ? c : b, container);
      assert.ok(!identities.has(result), 'Recycled an identity');
      identities.set(result, 'o' + (identities.size + 1));
      Object.assign(call, { op: 'create', x: id(result), ...(name === 'createInstance'
        ? { kind: 'element', label: a } : { kind: 'text', value: a }) });
      break;
    case 'prepareForCommit':
    case 'resetAfterCommit':
    case 'clearContainer':
      assert.equal(a, container);
      call.op = {prepareForCommit:'prepare', resetAfterCommit:'reset', clearContainer:'clear'}[name];
      break;
    case 'appendInitialChild':
    case 'appendChild':
    case 'appendChildToContainer':
    case 'insertBefore':
    case 'insertInContainerBefore':
    case 'removeChild':
    case 'removeChildFromContainer':
      Object.assign(call, { op: name === 'appendInitialChild' ? 'initial' : name.startsWith('remove') ? 'remove' : 'insert',
        x: id(b), p: id(a), before: name.startsWith('insert') ? id(c) : '' });
      break;
    case 'finalizeInitialChildren': surface('finish', c, true); break;
    case 'commitUpdate': surface('surface', d, c.style?.display !== d.style?.display); break;
    case 'resetTextContent': Object.assign(call, { op: 'emptyText', x: id(a) }); break;
    case 'commitTextUpdate': Object.assign(call, { op: 'update', x: id(a), kind: 'text', value: c }); break;
    case 'hideInstance':
    case 'hideTextInstance':
    case 'unhideInstance':
    case 'unhideTextInstance': {
      const text = name.includes('Text');
      const show = name.startsWith('unhide');
      Object.assign(call, { op: show ? 'show' : 'hide', x: id(a), kind: text ? 'text' : 'element',
        value: show ? (text ? b : projectedDisplay(b)) : '' });
      break;
    }
    case 'commitMount':
    case 'detachDeletedInstance':
      Object.assign(call, { op: name === 'commitMount' ? 'mount' : 'deleted', x: id(a) });
      break;
    default: assert.fail(name);
  }
  steps.push({ call, ...frame() });
};

const renderer = client.createRoot(container);
const snapshots = [], reads = [];
const image = () => container.innerHTML;
const render = element => { flushSync(() => renderer.render(element)); snapshots.push(image()); };
const leaf = (key, n) => h('span', { key, 'data-n': n }, String(n));
const item = n => `<span data-n="${n}">${n}</span>`;
let expected;
switch (fixture) {
  case 'ordered-edits':
    render(h('section', {}, leaf('a',0), leaf('b',1), leaf('c',2)));
    const previous = [...container.firstChild.children];
    render(h('section', {}, leaf('c',3), leaf('a',4), leaf('b',5)));
    assert.deepEqual([...container.firstChild.children], [previous[2],previous[0],previous[1]]);
    render(h('section', {}, leaf('d',6), leaf('b',5), leaf('a',4)));
    render([leaf('x',7), leaf('y',8)]);
    render([leaf('z',9), leaf('y',8), leaf('x',7)]);
    render(null);
    expected = [
      `<section>${[0,1,2].map(item).join('')}</section>`, `<section>${[3,4,5].map(item).join('')}</section>`,
      `<section>${[6,5,4].map(item).join('')}</section>`, item(7)+item(8), item(9)+item(8)+item(7), '',
    ];
    break;
  case 'direct-and-managed-text': {
    render(h('div', {}, 'inline'));
    const element = container.firstChild;
    render(h('div', {}, ['first', h('b', {key:'b'}, 'bold')]));
    const text = element.firstChild;
    render(h('div', {}, ['next', h('b', {key:'b'}, 'bold')]));
    assert.equal(element.firstChild, text);
    render(h('div', {}, 'inline again'));
    assert.equal(container.firstChild, element);
    assert.equal(text.parentNode, null);
    render(h('input', { autoFocus: true }));
    assert.equal(document.activeElement, container.firstChild);
    expected = ['<div>inline</div>','<div>first<b>bold</b></div>','<div>next<b>bold</b></div>',
      '<div>inline again</div>','<input>'];
    break;
  }
  case 'activity-visibility': {
    const activity = (mode, child) => h(React.Activity, { mode }, child);
    const scene = (mode, text) => h('div', {}, activity(mode,text),
      activity(mode,h('span', {style:{display:' inline-block '}}, 'element')), 'always');
    render(scene('visible','before'));
    const [text, element] = container.firstChild.childNodes;
    render(scene('hidden','before'));
    assert.equal(element.style.getPropertyPriority('display'), 'important');
    render(scene('visible','after'));
    assert.equal(container.firstChild.childNodes[0], text);
    assert.equal(container.firstChild.childNodes[1], element);
    render(null);
    expected = ['<div>before<span style="display: inline-block;">element</span>always</div>',
      '<div><span style="display: none;">element</span>always</div>',
      '<div>after<span style="display: inline-block;">element</span>always</div>', ''];
    break;
  }
  case 'commit-reads': {
    function Child({ n }) {
      React.useLayoutEffect(() => {
        reads.push(['setup', n, image()]);
        return () => reads.push(['cleanup', n, image()]);
      }, [n]);
      return leaf('child',n);
    }
    const pair = (parent,child) => `<div data-n="${parent}">${item(child)}</div>`;
    render(h('div',{'data-n':0},h(Child,{n:0})));
    render(h('div',{'data-n':1},h(Child,{n:1})));
    expected = [pair(0,0), pair(1,1)];
    assert.deepEqual(reads, [['setup',0,pair(0,0)], ['cleanup',0,pair(0,1)], ['setup',1,pair(1,1)]]);
    break;
  }
  default: assert.fail(fixture);
}
console.log(JSON.stringify({ snapshots, reads, steps, matches: isDeepStrictEqual(snapshots, expected) }));
window.close();
