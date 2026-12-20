import assert from 'node:assert/strict';
import {PassThrough} from 'node:stream';
import {classHost} from '../../../harness/adapter/class-host.mjs';
import {source, mode, load, checkFlight} from '../dom-entry/runtime.mjs';
import {checkObservations} from '../../../src/models/replay/check-observations.mjs';

const traces = [];
const rejects = [];
function record(dispatcher, values, index, bad) {
  const trace = [{state: {dispatcher}}, ...values.map((ids, i) => ({state: {step: i+1, ids}}))];
  traces.push(trace);
  const reject = structuredClone(trace);
  reject[index].state.ids = bad;
  rejects.push(reject);
}

if (process.execArgv.includes('--conditions=react-server')) {
  checkFlight();
  const {renderToPipeableStream} = load('react-server-dom-webpack/server.node');
  const {createElement: h, useId} = load('react');
  const results = [];
  for (const identifierPrefix of ['one', 'one', 'two']) {
    const ids = [];
    function Pair() {
      const pair = [useId(), useId()];
      ids.push(...pair);
      return pair.join(',');
    }
    const sink = new PassThrough();
    const errors = [];
    let text = '';
    renderToPipeableStream([h(Pair, {key: 1}), h(Pair, {key: 2})], {},
      {identifierPrefix, onError: e => errors.push(e)}).pipe(sink);
    for await (const chunk of sink) text += chunk;
    assert.deepEqual(errors, []);
    assert.equal(ids.length, 4);
    for (const id of ids) assert(text.includes(id));
    results.push(ids);
  }
  record('flight', results, 2, ['_oneS_5_', '_oneS_6_', '_oneS_7_', '_oneS_8_']);
} else {
  for (const hostMode of ['mutation', 'persistence']) {
    const {react, reconciler, root, flush} = classHost({source, mode, hostMode, instrumentMain: false});
    const rows = [];
    function Pair({repeat}) {
      const first = react.useId();
      const second = react.useId();
      const [done, setDone] = react.useState(false);
      if (repeat && !done) setDone(true);
      rows.push([first, second]);
      return null;
    }
    const render = (key, repeat) => {
      reconciler.updateContainer(react.createElement(Pair, {key, repeat}), root, null, null);
      flush();
    };
    render('a', true);
    render('a', false);
    render('b', false);
    assert.throws(react.useId, /Invalid hook call|#321/);
    assert.equal(rows.length, 4);
    rows.push(['invalid']);
    record(hostMode, rows, 2, rows[3]);
    if (source === 'main' && hostMode === 'mutation') {
      const {loadInspector} = await import('../../addons/devtools/inspector.mjs');
      const {inspectHooks, inspectHooksOfFiber} = loadInspector(react);
      const project = tree => tree.filter(hook => hook.name === 'Id').map(hook => hook.value);
      const result = [project(inspectHooks(Pair, {repeat: false})),
        project(inspectHooksOfFiber(root.current.child))];
      record('debug', result, 2, ['', '']);
    }
    reconciler.updateContainer(null, root, null, null);
    flush();
  }
}

checkObservations('l3/id-dispatch/IdDispatch', traces, {rejects});
console.log(JSON.stringify(traces));
