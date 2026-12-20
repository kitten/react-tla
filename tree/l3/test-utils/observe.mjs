import assert from 'node:assert/strict';
import {domHostRequires, installHostDOM} from '../../../kit/host-replay.mjs';
import {checkObservations} from '../../../src/models/replay/check-observations.mjs';
import {sourceEntry} from '../hydration-entry/pin.mjs';
import {dependencies, tools} from '../test-output/deps.mjs';

const [source, mode] = process.argv.slice(2);
assert.equal(process.env.NODE_ENV, mode);
const {require: load, published} = domHostRequires(source);
const deps = dependencies(load);
if (source === 'release') {
  for (const name of ['react', 'react-dom']) assert.equal(load(name + '/package.json').version, '19.3.1');
}
const traces = [];
const rejects = [];
function observe(phase, result, change) {
  const trace = [{state: {phase: 'start', result: []}}, {state: {phase, result}}];
  traces.push(trace);
  const bad = structuredClone(trace);
  Object.assign(bad[1].state.result, change);
  rejects.push(bad);
}

const {waitForSuspense} = await sourceEntry('react-suspense-test-utils/index', mode, true, deps);
const internals = deps.react.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;
const previous = internals.A;
let allocated = 0;
const resource = () => ++allocated;
for (const phase of ['resolve', 'reject']) {
  const ids = [];
  const pending = waitForSuspense(() => {
    const current = internals.A;
    assert.notEqual(current, previous);
    ids.push(current.getCacheForType(resource));
    if (ids.length === 1) throw phase === 'resolve' ? Promise.resolve() : Promise.reject(Error('retry'));
    return deps.react.createElement('span', null, 'done');
  });
  assert.equal(internals.A, previous);
  const element = await pending;
  assert(deps.react.isValidElement(element));
  const value = element.props.children;
  const error = Error('ordinary');
  await assert.rejects(waitForSuspense(() => {throw error;}), caught => caught === error);
  observe(phase, {ids, value, restored: internals.A === previous}, {restored: false});
}

const window = installHostDOM(published);
try {
  Object.defineProperty(globalThis, 'navigator', {value: window.navigator, configurable: true});
  Object.assign(globalThis, {HTMLElement: window.HTMLElement, FocusEvent: window.FocusEvent, jest: tools('jest-mock')});
  const events = await sourceEntry('dom-event-testing-library/index', mode, true, deps);
  const {flushSync} = load('react-dom');
  const {createRoot} = load('react-dom/client');
  const container = window.document.createElement('div');
  window.document.body.appendChild(container);
  const root = createRoot(container);
  const log = [];
  const record = e => log.push(e.type);
  const button = label => deps.react.createElement('button', {
    onClick: e => log.push('click-' + e.detail),
    onPointerDown: record, onPointerUp: record, onMouseDown: record, onMouseUp: record,
    onKeyDown: e => log.push(e.key),
  }, label);
  flushSync(() => root.render(button('before')));
  const target = events.createEventTarget(container.firstChild);
  for (const pointer of [true, false]) {
    events.setPointerEvent(pointer);
    target.pointerdown({pointerType: 'mouse'});
    target.pointerup({pointerType: 'mouse'});
    target.keydown({key: 'Enter'});
    target.virtualclick();
    observe(pointer ? 'pointer' : 'fallback', {log: log.splice(0)}, {log: []});
  }

  const scheduler = deps['scheduler/unstable_mock'];
  const jsdom = ['generated/DOMException', 'helpers/node', 'helpers/runtime-script-errors', 'helpers/shadow-dom'];
  const external = {...deps, '@jest/expect-utils': tools('@jest/expect-utils'),
    'node:worker_threads': tools('node:worker_threads')};
  for (const file of jsdom) {
    const name = 'jsdom/lib/jsdom/living/' + file;
    external[name] = tools(name);
  }
  const utils = await sourceEntry('internal-test-utils/index', mode, true, external);
  scheduler.log('left');
  await assert.rejects(utils.waitForAll([]), /not empty/);
  scheduler.log('actual');
  assert.throws(() => utils.assertLog(['wrong']), /Expected sequence/);
  utils.assertLog([]);
  const order = [];
  Promise.resolve().then(() => {
    order.push('microtask');
    scheduler.unstable_scheduleCallback(scheduler.unstable_NormalPriority, () => {
      flushSync(() => root.render(button('after')));
      scheduler.log(container.textContent);
      order.push('task');
    });
  });
  await utils.waitForAll(['after']);
  observe('tasks', {order, text: container.textContent, drained: scheduler.unstable_clearLog()}, {text: 'before'});
  root.unmount();
} finally {
  window.close();
}
checkObservations('l3/test-utils/TestUtils', traces, {rejects});
console.log(JSON.stringify({source, mode, traces, rejected: rejects.length}));
