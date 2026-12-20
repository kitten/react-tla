// @ref LLP 0019#b2 @ref LLP 0019#b4
import assert from 'node:assert/strict';
import { setImmediate as turn } from 'node:timers/promises';
import { assertDOMStamps, domHostRequires, installHostDOM } from '../kit/host-replay.mjs';

const [source] = process.argv.slice(2);
assert(['release', 'main'].includes(source));
assert(['development', 'production'].includes(process.env.NODE_ENV));
if (source === 'main') assertDOMStamps();
const { published, require } = domHostRequires(source);
const window = installHostDOM(published, '<main></main>');
const React = require('react');
const { createRoot } = require('react-dom/client');
const { flushSync, version } = require('react-dom');
if (source === 'release') assert.equal(version, '19.3.1');
const h = React.createElement;
const host = document.querySelector('main');
window.customElements.define('price-edit', class extends window.HTMLElement {
  connectedCallback() { this.dispatchEvent(new window.Event('edit', {bubbles: true})); }
});

async function capture(schedule) {
  const events = [], listeners = new Map();
  let value = 0;
  const root = createRoot(host);
  const inputs = [0, 1].map(slot => ({
    get() {
      events.push(['get', slot, value]);
      return value;
    },
    subscribe(listener) {
      assert(!listeners.has(slot));
      listeners.set(slot, listener);
      events.push(['listen', slot]);
      return () => {
        assert.equal(listeners.get(slot), listener);
        listeners.delete(slot);
        events.push(['remove', slot]);
      };
    },
  }));
  function usePassiveOnly(subscribe, get) {
    const [sample, set] = React.useState(get);
    React.useEffect(() => subscribe(() => set(get())), [subscribe, get]);
    return sample;
  }
  const useSample = schedule === 'passive-only' ? usePassiveOnly : React.useSyncExternalStore;
  function Reader({slot}) {
    const {get, subscribe} = inputs[slot];
    const sample = useSample(subscribe, get);
    React.useLayoutEffect(() => {
      if (!slot) events.push(['layout', host.textContent, value]);
    });
    return h('span', null, sample);
  }
  function write() {
    value++;
    events.push(['write', value, listeners.size]);
    for (const notify of listeners.values()) notify();
  }
  host.addEventListener('edit', () => {
    if (schedule === 'cooperative') queueMicrotask(write);
    else write();
  }, {once: true});
  try {
    flushSync(() => root.render(h('div', null, h(Reader, {slot: 0}), h(Reader, {slot: 1}), h('price-edit'))));
    await turn();
    const layout = events.filter(([kind]) => kind === 'layout');
    const deferred = schedule === 'cooperative';
    assert.deepEqual(layout[0], ['layout', '00', deferred ? 0 : 1]);
    assert.deepEqual(layout.slice(1), schedule === 'passive-only' ? [] : [['layout', '11', 1]]);
    assert.deepEqual(events.filter(([kind]) => kind === 'write'), [['write', 1, deferred ? 2 : 0]]);
    assert.equal(listeners.size, 2);
    if (schedule === 'unfenced') {
      for (const slot of inputs.keys()) {
        const installed = events.findIndex(([kind, i]) => kind === 'listen' && i === slot);
        assert.deepEqual(events[installed + 1], ['get', slot, 1]);
      }
    }
  } finally {
    flushSync(() => root.unmount());
  }
  assert.equal(listeners.size, 0);
  assert.deepEqual(events.slice(-2), [['remove', 0], ['remove', 1]]);
  return events;
}

try {
  for (const schedule of ['cooperative', 'unfenced', 'passive-only']) {
    console.log(JSON.stringify({source, version, mode: process.env.NODE_ENV, schedule, events: await capture(schedule)}));
  }
} finally {
  window.close();
}
