import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { setImmediate } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { fixture, owedProfiles } from '../../../scripts/flight-mixed-iterator-fixture.mjs';
import { loadProductionFlight, until } from '../../../scripts/flight-production-replay.mjs';
import { mixedFraming } from './mixed-framing.mjs';
import { positionalRenderer } from './renderer.mjs';

const [artifactArg, reportArg, mode] = process.argv.slice(2);
assert(artifactArg && reportArg, 'usage: serviced-list.mjs <offline worktree> <new report directory> [alternate-callbacks|main-callbacks]');
assert(mode === undefined || mode === 'alternate-callbacks' || mode === 'main-callbacks');
const worktree = resolve(artifactArg);
const report = resolve(reportArg);
const artifacts = join(worktree, '.react');
const checker = join(worktree, 'node_modules/.bin/everystate');
assert.deepEqual(readFileSync(join(worktree, 'pnpm-lock.yaml')),
  readFileSync(new URL('../../../pnpm-lock.yaml', import.meta.url)));
assert.deepEqual(readFileSync(join(artifacts, 'dom.sha')),
  readFileSync(new URL('../../../react.sha', import.meta.url)));
assert.match(execFileSync(checker, ['-h'], { encoding: 'utf8' }), /^everystate 0\.4\.7 /);
const { createFromNodeStream, manifest } = loadProductionFlight(artifacts);
const load = createRequire(join(artifacts, 'source/build/node_modules/react/package.json'));
const { JSDOM } = createRequire(join(worktree, 'harness/package.json'))('jsdom');
const dom = new JSDOM('<!doctype html><html><body></body></html>');
globalThis.window = dom.window;
globalThis.document = dom.window.document;
const React = load('react');
const App = positionalRenderer(React);
const { createRoot } = load('react-dom/client');
const capture = fileURLToPath(new URL('../../../scripts/check-flight-mixed-owed-source.mjs', import.meta.url));
const main = mode === 'main-callbacks';
const mixed = mode !== undefined;
const modelName = main ? 'FlightServicedMain' : mixed ? 'FlightServicedAlternate' : 'FlightServicedList';
const safety = main ? 'MainSafety' : mixed ? 'AltSafety' : 'SafetySpec';
const rowToken = ({ id, tag, role, owner, dependency, successor }) =>
  [id, tag, role, owner, dependency, successor];
const model = fileURLToPath(new URL(`../../../tree/l4/flight-wire/${modelName}.tla`, import.meta.url));
const actions = mixed ? {
  RootGrant: main ? 'WireGrant' : 'Grant', Issue: main ? 'WireCall' : 'Call',
  Dispatch: main ? 'FinishSuffix' : 'Drain', EOFDelivery: main ? 'WireEnd' : 'End',
  Submit: main ? 'WireRender' : 'Render', ReadAll: main ? 'WireSample' : 'Sample',
  Commit: main ? 'WireStable' : 'Stable',
} : {};
mkdirSync(report);

