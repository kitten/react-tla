import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {assertDOMStamps, domHostRequires, installHostDOM} from '../../../kit/host-replay.mjs';
import {assertPinnedReactHead, checkObservations} from '../../../src/models/replay/check-observations.mjs';

const [source, mode] = process.argv.slice(2);
assert(['main', 'release'].includes(source));
assert(['development', 'production'].includes(mode));
assert.equal(process.env.NODE_ENV, mode);
const dev = mode === 'development';
const {published, require: load} = domHostRequires(source);
if (source === 'main') {
  assertPinnedReactHead();
  assertDOMStamps();
  for (const pkg of ['react', 'react-dom']) {
    const path = new URL(`../../../.react/source/build/node_modules/${pkg}/package.json`, import.meta.url);
    assert.equal(load.resolve(pkg + '/package.json'), fileURLToPath(path));
  }
} else {
  for (const pkg of ['react', 'react-dom']) assert.equal(load(pkg + '/package.json').version, '19.3.1');
}
assert.equal(createRequire(load.resolve('react-dom')).resolve('react'), load.resolve('react'));
const window = installHostDOM(published);
const dom = load('react-dom');
const head = window.document.head;

const apis = ['preconnect', 'prefetchDNS', 'preinit', 'preinitModule', 'preload', 'preloadModule'];
const hint = (api, dest = '-', cors = '-', options = 'plain', url = 'a') =>
  ({api, url, dest, cors, options});
const plain = (api, url = 'a') => ['preinit', 'preload'].includes(api)
  ? hint(api, 'script', '-', 'plain', url) : hint(api, '-', '-', '-', url);
const rich = (api, dest = '-', url = 'a') => hint(api, dest, 'use-credentials', 'rich', url);
const bad = (api, dest) => hint(api, dest, 'number', 'bad');
const anonymous = hint('preconnect', '-', 'anonymous');
const credentials = rich('preconnect');
const dns = plain('prefetchDNS');
const script = plain('preinit');
const moduleScript = plain('preinitModule');
const style = bad('preinit', 'style');
const scriptLink = plain('preload');
const moduleLink = plain('preloadModule');
const image = rich('preload', 'image');
const worker = rich('preloadModule', 'worker');

// Unique URLs and image sets per pair keep installed nodes and cache keys disjoint.
const pairs = [
  ...apis.map(api => [plain(api, 7), plain(api, '')]),
  ...apis.map(api => [plain(api), plain(api)]),
  ...apis.map(api => [plain(api), plain(api, 'b')]),
  [anonymous, hint('preconnect', '-', 'other')],
  [anonymous, credentials],
  [credentials, plain('preconnect')],
  [hint('preconnect', '-', 'number'), credentials],
  [dns, plain('preconnect')],
  [hint('prefetchDNS', '-', 'anonymous'), dns],
  [hint('prefetchDNS', '-', '-', 'null'), dns],
  [hint('preinit', '-', '-', '-'), hint('preinit', 'font')],
  [rich('preinit', 'style'), style],
  [style, rich('preinit', 'script')],
  [rich('preinit', 'script'), moduleScript],
  [rich('preinitModule', 'script'), script],
  [hint('preinitModule', 'worker'), bad('preinitModule', 'script')],
  [hint('preload', '-', '-', '-'), hint('preload', 'number')],
  [hint('preload', ''), bad('preload', 'script')],
  [rich('preload', 'font'), scriptLink],
  [image, rich('preload', 'image', 'b')],
  [image, {...image, options: 'small'}],
  [rich('preload', 'style'), style],
  [rich('preload', 'script'), script],
  [rich('preload', 'script'), moduleScript],
  [style, rich('preload', 'style')],
  [script, moduleLink],
  [moduleScript, scriptLink],
  [bad('preloadModule', 'number'), worker],
  [worker, scriptLink],
  [worker, script],
  [scriptLink, rich('preloadModule', 'script')],
  [rich('preloadModule', 'script'), moduleScript],
  [rich('preloadModule', 'font'), moduleLink],
];

function invoke(call, paths) {
  const {api, url, dest, cors, options} = call;
  const href = paths[url] ?? url;
  const args = [href];
  const value = token => token === 'number' ? 7 : token;
  if (options === 'null') args.push(null);
  else if (options !== '-') {
    const extra = {integrity: 'hash', nonce: 'salt', fetchPriority: 'high', type: 'text/plain',
      referrerPolicy: 'origin', media: 'print', imageSrcSet: paths.set,
      imageSizes: options === 'small' ? '8px' : '12px', precedence: 'theme', title: 'ignored'};
    const props = {};
    if (dest !== '-') props.as = value(dest);
    if (cors !== '-') props.crossOrigin = value(cors);
    if (options !== 'plain') {
      for (const [key, text] of Object.entries(extra)) props[key] = options === 'bad' ? 7 : text;
    }
    args.push(props);
  }
  const errors = [];
  const saved = console.error;
  console.error = message => errors.push(message);
  try {
    assert.equal(dom[api](...args), undefined);
  } catch (error) {
    assert(error instanceof TypeError);
    assert.match(error.message, /hasOwnProperty/);
    assert.equal(errors.length, 0);
    return 'throw';
  } finally {
    console.error = saved;
  }
  if (!errors.length) return 'ok';
  assert.equal(errors.length, 1);
  assert(errors[0].startsWith('ReactDOM.' + api + '()'), errors[0]);
  return 'warn';
}

