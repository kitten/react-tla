import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { setImmediate } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { fixture, profiles } from '../../../scripts/flight-mixed-iterator-fixture.mjs';
import { loadProductionFlight, until } from '../../../scripts/flight-production-replay.mjs';
import { positionalRenderer } from './renderer.mjs';

const [artifactArg, reportArg] = process.argv.slice(2);
assert(artifactArg && reportArg, 'usage: serviced-list.mjs <offline worktree> <new report directory>');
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
const model = fileURLToPath(new URL('../../../tree/l4/flight-wire/FlightServicedList.tla', import.meta.url));
mkdirSync(report);

async function replay(handles, sites, bytes, rows, rootLength, cut) {
  const container = document.createElement('div');
  document.body.append(container);
  const react = createRoot(container);
  const stream = new PassThrough();
  let mutations = 0;
  const observer = new dom.window.MutationObserver(records => { mutations += records.length; });
  observer.observe(container, { subtree: true, childList: true, characterData: true });
  const trace = [{ state: { cut } }];
  const status = [];
  const chunks = [];
  const keys = [];
  const dispatched = [];
  let readers, closes = 0;
  function issue(end) {
    while (chunks.length < end) {
      const { field, reader } = sites[chunks.length];
      const chunk = readers[field][reader].next();
      const first = chunks.indexOf(chunk);
      chunks.push(chunk);
      keys.push(first < 0 ? chunks.length : first + 1);
      status.push(chunk.status);
      trace.push({ action: 'Issue', state: { cells: [...keys] } });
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
      trace.push({ action: 'RootGrant' });
      issue(cut);
      assert(status.every(value => value === 'pending'));
    });
    const prefix = rows.slice(0, rootLength).reduce((n, row) => n + row.bytes.length, 0);
    assert(stream.write(bytes.subarray(0, prefix)));
    assert(readers);
    assert.equal(dispatched.length, rootLength);
    assert(stream.write(bytes.subarray(prefix)));
    assert.deepEqual(dispatched, rows.map(({ id, tag, body }) => [id, tag, body]));
    trace.push({ action: 'Dispatch' });
    const end = finished(stream, { signal: AbortSignal.timeout(3000) });
    stream.end();
    await end;
    assert.equal(closes, 1);
    assert(stream.writableFinished && stream.readableEnded);
    trace.push({ action: 'EOFDelivery' });

    await setImmediate();
    assert.equal(container.childNodes.length, 0);
    issue(sites.length);
    const beforeRender = chunks.map(chunk => chunk.status);
    assert(beforeRender.every(value => value === 'fulfilled' || value === 'resolved_model'));
    assert(beforeRender.includes('resolved_model'));
    const C = Object.freeze(chunks);
    const kinds = Object.freeze(sites.map(({ value }) => value && typeof value === 'object' ?
      'record' : typeof value));
    trace.push({ action: 'Submit', state: { submitted: keys } });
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
    trace.push({ action: 'ReadAll', state: { reads } });
    observer.takeRecords();
    const committedMutations = mutations;
    await setImmediate();
    assert.equal(mutations, committedMutations);
    assert.deepEqual(observer.takeRecords(), []);
    sample();
    C.forEach((chunk, i) => assert.equal(chunk.value, results[i]));
    trace.push({ action: 'Commit', state: { committed: true } });
    return { trace, sites, status, beforeRender, keys, text: expected };
  } finally {
    delete globalThis.__rtlaFlightClient;
    observer.disconnect();
    stream.destroy();
    react.unmount();
    container.remove();
  }
}

for (const [name, handles] of Object.entries(profiles)) {
  const { rows, rootLength } = fixture(handles);
  const author = { 'x-alt': 'single', 'X-alt': 'repeat' }[name] ?? name;
  const bytes = Buffer.from(execFileSync(process.execPath, ['--conditions=react-server',
    capture, artifacts, author], { encoding: 'utf8', timeout: 8000 }), 'base64');
  assert.deepEqual(bytes, Buffer.concat(rows.map(row => row.bytes)));
  // B41's repeatable alternate calls the long reader before the short one.
  const program = name === 'X-alt' ? [{ ...handles[0], calls: [4, 1] }, handles[1]] : handles;
  const sites = program.flatMap(({ items, ret, calls }, field) => calls.flatMap((count, reader) =>
    Array.from({ length: count }, (_, k) => ({
      field, reader, ordinal: k + 1, done: k >= items.length, surplus: k > items.length,
      value: k < items.length ? items[k] : k === items.length ? ret : undefined,
    }))));
  const profileReport = join(report, (name[0] === 'X' ? 'repeat-' : 'single-') + name.slice(2));
  mkdirSync(profileReport);
  const cfg = join(profileReport, 'trace.cfg');
  writeFileSync(cfg, `CONSTANT Profile = "${name}"\nSPECIFICATION SafetySpec\nCHECK_DEADLOCK FALSE\n`);
  for (let cut = 0; cut < sites.length; cut++) {
    const evidence = await replay(program, sites, bytes, rows, rootLength, cut);
    const path = join(profileReport, String(cut));
    writeFileSync(path + '.json', JSON.stringify(evidence, null, 2) + '\n');
    writeFileSync(path + '.jsonl', evidence.trace.map(step => JSON.stringify(step)).join('\n') + '\n');
    const result = execFileSync(checker, ['conform', '-config', cfg, '-trace', path + '.jsonl', model],
      { encoding: 'utf8', timeout: 8000 });
    writeFileSync(path + '.log', result);
  }
  console.log(name + ': ' + sites.length + ' pinned stable primary commits and conforming traces');
}
