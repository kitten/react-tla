import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PassThrough} from 'node:stream';
import {fileURLToPath} from 'node:url';
import {check, parseValue} from '../../../src/models/engine/model-check.mjs';
import {assertDOMStamps, domHostRequires, modelTraceAccepted, tlaHostValue as tla} from '../../../kit/host-replay.mjs';
import {releaseReactVersion} from '../../../kit/replay-validation.mjs';

const project = new URL('../../../', import.meta.url);
const moduleText = readFileSync(new URL('UseId.tla', import.meta.url), 'utf8');

function renderHTML(renderToPipeableStream, element, options) {
  return new Promise((resolve, reject) => {
    const sink = new PassThrough();
    let html = '';
    sink.setEncoding('utf8').on('data', chunk => {html += chunk;}).once('end', () => resolve(html)).once('error', reject);
    const stream = renderToPipeableStream(element, {...options,
      onAllReady() {stream.pipe(sink);}, onError: reject,
    });
  });
}
const bool = value => value ? 'TRUE' : 'FALSE';

function checkFields(state, expected) {
  for (const [key, value] of Object.entries(expected)) {
    assert.deepEqual(state[key], parseValue(tla(value)), 'Wrong useId replay field: ' + key);
  }
}

async function accepts(name, server, flags) {
  const paths = name === 'hook-positions' ? '<<<<"left", 0>>, <<"left", 1>>>>' :
    '<<<<"left", 0>>, <<"right", 0>>>>';
  const result = await check({
    source: `---- MODULE IdReplay ----
EXTENDS UseId
ReplayNext ==
  /\\ prefix = "none" /\\ Observe("scope", ${paths}) /\\ UNCHANGED remaining
  /\\ (ids' = hydrated') = ${bool(flags.match)}
  /\\ (hydrated' = updated') = ${bool(flags.stable)}
  /\\ (Distinct(ids') /\\ Distinct(clients')) = ${bool(flags.unique)}
  /\\ (\\A i \\in DOMAIN ids' : ids'[i][2] = prefix' /\\ clients'[i][2] = prefix') = ${bool(flags.prefix)}
  /\\ ({ids'[i] : i \\in DOMAIN ids'} \\cap {clients'[i] : i \\in DOMAIN clients'} = {}) = ${bool(flags.separate)}
ReplaySpec == Init /\\ [][ReplayNext]_vars
NeverAccepted == prefix = "none"
====`,
    config: 'SPECIFICATION ReplaySpec\nCONSTANTS Budget = 0 Prefixes = {} Paths = {}\nINVARIANT NeverAccepted\nCHECK_DEADLOCK FALSE',
    loadModule: name => name === 'UseId' ? moduleText : undefined,
  });
  if (result.status === 'invariant-violation' && result.violation.name === 'NeverAccepted') {
    assert.deepEqual(result.violation.trace.map(({state}) => state.prefix), ['none', 'scope'],
      'Incomplete acceptance trace: unexpected replay phases');
    // UseId names the single component's root path "left".
    const ids = server.word.map(([path, hook]) =>
      ['server', server.prefix, path === 'root' ? 'left' : path, hook]);
    const clients = server.word.map((_, i) => ['client', server.prefix, i + 1, 0]);
    checkFields(result.violation.trace[0].state, {ids: [], hydrated: [], updated: [], clients: []});
    checkFields(result.violation.trace[1].state, {ids, hydrated: ids, updated: ids, clients});
    return true;
  }
  assert.equal(result.status, 'success', result.failure?.message);
  return false;
}

const hydrationText = readFileSync(new URL('UseIdHydration.tla', import.meta.url), 'utf8');
const local = [['root', 0], ['root', 1]];
const siblings = [['left', 0], ['right', 0]];
const input = (word, prefix = 'scope') => ({prefix, word});
const profiles = [
  ['hook-positions', input(local), input(local)],
  ['sibling-paths', input(siblings), input(siblings)],
  ['changed-prefix', input(local), input(local, 'other')],
  ['changed-paths', input(local), input(siblings)],
];

