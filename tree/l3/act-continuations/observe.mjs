import {setImmediate} from 'node:timers/promises';
import {classHost} from '../../../harness/adapter/class-host.mjs';
import {source, mode, dev} from '../dom-entry/runtime.mjs';
import {checkObservations} from '../../../src/models/replay/check-observations.mjs';

const traces = [];
const rejects = [];
function record(scenario, values, index, bad) {
  const trace = [{state: {scenario}}, ...values.map((output, i) => ({state: {step: i+1, output}}))];
  traces.push(trace);
  const reject = structuredClone(trace);
  reject[index].state.output = bad;
  rejects.push(reject);
}
const {react, reconciler, root} = classHost({source, mode, hostMode: 'mutation',
  instrumentMain: false});
const {act, use, createElement: h, useEffect} = react;
const mount = child => reconciler.updateContainer(child, root, null, null);
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const errors = [];
const original = console.error;
console.error = format => {
  const type = format.includes('overlapping act') ? 'overlap'
    : format.includes('without await') ? 'async'
    : format.includes('was not awaited') ? 'suspend' : format;
  errors.push(type);
};
function take() { return errors.splice(0); }

async function continuation(late) {
  const events = [];
  const wait = Promise.withResolvers();
  function Reader() {
    events.push('read');
    const value = use(wait.promise);
    events.push(value);
    useEffect(() => { events.push('effect'); }, []);
    return null;
  }
  const scope = act(() => {
    mount(h(Reader));
    return 'done';
  });
  const start = [[...events], take()];
  if (late) await setImmediate();
  const pending = [[...events], take()];
  const complete = Promise.resolve(scope);
  wait.resolve('ready');
  const outcome = await complete;
  record(late ? 'late' : 'resume', [start, pending, [events, take(), outcome]], 3,
    [['read','read','ready'], [], 'done']);
  await act(async () => { mount(null); });
}

async function diagnostics() {
  const warnings = [];
  for (let i = 0; i < 2; ++i) {
    const scope = act(async () => 'done');
    await setImmediate();
    warnings.push([take(), await scope]);
  }
  record('warnings', warnings, 2, [['async'], 'done']);
}

async function rejection() {
  const failure = new Error('expected');
  const log = [];
  try { act(() => { throw failure; }); }
  catch (error) { log.push(['throw', error === failure, take()]); }
  const events = [];
  function Queued() {
    events.push('render');
    useEffect(() => { events.push('effect'); }, []);
    return null;
  }
  try { await act(async () => { mount(h(Queued)); throw failure; }); }
  catch (error) { log.push(['reject', error === failure, take(), [...events]]); }
  log.push([await act(async () => 'recovered'), take(), [...events]]);
  record('reject', log, 2, ['reject', false, [], []]);
}

async function overlap(nested) {
  const a = Promise.withResolvers(), b = Promise.withResolvers();
  const first = Promise.resolve(act(async () => a.promise));
  const second = Promise.resolve(act(async () => b.promise));
  if (nested) {
    b.resolve('second');
    const inner = [await second, take()];
    a.resolve('first');
    record('nested', [inner, [await first, take()]], 1, ['second', ['overlap']]);
    return;
  }
  a.resolve('first');
  const step = [await first, take()];
  b.resolve('second');
  record('overlap', [step, [await second, take()]], 1, ['first', []]);
}

try {
  if (process.argv[4] !== 'late') record('public', [[typeof act === 'function']], 1, [!dev]);
  if (dev) {
    if (process.argv[4] === 'late') await continuation(true);
    else {
      await continuation(false);
      await rejection();
      await diagnostics();
      await overlap(true);
      await overlap(false);
    }
  }
  checkObservations('l3/act-continuations/ActContinuations', traces, {rejects, configure: text =>
    dev ? text : text.replace('TRUE','FALSE')});
  console.log(JSON.stringify(traces));
} finally {
  console.error = original;
}
