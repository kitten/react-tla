import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {setImmediate} from 'node:timers/promises';
import {installHostDOM} from '../../../kit/host-replay.mjs';
import {checkObservations} from '../../../src/models/replay/check-observations.mjs';
import {source, dev, published, load, project} from './runtime.mjs';

const window = installHostDOM(published);
const {document} = window;
const {createElement: h, Component, useLayoutEffect, useId} = load('react');
const {createPortal, flushSync} = load('react-dom');
const client = load('react-dom/client');
const element = () => document.createElement('div');
const mountComment = document.createComment(' react-mount-point-unstable ');
const invalid = [null, {}, document.createTextNode('x'), document.createComment('ordinary')];
const containerError = /Target container is not a DOM element|#(200|299)\b/;

function portalTrace() {
  const child = h('span');
  const trace = [{state: {op: 'portal', dev}}];
  for (const [target, key] of [[element(), null], [document.createDocumentFragment(), 12], [document, 'd']]) {
    const portal = createPortal(child, target, key);
    const complete = portal.$$typeof === Symbol.for('react.portal') && portal.children === child &&
      portal.containerInfo === target && portal.implementation === null;
    trace.push({state: {phase: 'portal', value: portal.key === null ? 'none' : portal.key, index: trace.length,
      result: complete ? 'record' : 'malformed'}});
  }
  for (const target of [...invalid, mountComment]) assert.throws(() => createPortal(child, target), containerError);
  trace.push({state: {phase: 'invalid', index: trace.length, value: 'rejected'}});
  return trace;
}

function flushTrace() {
  const target = element(), root = client.createRoot(target);
  const trace = [{state: {op: 'flush', dev}}];
  const token = {}, failure = new Error('callback');
  const record = (phase, result) => trace.push({state: {phase, value: target.textContent, result}});
  assert.equal(flushSync(), undefined);
  const returned = flushSync(() => {
    root.render('one');
    record('queued', 'running');
    record('nested', flushSync(() => token) === token ? 'token' : 'lost');
    root.render('two');
    return token;
  });
  record('return', returned === token ? 'token' : 'lost');
  let caught;
  try {
    flushSync(() => {
      root.render('three');
      throw failure;
    });
  } catch (error) { caught = error; }
  record('throw', caught === failure ? 'failure' : 'lost');
  const warnings = [];
  function Inside() {
    useLayoutEffect(() => {
      const inner = flushSync(() => { root.render('four'); return token; });
      record('layout', inner === token ? 'token' : 'lost');
    }, []);
    return 'inside';
  }
  const saved = console.error;
  console.error = msg => warnings.push(msg);
  try {
    flushSync(() => root.render(h(Inside)));
  } finally { console.error = saved; }
  for (const message of warnings) assert.match(message, /flushSync was called from inside/);
  trace.push({state: {phase: 'done', value: target.textContent, warnings: warnings.length}});
  root.unmount();
  return trace;
}

// Both FB exports delegate to the same source. Execute its root and error
// wrappers with the pinned client and an injected dialog that declines logging.
function fbRoots(events) {
  const cwd = new URL('.react/source/', project);
  const strip = createRequire(new URL('package.json', cwd))('flow-remove-types');
  const read = path => execFileSync('git', ['show', 'HEAD:packages/' + path],
    {cwd, encoding: 'utf8'});
  for (const file of ['ReactDOMFB.js', 'ReactDOMFB.modern.js']) {
    assert.match(read('react-dom/src/' + file), /export\s*\{\s*createRoot,\s*hydrateRoot[^}]*\}\s*from '\.\/client\/ReactDOMRootFB'/);
  }
  const flags = read('shared/forks/ReactFeatureFlags.www.js');
  const [, disabled] = flags.match(/disableCommentsAsDOMContainers: boolean = (true|false)/);
  const validator = read('react-dom-bindings/src/client/ReactDOMContainer.js');
  const check = strip(validator.slice(validator.indexOf('export function isValidContainer')),
    {all: true}).toString().replace('export function', 'function');
  const {ELEMENT_NODE, DOCUMENT_NODE, DOCUMENT_FRAGMENT_NODE, COMMENT_NODE} = window.Node;
  const nodeTypes = {ELEMENT_NODE, DOCUMENT_NODE, DOCUMENT_FRAGMENT_NODE, COMMENT_NODE,
    disableCommentsAsDOMContainers: disabled === 'true'};
  const valid = new Function(...Object.keys(nodeTypes), check + '\nreturn isValidContainer;')(...Object.values(nodeTypes));
  for (const node of invalid) assert.equal(valid(node), false);
  const file = read('react-dom/src/client/ReactDOMRootFB.js');
  const part = file.slice(file.indexOf('function wwwOnUncaughtError'), file.indexOf('export function findDOMNode'));
  const code = strip(part, {all: true}).toString().replaceAll('export function', 'function');
  const dialog = {showErrorDialog: event => { events.push(event); return false; }};
  const deps = {createRootImpl: client.createRoot, hydrateRootImpl: client.hydrateRoot,
    noop: () => {}, ReactFiberErrorDialogWWW: dialog, assign: Object.assign};
  const roots = new Function(...Object.keys(deps), '"use strict";\n' + code +
    '\nreturn {createRoot, hydrateRoot};')(...Object.values(deps));
  return {...roots, valid};
}

