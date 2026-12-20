import {runBrowser} from './browser.mjs';
import {checkObservations} from '../../../src/models/replay/check-observations.mjs';

async function observe() {
  const {createElement: h} = React;
  const target = document.querySelector('main');
  const root = Client.createRoot(target);
  const log = [];
  const record = event => log.push(event.type);
  const input = h('input', {
    name: 'amount', defaultValue: 'a',
    onInput: record, onChange: record, onSelect: record,
    onCompositionStart: record, onCompositionUpdate: record, onCompositionEnd: record,
  });
  const action = data => { log.push('action-' + data.get('amount')); };
  const button = id => h('button', {id, type: 'button', onMouseEnter: record, onMouseLeave: record}, id);
  DOM.flushSync(() => root.render(h('form', {action, onSubmit: record}, input, button('x'), button('y'))));
  const control = target.querySelector('input');
  const [x, y] = target.querySelectorAll('button');
  const form = target.querySelector('form');
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  const edits = [];
  for (const a of ['a', 'b']) for (const b of ['a', 'b']) for (const c of ['a', 'b']) {
    control.value = 'a';
    const history = [];
    for (const next of [a, b, c]) {
      setter.call(control, next);
      control.dispatchEvent(new InputEvent('input', {bubbles: true}));
      history.push({next, log: log.splice(0)});
    }
    edits.push(history);
  }
  const events = [];
  const step = (op, node, event) => {
    const prevented = !node.dispatchEvent(event);
    events.push({op, log: log.splice(0), prevented});
  };
  control.focus();
  control.setSelectionRange(0, 1);
  for (const op of ['select', 'repeat']) step(op, document, new Event('selectionchange'));
  control.dispatchEvent(new MouseEvent('mousedown', {bubbles: true}));
  control.setSelectionRange(0, 0);
  step('drag', document, new Event('selectionchange'));
  step('release', control, new MouseEvent('mouseup', {bubbles: true}));
  for (const type of ['compositionstart', 'compositionupdate', 'compositionend']) {
    step(type, control, new CompositionEvent(type, {bubbles: true, data: 'b'}));
  }
  step('cross', x, new MouseEvent('mouseout', {relatedTarget: y, bubbles: true}));
  step('arrival', y, new MouseEvent('mouseover', {relatedTarget: x, bubbles: true}));
  step('submit', form, new SubmitEvent('submit', {bubbles: true, cancelable: true}));
  root.unmount();
  return {edits, events};
}
await runBrowser(observe, ({edits, events}) => {
  const traces = edits.map(history => [{state: {suite: 'edit'}},
    ...history.map(state => ({state: {op: 'input', ...state}}))]);
  traces.push([{state: {suite: 'events'}}, ...events.map(state => ({state}))]);
  const rejects = structuredClone(traces);
  for (const trace of rejects.slice(0, -1)) {
    const {log} = trace[2].state;
    if (log.length === 1) log.push('change');
    else log.reverse();
  }
  rejects.at(-1)[8].state.log.reverse();
  checkObservations('l3/browser-host/BrowserPlugins', traces, {rejects});
});