async function acceptsRetention({server, client, mode, encoded, layout, update}) {
  // Compare each position separately. Never infer hook IDs from the DOM.
  const projection = observation => tla({
    retained: observation.retained,
    unchanged: observation.attributes.map((id, i) => id === encoded[i]),
    agree: observation.hooks.map((id, i) => id === observation.attributes[i]),
    stable: observation.hooks.map((id, i) => id === layout.hooks[i]),
    warnings: observation.warnings,
    recoveries: observation.recoveries,
  });
  const result = await check({
    source: `---- MODULE RetentionReplay ----
EXTENDS UseIdHydration
Start == Init /\\ server = ${tla(server)} /\\ client = ${tla(client)}
              /\\ development = ${bool(mode === 'development')}
Step ==
  /\\ Next
  /\\ [retained |-> retained',
      unchanged |-> [i \\in DOMAIN attributes' |-> attributes'[i] = Tokens(server)[i]],
      agree |-> [i \\in DOMAIN hooks' |-> hooks'[i] = attributes'[i]],
      stable |-> [i \\in DOMAIN hooks' |-> hooks'[i] = Tokens(client)[i]],
      warnings |-> warnings', recoveries |-> recoveries']
      = (IF phase' = "layout" THEN ${projection(layout)} ELSE ${projection(update)})
Replay == Start /\\ [][Step]_vars
NeverAccepted == phase # "update"
====`,
    config: 'SPECIFICATION Replay\nINVARIANT NeverAccepted\nCHECK_DEADLOCK FALSE',
    loadModule: name => name === 'UseIdHydration' ? hydrationText : undefined,
  });
  if (!modelTraceAccepted(result)) return false;
  assert.deepEqual(result.violation.trace.map(({state}) => state.phase), ['server', 'layout', 'update'],
    'Incomplete acceptance trace: unexpected replay phases');
  const tokens = input => input.word.map(pair => [input.prefix, pair]);
  for (const [i, {state}] of result.violation.trace.entries()) {
    const observation = [null, layout, update][i];
    checkFields(state, {
      server, client, development: mode === 'development',
      attributes: tokens(server), hooks: observation ? tokens(client) : [],
      retained: observation?.retained ?? [], warnings: observation?.warnings ?? 0,
      recoveries: observation?.recoveries ?? 0,
    });
  }
  return true;
}