async function rootTrace(op, strict, mismatch, override) {
  const target = element(), dialogs = [], errors = [], recovered = [];
  const fb = op.startsWith('fb'), hydrate = op.endsWith('hydrate');
  const api = fb ? fbRoots(dialogs) : client;
  const comment = fb ? api.valid(mountComment) : false;
  for (const item of fb ? invalid : [...invalid, mountComment]) assert.throws(() =>
    hydrate ? api.hydrateRoot(item, 'value') : api.createRoot(item), containerError);
  const trace = [{state: {op, dev, strict, mismatch, override}}];
  const options = {identifierPrefix: 'prefix-', unstable_strictMode: strict,
    onRecoverableError: error => recovered.push(error)};
  if (override) Object.assign(options, {
    onCaughtError(error, info) { errors.push({error, ...info}); },
    onUncaughtError(error, info) { errors.push({error, ...info}); },
  });
  let renders = 0, marker;
  function View() {
    const id = useId();
    renders++;
    useLayoutEffect(() => { marker = id; }, [id]);
    return h('span', null, 'ready');
  }
  target.innerHTML = mismatch ? '<span>wrong</span>' : '<span>ready</span>';
  const original = target.firstChild;
  let root;
  flushSync(() => {
    if (hydrate) root = api.hydrateRoot(target, h(View), options);
    else {
      root = api.createRoot(target, options);
      assert.equal(target.firstChild, original);
      assert.equal(root.render(h(View)), undefined);
    }
  });
  for (let i = 0; i < 100 && marker === undefined; i++) await setImmediate();
  assert.equal(target.textContent, 'ready');
  for (const error of recovered) assert.match(error.message, /Hydration failed|#418\b/);
  trace.push({state: {phase: 'mount', comment, retained: original === target.firstChild, renders,
    prefixed: marker.includes('prefix-'), recoveries: recovered.length}});
  const failure = new Error('render');
  function Fail() { throw failure; }
  class Boundary extends Component {
    state = {failed: false};
    static getDerivedStateFromError() { return {failed: true}; }
    render() { return this.state.failed ? 'caught' : this.props.children; }
  }
  for (const caught of [true, false]) {
    flushSync(() => root.render(caught ? h(Boundary, null, h(Fail)) : h(Fail)));
    const events = [...dialogs, ...errors];
    assert.equal(events.length, 1);
    assert.equal(events[0].error, failure);
    assert.equal(events[0].errorBoundary instanceof Boundary, caught);
    assert.equal(typeof events[0].componentStack, 'string');
    trace.push({state: {phase: caught ? 'caught' : 'uncaught',
      value: target.textContent, handler: dialogs.length ? 'dialog' : 'caller'}});
    dialogs.length = errors.length = 0;
  }
  flushSync(() => root.render('again'));
  assert.equal(target.textContent, 'again');
  assert.equal(root.unmount(), undefined);
  assert.equal(root.unmount(), undefined);
  assert.throws(() => root.render('late'), /Cannot update an unmounted root|#409\b/);
  trace.push({state: {phase: 'removed', value: target.textContent, closed: true}});
  const fresh = api.createRoot(target);
  flushSync(() => fresh.render('new'));
  trace.push({state: {phase: 'reused', value: target.textContent}});
  fresh.unmount();
  return trace;
}

try {
  const traces = [portalTrace(), flushTrace()];
  for (const op of ['create', 'hydrate', ...(source === 'main' ? ['fb-create', 'fb-hydrate'] : [])]) {
    for (const strict of [false, true]) {
      traces.push(await rootTrace(op, strict, false, true));
    }
    if (op.endsWith('hydrate')) traces.push(await rootTrace(op, false, true, true));
    if (op.startsWith('fb')) traces.push(await rootTrace(op, false, false, false));
  }
  const rejects = structuredClone(traces);
  rejects[0][2].state.value = 'none';
  rejects[1][4].state.value = 'two';
  for (const trace of rejects.slice(2)) {
    trace[2].state.handler = trace[2].state.handler === 'caller' ? 'dialog' : 'caller';
  }
  checkObservations('l3/dom-entry/DOMEntry', traces, {rejects});
  console.log(JSON.stringify(traces));
} finally {
  window.close();
}
