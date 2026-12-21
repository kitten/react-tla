import {watchWindowErrors} from '../../../../kit/window-errors.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {check, parseValue} from '../../../../src/models/engine/model-check.mjs';
import {
  assertDOMStamps, domHostRequires, installHostDOM,
  modelTraceAccepted, replayDOMVariants, tlaHostValue as tla,
} from '../../../../kit/host-replay.mjs';

const [source, mode] = process.argv.slice(2);
const read = file => readFileSync(new URL(file, import.meta.url), 'utf8').trim();
if (source === undefined) {
  replayDOMVariants(import.meta.url);
} else {
  assert.ok(['main', 'release'].includes(source));
  assert.equal(process.env.NODE_ENV, mode);
  const {published, require} = domHostRequires(source);
  if (source === 'main') assertDOMStamps();
  const window = installHostDOM(published, '<main></main>');
  const checkWindowErrors = watchWindowErrors(window);
  const {createElement: h} = require('react');
  const {flushSync} = require('react-dom');
  const {createRoot} = require('react-dom/client');
  const container = document.querySelector('main');
  const root = createRoot(container);
  const events = [];
  const changeCapture = [];
  const record = event => events.push({type: event.type, phase: event.nativeEvent.eventPhase});
  flushSync(() => root.render(h('input', {
    onClick: record, onFocus: record, onScroll: record,
    onInputCapture: record, onInput: record, onChange: record,
    onChangeCapture: event => changeCapture.push({type: event.type, phase: event.nativeEvent.eventPhase}),
  })));
  const node = container.firstChild;
  const fire = (kind, phase, {button = 0, changed = false, simpleListener = true, changeListener = false} = {}) => ({
    kind, phase, button, changed, simpleListener, changeListener,
  });
  const traces = [];
  function observe(native, inputs) {
    events.length = 0;
    node.dispatchEvent(native);
    const phases = {capture: 1, bubble: native.bubbles ? 3 : 2};
    assert.ok(events.every(event => Object.values(phases).includes(event.phase)));
    for (const input of inputs) {
      assert.equal(input.kind, native.type, 'Wrong plugin native event');
      assert.equal(input.button, native.button ?? 0, 'Wrong plugin native button');
      traces.push({input, output: events.filter(event => event.phase === phases[input.phase]).map(event => event.type)});
    }
  }
  observe(new window.MouseEvent('click', {bubbles: true}), [fire('click', 'bubble')]);
  observe(new window.MouseEvent('click', {bubbles: true, button: 2}), [fire('click', 'bubble', {button: 2})]);
  observe(new window.FocusEvent('focusin', {bubbles: true}), [fire('focusin', 'bubble')]);
  observe(new window.Event('scroll'), [fire('scroll', 'bubble')]);
  // Use the native setter to simulate a browser edit outside React's tracker.
  Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set.call(node, 'edited');
  observe(new window.Event('input', {bubbles: true}),
    ['capture', 'bubble'].map(phase => fire('input', phase, {changed: true, changeListener: true})));
  assert.deepEqual(changeCapture, [{type: 'change', phase: 3}]);
  observe(new window.Event('input', {bubbles: true}), [fire('input', 'bubble', {changeListener: true})]);
  assert.equal(changeCapture.length, 1);

  const accepted = [];
  async function accepts({input, output}) {
    const config = read('DOMPlugins.cfg').replace('SPECIFICATION Spec', 'SPECIFICATION TraceSpec')
      .replace(/^INVARIANTS .*$/m, 'INVARIANT NeverAccepted');
    const trace = `---- MODULE DOMPluginReplay ----
EXTENDS DOMPlugins
VARIABLE done
TraceInit == Init /\\ done = FALSE
TraceNext ==
  /\\ ~done /\\ done' = TRUE
  /\\ Deliver(${tla(input)})
  /\\ emitted' = ${tla(output)}
  /\\ UNCHANGED remaining
TraceSpec == TraceInit /\\ [][TraceNext]_<<vars,done>>
NeverAccepted == ~done
====
`;
    const result = await check({source: trace, config, loadModule: name =>
      ['DOMPlugins', 'DOMPluginContract'].includes(name) ? read(name + '.tla') : undefined});
    if (!modelTraceAccepted(result)) return false;
    assert.deepEqual(result.violation.trace.map(({state}) => state.done), [false, true],
      'Incomplete acceptance trace: plugin delivery');
    const {state} = result.violation.trace[1];
    assert.deepEqual(state.event, parseValue(tla(input)), 'Wrong plugin input');
    assert.deepEqual(state.emitted, parseValue(tla(output)), 'Wrong plugin output');
    accepted.push(input);
    return true;
  }
  for (const trace of traces) {
    assert.ok(await accepts(trace), `Plugin trace rejected ${JSON.stringify(trace)}`);
  }
  const cases = accepted.map(input => {
    const {kind, phase, button, changed, simpleListener, changeListener} = input;
    assert.ok(simpleListener);
    assert.equal(changeListener, kind === 'input');
    return [kind, phase, button, changed];
  });
  assert.deepEqual(cases, [
    ['click', 'bubble', 0, false], ['click', 'bubble', 2, false],
    ['focusin', 'bubble', 0, false], ['scroll', 'bubble', 0, false],
    ['input', 'capture', 0, true], ['input', 'bubble', 0, true], ['input', 'bubble', 0, false],
  ], 'Wrong plugin cases');
  const change = traces.find(trace => trace.output.includes('change'));
  assert.ok(change, 'Missing change extraction');
  assert.equal(await accepts({...change, output: [...change.output].reverse()}), false);
  checkWindowErrors();
  console.log(`PASS ${source}/${mode}: ${traces.length} plugin deliveries and reversed extraction control`);
}