async function replay(handles, sites, bytes, rows, rootLength, cut, early) {
  const container = document.createElement('div');
  document.body.append(container);
  const react = createRoot(container);
  const stream = new PassThrough();
  let mutations = 0;
  const observer = new dom.window.MutationObserver(records => { mutations += records.length; });
  observer.observe(container, { subtree: true, childList: true, characterData: true });
  const trace = [{ state: { cut, ...(mixed && { early }) } }];
  function step(action, state) {
    trace.push({ action: actions[action] ?? action, ...(state && { state }) });
  }
  const status = [];
  const chunks = [];
  const keys = [];
  const dispatched = [];
  const registered = [];
  const callbacks = [];
  const renderRegistrations = [];
  const wrapped = new Set();
  function attach(end, phase) {
    while (registered.length < end) {
      const i = registered.length;
      const chunk = chunks[i];
      if (phase === 'root') assert.equal(chunk.status, 'pending');
      const before = callbacks.length;
      registered.push(i);
      chunk.then(result => {
        assert.equal(chunk.status, 'fulfilled');
        assert.equal(chunk.value, result);
        assert(!callbacks.some(observation => observation.i === i), 'duplicate callback');
        callbacks.push({ i, result, phase: closes ? 'after-EOF' : 'suffix',
          dispatch: dispatched.length });
      }, error => { throw error; });
      assert.equal(callbacks.length, before + Number(phase === 'after-render'));
    }
  }
  function servedKeys() {
    return registered.filter(i => callbacks.some(call => call.i === i)).map(i => keys[i]);
  }
  let readers, closes = 0;
  function issue(end) {
    while (chunks.length < end) {
      const { field, reader } = sites[chunks.length];
      const chunk = readers[field][reader].next();
      const first = chunks.indexOf(chunk);
      chunks.push(chunk);
      keys.push(first < 0 ? chunks.length : first + 1);
      status.push(chunk.status);
      step('Issue', { cells: [...keys] });
    }
  }
  globalThis.__rtlaFlightClient = (event, ...args) => {
    if (event === 'row') dispatched.push(args);
    if (event === 'close') closes++;
  };
  try {
    createFromNodeStream(stream, manifest).then(root => {
      assert.equal(readers, undefined);
      assert.deepEqual(Object.keys(root), handles.map((_, i) => 'f' + (i + 1)));
      readers = handles.map(({ repeat, calls }, field) => {
        const handle = root['f' + (field + 1)];
        return calls.map(() => {
          const reader = handle[Symbol.asyncIterator]();
          assert.equal(reader === handle, !repeat);
          return reader;
        });
      });
      assert.equal(new Set(readers.flat()).size, readers.flat().length);
      step('RootGrant', main ? { wire: rows.slice(0, dispatched.length).map(rowToken) } : undefined);
      issue(cut);
      assert(status.every(value => value === 'pending'));
      if (early && cut > 0) {
        attach(cut, 'root');
        assert.equal(callbacks.length, 0);
        step(main ? 'WireAttachPrefix' : 'AttachPrefix', { attached: cut });
      }
    });
    const prefix = rows.slice(0, rootLength).reduce((n, row) => n + row.bytes.length, 0);
    assert(stream.write(bytes.subarray(0, prefix)));
    assert(readers);
    assert.equal(dispatched.length, rootLength);
    assert(stream.write(bytes.subarray(prefix)));
    assert.deepEqual(dispatched, rows.map(({ id, tag, body }) => [id, tag, body]));
    assert.equal(callbacks.length, early ? cut : 0);
    for (const { i, phase, dispatch } of callbacks) {
      const { field, ordinal, done } = sites[i];
      const owner = row => row.id === field + 1;
      const expected = done ? rows.find(row => owner(row) && row.role === 'close') :
        rows.filter(row => owner(row) && row.role === 'item')[ordinal - 1];
      assert(expected);
      assert.equal(phase, 'suffix');
      assert.equal(dispatch, rows.indexOf(expected) + 1);
    }
    if (main) {
      // Project the observed dispatches within the single suffix write.
      const deliveries = [];
      for (let i = rootLength; i < dispatched.length; i++) {
        const designations = callbacks.filter(({ dispatch }) => dispatch === i + 1)
          .map(call => call.i + 1).sort((a, b) => a - b);
        deliveries.push(designations);
        step('ReceiveRow', { wire: rows.slice(0, i + 1).map(rowToken), deliveries: [...deliveries] });
      }
    }
    assert.equal(closes, 0);
    step('Dispatch', mixed ? { served: servedKeys() } : undefined);
    const end = finished(stream, { signal: AbortSignal.timeout(3000) });
    stream.end();
    await end;
    assert.equal(closes, 1);
    assert.equal(dispatched.length, rows.length);
    assert(stream.writableFinished && stream.readableEnded);
    step('EOFDelivery');

    await setImmediate();
    assert.equal(container.childNodes.length, 0);
    issue(sites.length);
    const beforeRender = chunks.map(chunk => chunk.status);
    assert(beforeRender.every(value => value === 'fulfilled' || value === 'resolved_model'));
    if (!early) assert(beforeRender.includes('resolved_model'));
    if (mixed) {
      for (const chunk of new Set(chunks.filter(chunk => chunk.status === 'resolved_model'))) {
        const then = chunk.then;
        assert(!Object.hasOwn(chunk, 'then'));
        wrapped.add(chunk);
        Object.defineProperty(chunk, 'then', {
          configurable: true,
          value(resolve, reject) {
            assert.equal(this, chunk);
            const before = this.status;
            let calls = 0;
            const returnValue = then.call(this, result => {
              calls++;
              assert.equal(result, this.value);
              resolve(result);
            }, reject);
            assert.equal(calls, 1);
            renderRegistrations.push({ key: keys[chunks.indexOf(this)], before, after: this.status, calls });
            return returnValue;
          },
        });
      }
    }
    const C = Object.freeze(chunks);
    const kinds = Object.freeze(sites.map(({ value }) => value && typeof value === 'object' ?
      'record' : typeof value));
    step('Submit', { submitted: keys });
    react.render(React.createElement(App, { C, kinds }));
    assert.equal(container.childNodes.length, 0);

    const expected = sites.map(({ done, value }, i) => (done ? 'done:' : 'yield:') +
      (kinds[i] === 'undefined' ? '' : String(kinds[i] === 'record' ? value.leaf : value)));
    function sample() {
      assert.equal(container.childNodes.length, 1);
      assert.equal(container.firstElementChild.localName, 'main');
      assert.deepEqual(Array.from(container.firstElementChild.childNodes,
        node => [node.localName, node.textContent]), expected.map(text => ['p', text]));
    }
    await until(() => container.querySelectorAll('main > p').length === C.length,
      'the full primary list did not commit');
    sample();
    for (const chunk of wrapped) delete chunk.then;
    const lazyKeys = new Set(beforeRender.flatMap((status, i) => status === 'resolved_model' ? [keys[i]] : []));
    if (mixed) {
      assert.deepEqual(new Set(renderRegistrations.filter(({ before }) => before === 'resolved_model')
        .map(({ key }) => key)), lazyKeys);
      assert(renderRegistrations.every(({ after }) => after === 'fulfilled'));
    }
    const results = C.map(chunk => {
      assert.equal(chunk.status, 'fulfilled');
      return chunk.value;
    });
    const reads = sites.map(({ field, ordinal, done, value, surplus }, i) => {
      const first = sites.findIndex(site => site.field === field && site.ordinal === ordinal);
      const fresh = surplus && first >= cut;
      assert.equal(keys[i], (fresh ? i : first) + 1);
      if (fresh) assert.equal(status[i], 'fulfilled');
      assert.deepEqual([results[i].done, results[i].value], [done, value]);
      assert.equal(Object.hasOwn(results[i], 'value'), value !== undefined || fresh);
      assert.equal(results.indexOf(results[i]) + 1, keys[i]);
      return [results.indexOf(results[i]) + 1, [field + 1, ordinal]];
    });
    step('ReadAll', { reads });
    observer.takeRecords();
    const committedMutations = mutations;
    await setImmediate();
    assert.equal(mutations, committedMutations);
    assert.deepEqual(observer.takeRecords(), []);
    sample();
    C.forEach((chunk, i) => assert.equal(chunk.value, results[i]));
    step('Commit', { committed: true });
    if (mixed) {
      attach(C.length, 'after-render');
      assert.equal(callbacks.length, C.length);
      for (const { i, result, phase } of callbacks) {
        assert.equal(result, results[i]);
        assert.equal(phase, early && i < cut ? 'suffix' : 'after-EOF');
      }
      step(main ? 'WireAttachRest' : 'AttachRest', { attached: C.length, served: servedKeys() });
      await setImmediate();
      assert.equal(callbacks.length, C.length);
      assert.equal(mutations, committedMutations);
      assert.deepEqual(observer.takeRecords(), []);
      sample();
      C.forEach((chunk, i) => assert.equal(chunk.value, results[i]));
    }
    return { trace, sites, status, beforeRender, keys, text: expected, callbacks, renderRegistrations };
  } finally {
    for (const chunk of wrapped) delete chunk.then;
    delete globalThis.__rtlaFlightClient;
    observer.disconnect();
    stream.destroy();
    react.unmount();
    container.remove();
  }
}

