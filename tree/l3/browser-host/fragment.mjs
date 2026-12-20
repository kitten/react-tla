import {runBrowser} from './browser.mjs';
import {checkObservations} from '../../../src/models/replay/check-observations.mjs';

async function observe() {
  const {createElement: h, createRef, Fragment, Activity} = React;
  const {flushSync, createPortal} = DOM;
  const root = Client.createRoot(document.querySelector('main'));
  const portal = document.querySelector('aside');
  const ref = createRef();
  const button = id => h('button', {key: id, id,
    style: {display: 'block', width: id === 'a' ? 80 : id === 'b' ? 90 : 100, height: 20}}, id);
  const render = (hidden, extra) => flushSync(() => root.render(
    h(Fragment, {ref}, button('a'), h(Activity, {mode: hidden ? 'hidden' : 'visible'}, button('b')),
      createPortal(button('p'), portal), extra && button('c'))));
  render(false, false);
  const handle = ref.current;
  const controller = new AbortController();
  let aborted = 0;
  const live = [];
  handle.addEventListener('sample', () => aborted++, {signal: controller.signal});
  handle.addEventListener('sample', event => live.push(event.currentTarget.id));
  const observed = new Set();
  const observer = new ResizeObserver(entries => {
    for (const entry of entries) observed.add(entry.target.id);
  });
  const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
  async function advancedFrame() {
    const first = await frame();
    for (let attempt = 0; attempt < 4; attempt++) {
      const next = await frame();
      if (next !== first) return next > first;
    }
    return false;
  }
  handle.observeUsing(observer);
  const nodes = ['a', 'b', 'p'].map(id => document.getElementById(id));
  const dispatch = () => { for (const node of nodes) node.dispatchEvent(new Event('sample')); };
  const trace = [];
  async function take(phase) {
    const advanced = await advancedFrame();
    dispatch();
    trace.push({phase, advanced, delivered: live.splice(0), aborted, observed: [...observed].sort(), same: handle === ref.current,
      widths: ref.current?.getClientRects().map(rect => rect.width) ?? [],
      visible: nodes.map(node => node.getBoundingClientRect().height > 0)});
    observed.clear();
  }
  await take('mount');
  const focus = [];
  for (const method of ['focus', 'focusLast', 'blur']) {
    handle[method]();
    focus.push(document.activeElement.id || document.activeElement.localName);
  }
  controller.abort();
  render(true, true);
  nodes.push(document.getElementById('c'));
  await take('hide');
  render(false, true);
  await take('reveal');
  handle.unobserveUsing(observer);
  nodes[0].style.width = '110px';
  await take('resize');
  root.unmount();
  await take('unmount');
  observer.disconnect();
  trace[0].focus = focus;
  trace.at(-1).clear = ref.current === null;
  return [{state: {phase: 'start'}}, ...trace.map(state => ({state}))];
}
await runBrowser(observe, trace => {
  const rejects = Array.from({length: 4}, () => structuredClone(trace));
  rejects[0].at(-1).state.delivered = ['a'];
  rejects[1][2].state.aborted++;
  rejects[2][4].state.observed = ['a'];
  rejects[3][1].state.advanced = false;
  checkObservations('l3/browser-host/FragmentBrowser', [trace], {rejects});
});
