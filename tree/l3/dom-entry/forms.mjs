import assert from 'node:assert/strict';
import {setImmediate} from 'node:timers/promises';
import {installHostDOM} from '../../../kit/host-replay.mjs';
import {checkObservations} from '../../../src/models/replay/check-observations.mjs';
import {dev, published, load} from './runtime.mjs';
import {hostTraces} from './host.mjs';

const traces = await hostTraces();
const window = installHostDOM(published);
globalThis.FormData = window.FormData;
const {createElement: h, useLayoutEffect, startTransition} = load('react');
const {createRoot} = load('react-dom/client');
const {useFormStatus, flushSync, requestFormReset} = load('react-dom');

async function observe(scenario) {
  const target = document.createElement('section');
  document.body.appendChild(target);
  const root = createRoot(target);
  const trace = [{state: {dev, scenario}}];
  const {promise, resolve} = Promise.withResolvers();
  const warnings = [];
  let status, outside, submitted, dispatches = 0, resets = 0;
  function action(data) {
    dispatches++;
    submitted = data;
    return promise;
  }
  function Reader({inside}) {
    const value = useFormStatus();
    useLayoutEffect(() => {
      if (inside) status = value;
      else outside = value;
    });
    return null;
  }
  const saved = console.error;
  console.error = message => warnings.push(message);
  try {
    flushSync(() => root.render(h('div', null, h(Reader, {inside: false}),
      h('form', {action}, h('input', {name: 'amount', defaultValue: '3'}), h(Reader, {inside: true})))));
    const form = target.querySelector('form');
    const input = target.querySelector('input');
    form.addEventListener('reset', () => { resets++; });
    const idle = {pending: false, data: null, action: null, method: null};
    const record = phase => {
      assert.deepEqual(outside, idle);
      if (status.pending) {
        assert.equal(status.action, action);
        assert.equal(status.data, submitted);
      } else assert.deepEqual(status, idle);
      trace.push({state: {phase, value: input.value, resets, calls: dispatches, warnings: warnings.length,
        pending: status.pending, amount: status.data?.get('amount') ?? '-', method: status.method ?? '-'}});
    };
    input.value = '7';
    record('mounted');
    if (scenario === 'submit') {
      const event = new window.SubmitEvent('submit', {bubbles: true, cancelable: true});
      assert.equal(form.dispatchEvent(event), false);
      assert.equal(event.defaultPrevented, true);
      for (let i = 0; i < 100 && !status.pending; i++) await setImmediate();
      record('pending');
      resolve();
    } else {
      const invalid = /Invalid form element|#522\b/;
      assert.throws(() => requestFormReset(input), invalid);
      assert.throws(() => requestFormReset(document.createElement('form')), invalid);
      const reset = () => {
        assert.equal(requestFormReset(form), undefined);
        record('request');
      };
      if (scenario === 'transition') startTransition(reset);
      else flushSync(reset);
    }
    for (let i = 0; i < 100 && !resets; i++) await setImmediate();
    record('settled');
    for (const message of warnings) assert.match(message, /requestFormReset was called outside/);
    return trace;
  } finally {
    console.error = saved;
    root.unmount();
    target.remove();
  }
}
try {
  for (const scenario of ['transition', 'outside', 'submit']) traces.push(await observe(scenario));
  const rejects = structuredClone(traces);
  for (const trace of rejects) {
    const end = trace.at(-1).state;
    if (trace[0].state.scenario === 'nullIdle') end.errors = 0;
    else if (trace[0].state.scenario === 'submit') trace[2].state.amount = '3';
    else end.resets = 1 - end.resets;
  }
  checkObservations('l3/dom-entry/DOMForms', traces, {rejects});
  console.log(JSON.stringify(traces));
} finally {
  window.close();
}
