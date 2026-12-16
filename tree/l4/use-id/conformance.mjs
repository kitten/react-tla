import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {PassThrough} from 'node:stream';
import {fileURLToPath} from 'node:url';
import {check} from '../../../scripts/model/model-check.mjs';

const project = new URL('../../../', import.meta.url);
const published = createRequire(new URL('harness/package.json', project));
const pinned = createRequire(new URL('.react/source/build/node_modules/react/package.json', project));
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

async function accepts(name, flags) {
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
  if (result.status === 'invariant-violation' && result.violation.name === 'NeverAccepted') return true;
  assert.equal(result.status, 'success', result.failure?.message);
  return false;
}

export async function observeUseId({source, mode}) {
  const req = source === 'main' ? pinned : published;
  const {JSDOM} = published('jsdom');
  const {window} = new JSDOM('<div id="hydrate"></div><div id="client"></div>');
  Object.assign(globalThis, {window, document: window.document});
  const {createElement: h, useId, useLayoutEffect} = req('react');
  const {createRoot, hydrateRoot} = req('react-dom/client');
  const {flushSync} = req('react-dom');
  const {renderToPipeableStream} = source === 'main'
    ? req(fileURLToPath(new URL(`.react/source/build/node_modules/react-dom/cjs/react-dom-server.node.${mode}.js`, project)))
    : req('react-dom/server');
  const options = {identifierPrefix: 'scope', onRecoverableError(error) {throw error;}};
  const result = [];
  for (const name of ['hook-positions', 'sibling-paths']) {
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
    const tree = label => name === 'hook-positions' ? h(Two, {label}) :
      [h(One, {key: 'a', label}), h(One, {key: 'b', label})];
    hydrate.innerHTML = await renderHTML(renderToPipeableStream, tree('old'), options);
    const idsOf = container => [...container.querySelectorAll('span')].map(node => node.id);
    const encoded = idsOf(hydrate);
    const original = [...hydrate.querySelectorAll('span')];
    let hydrationRoot;
    flushSync(() => {hydrationRoot = hydrateRoot(hydrate, tree('old'), options);});
    for (let tick = 0; !committed && tick < 20; tick++) await new Promise(resolve => setImmediate(resolve));
    assert.equal(committed?.length, 2, 'Expected two hydrated hook IDs');
    const first = committed;
    const retained = [...hydrate.querySelectorAll('span')];
    assert.ok(retained.length === original.length && retained.every((node, i) => node === original[i]));
    committed = undefined;
    flushSync(() => hydrationRoot.render(tree('new')));
    assert.equal(hydrate.textContent, 'newnew');
    const after = [...committed];
    const clientRoot = createRoot(client, options);
    flushSync(() => clientRoot.render(tree('new')));
    const clientIds = idsOf(client);
    const flags = {
      match: encoded.every((id, i) => id === first[i]),
      stable: after.length === first.length && first.every((id, i) => id === after[i]),
      unique: new Set(encoded).size === 2 && new Set(clientIds).size === 2,
      prefix: [...encoded, ...clientIds].every(id => id.includes(options.identifierPrefix)),
      separate: encoded.every(id => !clientIds.includes(id)),
    };
    assert.ok(await accepts(name, flags), `useId trace rejected: ${JSON.stringify({name, first, after, encoded, clientIds, ...flags})}`);
    assert.equal(await accepts(name, {...flags, match: false}), false);
    flushSync(() => {hydrationRoot.unmount(); clientRoot.unmount();});
    result.push({name, ...flags});
  }
  window.close();
  return result;
}