export async function observeUseId({source, mode}) {
  assert.ok(['main', 'release'].includes(source));
  assert.ok(['development', 'production'].includes(mode));
  assert.equal(process.env.NODE_ENV, mode);
  if (source === 'main') {
    assertDOMStamps();
    const stamp = name => readFileSync(new URL(name, project), 'utf8').trim();
    assert.equal(stamp('.react/fizz.sha'), stamp('react.sha'));
  }
  const {published, require: req} = domHostRequires(source);
  const {JSDOM} = published('jsdom');
  const {window} = new JSDOM('<div id="hydrate"></div><div id="client"></div>');
  Object.assign(globalThis, {window, document: window.document});
  const {createElement: h, useId, useLayoutEffect} = req('react');
  const {createRoot, hydrateRoot} = req('react-dom/client');
  const {flushSync} = req('react-dom');
  if (source === 'release') {
    assert.equal(req('react').version, releaseReactVersion);
    assert.equal(req('react-dom').version, releaseReactVersion);
  }
  const {renderToPipeableStream} = source === 'main'
    ? req(fileURLToPath(new URL(`.react/source/build/node_modules/react-dom/cjs/react-dom-server.node.${mode}.js`, project)))
    : req('react-dom/server');
  const result = [];
  for (const [name, server, clientInput] of profiles) {
    const hydrate = document.getElementById('hydrate');
    const client = document.getElementById('client');
    let committed;
    function One({label}) {
      const id = useId();
      useLayoutEffect(() => {committed ??= []; committed.push(id);});
      return h('span', {id}, label);
    }
    function Two({label}) {
      const first = useId(), second = useId();
      useLayoutEffect(() => {committed = [first, second];});
      return [h('span', {id: first, key: 'a'}, label), h('span', {id: second, key: 'b'}, label)];
    }
    const tree = (word, label) => word === local ? h(Two, {label}) :
      [h(One, {key: 'a', label}), h(One, {key: 'b', label})];
    hydrate.innerHTML = await renderHTML(renderToPipeableStream, tree(server.word, 'old'),
      {identifierPrefix: server.prefix});
    const nodes = container => [...container.querySelectorAll('span')];
    const idsOf = container => nodes(container).map(node => node.id);
    const encoded = idsOf(hydrate);
    const original = nodes(hydrate);
    assert.equal(original.length, 2);
    assert.equal(new Set(encoded).size, 2);
    assert.ok(encoded.every(id => id.includes(server.prefix)));
    const warnings = [], recoveries = [];
    const options = {identifierPrefix: clientInput.prefix, onRecoverableError: error => recoveries.push(error)};
    const read = () => {
      assert.equal(committed?.length, 2, 'Expected two committed hook IDs');
      assert.equal(new Set(committed).size, 2);
      assert.ok(committed.every(id => id.includes(clientInput.prefix)));
      return {hooks: [...committed], attributes: idsOf(hydrate),
        retained: nodes(hydrate).map((node, i) => node === original[i]),
        warnings: warnings.length, recoveries: recoveries.length};
    };
    let hydrationRoot, layout, update;
    const saved = console.error;
    try {
      console.error = (...args) => warnings.push(args.join(' '));
      flushSync(() => {hydrationRoot = hydrateRoot(hydrate, tree(clientInput.word, 'old'), options);});
      for (let tick = 0; !committed && tick < 20; tick++) await new Promise(resolve => setImmediate(resolve));
      layout = read();
      committed = undefined;
      flushSync(() => hydrationRoot.render(tree(clientInput.word, 'new')));
      assert.equal(hydrate.textContent, 'newnew');
      update = read();
    } finally {
      console.error = saved;
    }
    for (const message of warnings) assert.match(message, /attributes.*didn't match/);
    for (const observation of [layout, update]) {
      assert.deepEqual(observation.retained, [true, true]);
      assert.deepEqual(observation.attributes, encoded);
      assert.equal(observation.recoveries, 0);
    }
    const record = {name, server, client: clientInput, mode, encoded, layout, update};
    if (server.word === local) {
      assert.ok(await acceptsRetention(record), JSON.stringify(record));
      assert.equal(await acceptsRetention({...record, update: {...update, retained: [false, true]}}), false);
    }
    if (server.prefix !== clientInput.prefix || server.word !== clientInput.word) {
      assert.equal(await acceptsRetention({...record, layout: {...layout, hooks: encoded}}), false);
      flushSync(() => hydrationRoot.unmount());
      result.push(record);
      continue;
    }
    const first = layout.hooks, after = update.hooks;
    assert.equal(warnings.length, 0);
    const clientRoot = createRoot(client, options);
    flushSync(() => clientRoot.render(tree(clientInput.word, 'new')));
    assert.equal(recoveries.length, 0);
    const clientIds = idsOf(client);
    const flags = {
      match: encoded.every((id, i) => id === first[i]),
      stable: after.length === first.length && first.every((id, i) => id === after[i]),
      unique: new Set(encoded).size === 2 && new Set(clientIds).size === 2,
      prefix: [...encoded, ...clientIds].every(id => id.includes(options.identifierPrefix)),
      separate: encoded.every(id => !clientIds.includes(id)),
    };
    assert.ok(await accepts(name, server, flags), `useId trace rejected: ${JSON.stringify({name, first, after, encoded, clientIds, ...flags})}`);
    assert.equal(await accepts(name, server, {...flags, match: false}), false);
    flushSync(() => {hydrationRoot.unmount(); clientRoot.unmount();});
    result.push({...record, ...flags});
  }
  window.close();
  return result;
}
