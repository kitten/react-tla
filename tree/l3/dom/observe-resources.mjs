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
const { window } = new JSDOM('<!doctype html><div id="root"></div>');
const checkWindowErrors = watchWindowErrors(window);
Object.assign(globalThis, { window, document: window.document,
  matchMedia: query => ({ matches: query !== 'not all' }) });
const container = document.getElementById('root');

const require = main ? createRequire(new URL('.react/source/build/node_modules/react/package.json', root)) : published;
if (main) {
  const pin = readFileSync(new URL('react.sha', root), 'utf8');
  for (const stamp of ['built', 'dom']) assert.equal(readFileSync(new URL(`.react/${stamp}.sha`, root), 'utf8'), pin);
} else {
  for (const name of ['react','react-dom','react-reconciler','scheduler']) {
    assert.equal(require(name + '/package.json').version, dependencies[name]);
  }
}
assert.equal(published('jsdom/package.json').version, dependencies.jsdom);
const React = require('react');
const { createElement: h, Activity, startTransition } = React;
const { flushSync } = require('react-dom');
let client;
if (mutant) {
  assert.ok(main);
  const filename = fileURLToPath(new URL(`.react/source/build/node_modules/react-dom/cjs/react-dom-client.${mode}.js`, root));
  client = compileHostBundle(filename, readFileSync(mutant, 'utf8'));
} else client = require('react-dom/client');

const resources = new Map(), nodes = new Map(), concrete = new Map();
const inputPayloads = new Map();
const steps = [], queries = [], snapshots = [], reads = [];
const waiting = new Set();
let phase = 'idle', waiter;
const location = resource => !resource.instance ? 'absent'
  : resource.instance.isConnected ? 'installed' : 'prepared';
const readPayload = node => node.localName === 'meta' ? node.content : node.textContent;
// @ref LLP 0074#b5
function inputPayload(tag, props, previous = '') {
  if (tag === 'meta') {
    const value = props.content;
    return value == null || ['boolean','function','symbol'].includes(typeof value) ? '' : String(value);
  }
  const value = props.children;
  return ['string','number','bigint'].includes(typeof value) ? String(value) : previous;
}
function record(op, key = '', kind = '') {
  steps.push({ call: { op, key, kind }, resources: [...resources].map(([key,r]) => ({
    key, value: { kind: r.type, users: r.count, location: location(r) },
  })), attached: [...nodes].filter(([,n]) => n.parentNode === document.head).map(([key,node]) => ({ key, value: readPayload(node) })) });
}
const settle = () => {
  if (phase !== 'layout') return;
  record('settle');
  phase = 'idle';
};
function installations() {
  // All the links in a batch can be inserted together between host calls.
  // The suspension fixture projects a single matching stylesheet.
  for (const key of waiting) {
    if (location(resources.get(key)) === 'installed') {
      waiting.delete(key);
      record('install', key);
    }
  }
}
function remember(key, resource) {
  const previous = concrete.get(key);
  if (previous) assert.equal(resource.instance, previous, 'Resource identity changed');
  if (resource.instance) concrete.set(key, resource.instance);
}
if (main) globalThis.__rtlaObserveDOMResources = (name, [a,b,c,d], result) => {
  switch (name) {
    case 'getResource': {
      settle();
      if (!result) return;
      const key = result.type === 'void' ? 'void:' + resources.size
        : (result.type === 'script' ? 'script:' + c.src : 'style:' + c.href);
      assert.ok(!resources.has(key) || resources.get(key) === result, 'Lookup failed to intern a resource');
      resources.set(key, result);
      remember(key, result);
      record('lookup', key, result.type);
      break;
    }
    case 'createHoistableInstance': {
      assert.ok(![...nodes.values()].includes(result));
      const key = 'metadata:' + nodes.size;
      nodes.set(key, result);
      assert.equal(result.parentNode, null);
      const payload = inputPayload(a, b);
      inputPayloads.set(key, payload);
      record('create', key, payload);
      break;
    }
    case 'prepareForCommit':
      settle();
      record('prepare');
      phase = 'mutation';
      break;
    case 'resetAfterCommit':
      record('reset');
      phase = 'layout';
      break;
    case 'getHoistableRoot':
      assert.equal(result, document);
      break;
    case 'prepareToCommitHoistables':
      assert.equal(phase, 'mutation');
      break;
    case 'isHostHoistableType':
      if (['style','script','title','meta','link'].includes(a))
        queries.push([a, result]);
      break;
    case 'mountHoistable':
    case 'unmountHoistable':
    case 'commitUpdate': {
      const node = name === 'mountHoistable' ? c : a;
      const key = [...nodes].find(([,n]) => n === node)?.[0];
      if (name === 'commitUpdate' && key === undefined) return;
      assert.ok(key, 'Unknown hoisted node');
      if (name === 'mountHoistable') assert.equal(node.parentNode, document.head);
      if (name === 'unmountHoistable') assert.equal(node.parentNode, null);
      if (name === 'commitUpdate') {
        const payload = inputPayload(b, d, inputPayloads.get(key));
        inputPayloads.set(key, payload);
        record('update', key, payload);
      } else record(name === 'mountHoistable' ? 'attach' : 'detach', key);
      break;
    }
    case 'acquireResource':
    case 'releaseResource': {
      const resource = name === 'acquireResource' ? b : a;
      const key = [...resources].find(([,r]) => r === resource)?.[0];
      assert.ok(key, 'Unknown shared resource');
      remember(key, resource);
      if (name === 'acquireResource') assert.equal(result, resource.instance);
      record(name === 'acquireResource' ? 'acquire' : 'release', key);
      break;
    }
    case 'mayResourceSuspendCommit':
      assert.equal(result, a.type === 'stylesheet' && location(a) !== 'installed');
      break;
    case 'preloadResource':
      queries.push(['preload', result]);
      break;
    case 'startSuspendingCommit':
      settle();
      assert.equal(waiter, undefined);
      waiter = result;
      record('beginWait');
      break;
    case 'suspendResource': {
      assert.equal(a, waiter);
      if (c.type !== 'stylesheet' || location(c) !== 'prepared') return;
      const key = [...resources].find(([,r]) => r === c)?.[0];
      assert.ok(key);
      waiting.add(key);
      remember(key, c);
      record('stage', key);
      break;
    }
    case 'waitForCommitToBeReady':
    case 'ready':
    case 'cancel':
      assert.equal(a, waiter);
      installations();
      if (name === 'waitForCommitToBeReady' && result !== null) return;
      waiting.clear();
      waiter = undefined;
      record('endWait');
      break;
  }
};