for (const [name, handles] of Object.entries(owedProfiles)) {
  if (mixed && !name.endsWith(main ? '-main' : '-alt')) continue;
  const { rows, rootLength } = fixture(handles);
  const author = { 'x-alt': 'single', 'X-alt': 'repeat' }[name] ?? name;
  const bytes = Buffer.from(execFileSync(process.execPath, ['--conditions=react-server',
    capture, artifacts, author], { encoding: 'utf8', timeout: 8000 }), 'base64');
  assert.deepEqual(bytes, Buffer.concat(rows.map(row => row.bytes)));
  const label = (name[0] === 'X' ? 'repeat-' : 'single-') + name.slice(2);
  let replayRows = rows;
  if (mixed) {
    const prefix = rows.slice(0, rootLength).reduce((n, row) => n + row.bytes.length, 0);
    const framed = mixedFraming(name, bytes, prefix, rootLength);
    assert.deepEqual(framed.map(({ id, tag, body }) => [id, tag, body]),
      rows.map(({ id, tag, body }) => [id, tag, body]));
    replayRows = rows.map((row, i) => ({ ...row, ...framed[i] }));
    writeFileSync(join(report, label + '-framing.json'), JSON.stringify(framed, null, 2) + '\n');
  }
  const sites = handles.flatMap(({ items, ret, calls }, field) => calls.flatMap((count, reader) =>
    Array.from({ length: count }, (_, k) => ({
      field, reader, ordinal: k + 1, done: k >= items.length, surplus: k > items.length,
      value: k < items.length ? items[k] : k === items.length ? ret : undefined,
    }))));
  const profileReport = join(report, label);
  mkdirSync(profileReport);
  const cfg = join(profileReport, 'trace.cfg');
  writeFileSync(cfg, `CONSTANT Profile = "${name}"\nSPECIFICATION ${safety}\nCHECK_DEADLOCK FALSE\n`);
  for (const early of mixed ? [true, false] : [false]) {
    for (let cut = 0; cut < sites.length; cut++) {
      const evidence = await replay(handles, sites, bytes, replayRows, rootLength, cut, early);
      const path = join(profileReport, String(cut) + (early ? '-prefix-observers' : ''));
      writeFileSync(path + '.json', JSON.stringify(evidence, null, 2) + '\n');
      writeFileSync(path + '.jsonl', evidence.trace.map(step => JSON.stringify(step)).join('\n') + '\n');
      const result = execFileSync(checker, ['conform', '-config', cfg, '-trace', path + '.jsonl', model],
        { encoding: 'utf8', timeout: 8000 });
      writeFileSync(path + '.log', result);
    }
  }
  const count = sites.length * (mixed ? 2 : 1);
  console.log(name + ': ' + count + ' pinned stable primary commits and conforming traces');
}
