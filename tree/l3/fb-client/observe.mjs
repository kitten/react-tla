import {watchWindowErrors} from '../../../kit/window-errors.mjs';
import assert from 'node:assert/strict';
import {setImmediate} from 'node:timers/promises';
import {assertDOMStamps, domHostRequires, installHostDOM} from '../../../kit/host-replay.mjs';
import {checkObservations} from '../../../src/models/replay/check-observations.mjs';
import {rootFlush} from './roots.mjs';
import {sourceEntry} from '../hydration-entry/pin.mjs';

const [source, mode] = process.argv.slice(2);
assert(['main', 'release'].includes(source));
assert(['development', 'production'].includes(mode));
assert.equal(process.env.NODE_ENV, mode);
if (source === 'main') assertDOMStamps();
const {published, require: load} = domHostRequires(source);
if (source === 'release') {
  for (const pkg of ['react', 'react-dom']) assert.equal(load(pkg + '/package.json').version, '19.3.1');
}
const window = installHostDOM(published);
const checkWindowErrors = watchWindowErrors(window);
const {createElement: h, createRef, Component, useState} = load('react');
const {DiscreteEventPriority, IdleEventPriority} = load('react-reconciler/constants');

const flushes = [];
async function exercise(fork, api) {
  const classic = fork === 'classic', fb = fork !== 'npm';
  const trace = [{state: {fork, dev: mode === 'development', phase: 'start'}}];
  const record = (phase, result) => trace.push({state: {phase, result}});
  const {findDOMNode: find, flushSync, unstable_createEventHandle: createHandle, unstable_runWithPriority: run} = api;
  record('exports', {find: typeof find, handle: typeof createHandle, priority: typeof run});
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = api.createRoot(container, {unstable_strictMode: true});
  const ref = createRef(), node = createRef();
  class Box extends Component {
    render() {
      if (classic) {
        assert.equal(find(null), null);
        assert.equal(find(container), container);
      }
      return this.props.show ? h('span', {ref: node}, 'child') : null;
    }
  }
  const diagnostics = [];
  const saved = console.error;
  console.error = (message, ...args) => {
    assert(args.includes('Box'));
    if (message.includes('inside its render')) diagnostics.push('render');
    else {
      assert.match(message, /deprecated in StrictMode/);
      assert(args.includes('findDOMNode'));
      diagnostics.push('strict');
    }
  };
  try {
    flushSync(() => root.render(h(Box, {show: true, ref})));
    const box = ref.current;
    assert.equal(node.current, container.firstChild);
    assert(box instanceof Box);
    const lookup = () => classic ? find(box) : node.current;
    const matched = lookup() === container.firstChild && lookup() === node.current;
    flushSync(() => root.render(h(Box, {show: false, ref})));
    const empty = lookup() === null;
    flushSync(() => root.render(null));
    if (classic) {
      assert.throws(() => find(box), /unmounted component/);
      assert.throws(() => find({}), /not be a ReactComponent/);
    }
    record('lookup', {matched, empty, detached: ref.current === null, diagnostics});
  } finally {
    console.error = saved;
  }

  const events = [];
  const receive = label => event => {
    assert.equal(event.type, 'keydown');
    assert.equal(event.currentTarget, label === 'window' ? window : container.firstChild);
    events.push(label);
  };
  flushSync(() => root.render(h('button', {onKeyDown: receive('prop')}, 'hit')));
  const target = container.firstChild;
  let removeFirst, removeSecond, removeCapture, removeWindow;
  if (fb) {
    assert.throws(() => createHandle('unknown-event'), /not an event known/);
    const bubble = createHandle('keydown');
    assert.throws(() => bubble(target, null), /invalid callback/);
    assert.throws(() => bubble({}, () => {}), /invalid target/);
    removeCapture = createHandle('keydown', {capture: true})(target, receive('capture'));
    removeFirst = bubble(target, receive('first'));
    removeSecond = bubble(target, receive('second'));
    removeWindow = bubble(window, receive('window'));
  }
  function press(phase) {
    target.dispatchEvent(new window.KeyboardEvent('keydown', {bubbles: true}));
    record(phase, events.splice(0));
  }
  press('registered');
  removeFirst?.();
  removeFirst?.();
  press('partial');
  removeCapture?.();
  removeSecond?.();
  removeWindow?.();
  press('disposed');

  let append;
  function Output() {
    const [text, set] = useState('');
    append = c => set(previous => previous + c);
    return h('div', null, text);
  }
  flushSync(() => root.render(h(Output)));
  const value = {}, failure = new Error('nested');
  if (fb) {
    assert.equal(run(IdleEventPriority, () => {
      append('A');
      assert.throws(() => run(DiscreteEventPriority, () => {
        append('B');
        throw failure;
      }), e => e === failure);
      append('C');
      return value;
    }), value);
    append('D');
  } else {
    append('A');
    flushSync(() => append('B'));
    append('C');
  }
  flushSync();
  record('sync', [...container.textContent]);
  for (let turn = 0; turn < 100 && container.textContent !== (fb ? 'ABCD' : 'ABC'); turn++) await setImmediate();
  record('settled', [...container.textContent]);
  root.unmount();
  container.remove();
  flushes.push(await rootFlush(fork, api, load('react'), load('react-reconciler/constants')));
  return trace;
}

try {
  const traces = [await exercise('npm', {...load('react-dom'), ...load('react-dom/client')})];
  if (source === 'main') {
    for (const modern of [false, true]) {
      const name = 'react-dom/src/ReactDOMFB' + (modern ? '.modern' : '');
      traces.push(await exercise(modern ? 'modern' : 'classic', await sourceEntry(name, mode, modern)));
    }
  }
  const rejects = traces.flatMap(trace => [
    [2, {...trace[2].state.result, matched: false}], [5, ['window']], [6, ['A', 'B', 'C']],
  ].map(([i, result]) => {
    const bad = structuredClone(trace);
    bad[i].state.result = result;
    return bad;
  }));
  checkObservations('l3/fb-client/FBClient', traces, {rejects});
  checkWindowErrors();
  console.log(JSON.stringify({source, mode, traces, flushes, rejected: rejects.length}));
} finally {
  window.close();
}