const renderer = client.createRoot(container);
const head = () => [...document.head.children].map(n => n.outerHTML);
const sample = () => {
  if (main) { installations(); settle(); }
  snapshots.push({ body: container.textContent, head: head() });
};
const render = element => { flushSync(() => renderer.render(element)); sample(); };
const sleep = () => new Promise(resolve => setTimeout(resolve, 5));
async function until(condition) {
  for (let i = 0; i < 200; i++) {
    if (condition()) return;
    await sleep();
  }
  assert.fail('Timed out waiting for fixture milestone');
}
const inline = (key, href, precedence) => h('style', { key, href, precedence }, '.sample{}');
const script = key => h('script', { key, src: '/shared.js', async: true });
const sheet = (href, media) => h('link', { key: href, rel: 'stylesheet', href, precedence: 'high', media });
const find = selector => document.head.querySelector(selector);
switch (fixture) {
  case 'shared-lifetime': {
    const many = n => Array.from({ length: n }, (_, i) =>
      [inline('s' + i, 'one', 'base'), script('j' + i)]).flat();
    render(many(2));
    const style = find('style[data-href=one]'), js = find('script[src="/shared.js"]');
    assert.ok(style && js);
    assert.equal(document.head.children.length, 2);
    render(many(1));
    render(null);
    render(many(1));
    assert.equal(find('style[data-href=one]'), style);
    assert.equal(find('script[src="/shared.js"]'), js);
    assert.ok(snapshots.every(s => s.head.length === 2));
    render([inline('last', 'one', 'base'), inline('next', 'two', 'high'),
      inline('group', 'three', 'base'), h('style', { key: 'ordinary' }, '.local{}')]);
    assert.deepEqual([...document.head.querySelectorAll('style')].map(n => n.dataset.href), ['one','three','two']);
    assert.equal(container.querySelector('style').textContent, '.local{}');
    break;
  }
  case 'metadata': {
    const metadata = title => [h('title', { key: 'title' }, title),
      h('meta', { key: 'meta', name: 'sample', content: title }),
      h('meta', { key: 'local', itemProp: 'name', content: 'local' })];
    render(metadata('first'));
    const title = find('title'), meta = find('meta');
    assert.equal(document.title, 'first');
    assert.ok(container.querySelector('meta[itemprop]'));
    render(metadata('second'));
    assert.equal(document.title, 'second');
    assert.equal(find('title'), title);
    assert.equal(find('meta'), meta);
    assert.equal(meta.content, 'second');
    render(null);
    assert.equal(document.head.children.length, 0);
    break;
  }
  case 'scalar-metadata': {
    const metadata = (content, title, flag) => [h('title', { key: 'title' }, title),
      h('meta', { key: 'meta', name: 'scalar', content, 'data-flag': flag })];
    render(metadata(1, 10, true));
    const meta = find('meta'), title = find('title');
    assert.equal(meta.getAttribute('content'), '1');
    assert.equal(meta.dataset.flag, 'true');
    assert.equal(title.textContent, '10');
    for (const [content, child, flag, attribute, text] of [
      [2, 20, false, '2', '20'],
      [9007199254740993n, 9007199254740995n, true, '9007199254740993', '9007199254740995'],
      [true, false, false, null, '9007199254740995'],
      [null, true, true, null, '9007199254740995'],
    ]) {
      render(metadata(content, child, flag));
      assert.equal(find('meta'), meta);
      assert.equal(find('title'), title);
      assert.equal(meta.getAttribute('content'), attribute);
      assert.equal(meta.content, attribute ?? '');
      assert.equal(meta.dataset.flag, flag ? 'true' : 'false');
      assert.equal(title.textContent, text);
    }
    render(null);
    assert.equal(meta.parentNode, null);
    assert.equal(title.parentNode, null);
    break;
  }
  case 'scalar-style': {
    const style = (href, children, flag) => h('style', {
      key: href, href, precedence: 'base', 'data-flag': flag,
    }, children);
    render([style('number', 12.5, true), style('bigint', 9007199254740993n, false),
      style('boolean', true, true)]);
    const styles = [...document.head.querySelectorAll('style')];
    assert.deepEqual(styles.map(n => [n.dataset.href, n.textContent, n.dataset.flag]), [
      ['number', '12.5', 'true'], ['bigint', '9007199254740993', 'false'], ['boolean', '', 'true'],
    ]);
    const assertRetained = () => {
      assert.equal(document.head.children.length, styles.length);
      for (const node of styles) assert.equal(find(`style[data-href="${node.dataset.href}"]`), node);
    };
    render([style('number', 42, false)]);
    assertRetained();
    assert.equal(styles[0].textContent, '12.5');
    assert.equal(styles[0].dataset.flag, 'true');
    render(null);
    assertRetained();
    break;
  }
  case 'activity': {
    function EarlierSibling() {
      React.useLayoutEffect(() => { reads.push(document.title); }, []);
      return null;
    }
    const tree = mode => h(Activity, { mode }, h(EarlierSibling), h('title', null, 'visible'),
      inline('inline', 'one', 'base'), h('span', null, 'body'));
    render(tree('visible'));
    const title = find('title'), style = find('style');
    assert.ok(title && style);
    render(tree('hidden'));
    assert.equal(title.parentNode, null);
    assert.equal(find('style'), style);
    render(tree('visible'));
    assert.equal(find('title'), title);
    assert.deepEqual(reads, ['visible','']);
    assert.equal(find('style'), style);
    render(null);
    assert.equal(find('title'), null);
    assert.equal(find('style'), style);
    break;
  }
  case 'stylesheet-cancel':
  case 'stylesheet-wait': {
    render(h('span', null, 'before'));
    startTransition(() => renderer.render([sheet('/wait.css'), h('span', { key: 'body' }, 'after')]));
    const preload = () => find('link[rel=preload][href="/wait.css"]');
    const link = () => find('link[rel=stylesheet][href="/wait.css"]');
    // React can yield between creating the preload and staging the sheet.
    // The pinned renderer exposes the suspension that this fixture drives.
    await until(() => preload() && (!main || waiting.has('style:/wait.css')));
    assert.equal(container.textContent, 'before');
    assert.equal(link(), null);
    sample();
    if (fixture === 'stylesheet-cancel') {
      const cancellation = steps.length;
      render(h('span', null, 'replacement'));
      preload().dispatchEvent(new window.Event('load'));
      // The replacement cancels the staged sheet. The remaining transition
      // can run later, after the DOM already shows the replacement.
      if (main) {
        await until(() => waiter === undefined &&
          steps.slice(cancellation).some(({ call }) => call.op === 'beginWait'));
      } else {
        await sleep(); // The release exposes only the public DOM snapshot.
      }
      assert.equal(link(), null);
      assert.equal(container.textContent, 'replacement');
      sample();
      break;
    }
    preload().dispatchEvent(new window.Event('load'));
    await until(link);
    assert.equal(container.textContent, 'before');
    sample();
    const loaded = link();
    loaded.dispatchEvent(new window.Event('load'));
    await until(() => container.textContent === 'after');
    sample();
    assert.ok(link() === loaded, 'The installed stylesheet was replaced during commit');
    render(null);
    assert.ok(link() === loaded, 'The installed stylesheet was lost on release');
    break;
  }
  default: assert.fail(fixture);
}
checkWindowErrors();
console.log(JSON.stringify({ steps, queries, snapshots, reads }));
window.close();
// React's cancelled and settled resource timers may outlive this in-process DOM.
process.exit(0);