function readNode(element, paths) {
  if (!element) return {kind: '-', url: '-', dest: '-', cors: '-', attrs: Array(9).fill('-')};
  const attrs = Object.fromEntries([...element.attributes].map(({name, value}) => [name, value]));
  function take(name) {
    const value = attrs[name] ?? '-';
    delete attrs[name];
    return value;
  }
  let kind, path;
  if (element.localName === 'script') {
    assert.equal(take('async'), '');
    kind = attrs.type === 'module' ? take('type') : 'classic';
    path = take('src');
  } else {
    assert.equal(element.localName, 'link');
    kind = take('rel');
    assert(['preconnect', 'dns-prefetch', 'stylesheet', 'preload', 'modulepreload'].includes(kind));
    path = take('href');
  }
  const url = path === paths.a ? 'a' : path === paths.b ? 'b' : path;
  const dest = take('as'), cors = take('crossorigin');
  const other = ['integrity', 'nonce', 'fetchpriority', 'type', 'referrerpolicy', 'media',
    'imagesrcset', 'imagesizes', 'data-precedence'].map(take);
  if (other[6] === paths.set) other[6] = 'set';
  assert.deepEqual(attrs, {});
  return {kind, url, dest, cors, attrs: other};
}

function observe(pair, index) {
  const paths = {a: '/a' + index, b: '/b' + index, set: '/pic' + index + ' 1x'};
  const trace = [{state: {dev}}];
  for (const item of pair) {
    const before = new Map([...head.childNodes].map(n => [n, n.outerHTML]));
    const outcome = invoke(item, paths);
    for (const [n, html] of before) {
      assert.equal(n.parentNode, head);
      assert.equal(n.outerHTML, html);
    }
    const added = [...head.childNodes].filter(n => !before.has(n));
    assert(added.length <= 1);
    const call = {...item, url: item.url === 7 ? 'number' : item.url};
    trace.push({state: {step: trace.length, call, outcome, node: readNode(added[0], paths)}});
  }
  return trace;
}

// Independently inspect the pinned export after the public DOM runs. Distinguish
// calls filtered by the export from those filtered later by the host.
function probeDispatcher(traces) {
  const internals = dom.__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;
  const saved = internals.d;
  const calls = [];
  internals.d = Object.fromEntries([...'CDSXMLm'].map(key =>
    [key, (...args) => calls.push([key, ...args])]));
  try {
    for (const [i, pair] of pairs.entries()) {
      const paths = {a: '/first', b: '/second', set: '/image 1x'};
      for (const [j, item] of pair.entries()) {
        const state = traces[i][j + 1].state;
        assert.equal(invoke(item, paths), state.outcome);
        assert(calls.length <= 1);
        const [route, href, ...args] = calls.pop() ?? ['-'];
        state.route = route;
        if (route === '-') continue;
        assert.equal(href, paths[item.url] ?? item.url);
        const {dest, options} = item;
        const rich = options === 'rich' || options === 'small';
        const crossOrigin = dest === 'font' || ['anonymous', 'other'].includes(item.cors) ? ''
          : rich ? 'use-credentials' : undefined;
        const base = {crossOrigin, integrity: rich ? 'hash' : undefined, fetchPriority: rich ? 'high' : undefined};
        const scriptProps = {...base, nonce: rich ? 'salt' : undefined};
        const expected = {
          D: [],
          C: [options === '-' ? null : crossOrigin],
          S: [rich ? 'theme' : undefined, base],
          X: [scriptProps],
          M: options === '-' ? [] : [scriptProps],
          m: options === '-' ? [] : [{...scriptProps, as: ['worker', 'font'].includes(dest) ? dest : undefined}],
          L: [dest, {...scriptProps, type: rich ? 'text/plain' : undefined, media: rich ? 'print' : undefined,
            referrerPolicy: rich ? 'origin' : undefined, imageSrcSet: rich ? paths.set : undefined,
            imageSizes: rich ? (options === 'small' ? '8px' : '12px') : undefined}],
        };
        assert.deepEqual(args, expected[route]);
      }
    }
  } finally {
    internals.d = saved;
  }
}

try {
  for (const api of apis) assert.equal(invoke(plain(api), {a: '/before'}), 'ok');
  assert.equal(head.childNodes.length, 0);
  load('react-dom/client');
  const traces = pairs.map(observe);
  assert.equal(window.document.body.childNodes.length, 0);
  const rejects = apis.map(api => {
    const pair = traces.find(([, a, b]) => a.state.call.api === api &&
      a.state.node.kind !== '-' && b.state.call.api === api && b.state.node.kind === '-');
    const copy = structuredClone(pair);
    copy[2].state.node = copy[1].state.node;
    return copy;
  });
  const dnsFailure = structuredClone(traces.find(([, a]) => a.state.call.options === 'null'));
  dnsFailure[1].state.outcome = dev ? 'ok' : 'throw';
  rejects.push(dnsFailure);
  checkObservations('l3/dom-hints/DOMHints', traces, {rejects});
  if (source === 'main') {
    const probed = structuredClone(traces);
    probeDispatcher(probed);
    checkObservations('l3/dom-hints/DOMHints', probed);
  }
  console.log(JSON.stringify({source, mode, traces}));
} finally {
  window.close();
}
