import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {PassThrough} from 'node:stream';
import {fileURLToPath} from 'node:url';
import {source, mode, published, load, fizz, checkFlight} from './runtime.mjs';
import {checkObservations} from '../../../src/models/replay/check-observations.mjs';

checkFlight();
if (process.execArgv.includes('--conditions=react-server')) {
  const {decodeAction, decodeReply, decodeFormState} = load('react-server-dom-webpack/server.node');
  const entries = JSON.parse(readFileSync(0, 'utf8'));
  const body = new FormData();
  for (const [name, value] of entries) body.append(name, value);
  const field = entries.find(([name]) => name.startsWith('$ACTION_REF_'))[0];
  const prefix = '$ACTION_' + field.slice('$ACTION_REF_'.length) + ':';
  const ref = new FormData(), data = new FormData();
  for (const [key, value] of body) {
    if (key.startsWith(prefix)) ref.append(key.slice(prefix.length), value);
    if (!key.startsWith('$ACTION_')) data.append(key, value);
  }
  // The Node webpack binding keeps the manifest empty. The application owns this two-entry table.
  assert.throws(() => decodeAction(body, {}), /React Server Manifest/);
  const {id, bound} = await decodeReply(ref, {});
  const args = await bound;
  const actions = new Map([
    ['add', (field, factor, state, data) => state + factor * Number(data.get(field))],
    ['subtract', (field, factor, state, data) => state - factor * Number(data.get(field))],
  ]);
  const result = actions.get(id)(...args, data);
  const formState = await decodeFormState(result, body, {});
  console.log(JSON.stringify({id, args, data: [...data], result, formState}));
} else {
  const {createElement: h, useActionState} = load('react');
  const {createServerReference} = load('react-server-dom-webpack/client.node');
  const {renderToPipeableStream} = fizz();
  const {JSDOM} = published('jsdom');
  const ids = ['add', 'subtract'];
  const refs = ids.map(id => createServerReference(id));

  const full = refs.map(ref => ref.bind(null, 'amount', 2));
  const shorter = refs.map(ref => ref.bind(null, 'amount'));
  function Fields({slot, variant}) {
    const actions = variant === 'arity' ? shorter : full;
    const action = actions[variant === 'identity' ? 1 - slot : slot];
    const permalink = variant === 'key' ? '/changed' : '/' + ids[slot];
    const [state, submit] = useActionState(action, slot === 0 ? 10 : 20, permalink);
    return h('form', {action: submit}, h('output', null, String(state)),
      h('input', {name: 'amount', defaultValue: slot === 0 ? '3' : '5'}));
  }

  async function render(path, formState, variant) {
    const sink = new PassThrough();
    let html = '';
    const errors = [];
    const page = h('main', {'data-path': path}, ids.map((id, slot) =>
      h(Fields, {key: id, slot, variant: path === '/' + id ? variant : 'match'})));
    renderToPipeableStream(page, {formState, onError: e => errors.push(e)}).pipe(sink);
    for await (const chunk of sink) html += chunk;
    assert.deepEqual(errors, []);
    const {window} = new JSDOM(html);
    try {
      assert.equal(window.document.querySelector('main').dataset.path, path);
      return [...window.document.forms].map(form => ({
        path: form.getAttribute('action'), state: Number(form.querySelector('output').textContent),
        method: form.method, entries: [...new window.FormData(form)],
      }));
    } finally { window.close(); }
  }

  const traces = [];
  const initial = await render('/', null, 'match');
  for (const [slot, form] of initial.entries()) {
    const invoked = JSON.parse(execFileSync(process.execPath, ['--conditions=react-server',
      fileURLToPath(import.meta.url), source, mode], {input: JSON.stringify(form.entries)}));
    for (const variant of ['match', 'key', 'identity', 'arity']) {
      const returned = await render(form.path, invoked.formState, variant);
      traces.push([
        {state: {slot, variant}},
        {state: {phase: 'posted', path: form.path, method: form.method, shown: initial.map(f => f.state)}},
        {state: {phase: 'invoked', ...invoked}},
        {state: {phase: 'rendered', shown: returned.map(f => f.state)}},
      ]);
    }
  }
  const rejects = structuredClone(traces);
  for (const trace of rejects) trace[3].state.shown[trace[0].state.slot] = 99;
  checkObservations('l3/dom-entry/NodePostback', traces, {rejects});
  console.log(JSON.stringify(traces));
}
