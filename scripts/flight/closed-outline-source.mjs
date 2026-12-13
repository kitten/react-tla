import { requireFlightRunner } from './worker.mjs';
// LLP 0117 B4. Compare independently derived words, then use public demand.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { setImmediate } from 'node:timers/promises';
import { loadProductionFlight, until } from '../flight-production-replay.mjs';

requireFlightRunner(import.meta.url);

const [artifacts] = process.argv.slice(2);
assert(artifacts, 'pass the stamped .react directory');
const { renderToPipeableStream, createFromNodeStream, manifest } = loadProductionFlight(artifacts);
const text = 'λ'.repeat(1024);
const bytes = Uint8Array.of(10, 58, 44);
const leaf = { message: 'done', values: [null, false] };
const json = (id, payload) => Buffer.from(id + ':' + JSON.stringify(payload) + '\n');
const define = (id, tag, payload) =>
  Buffer.concat([Buffer.from(id + ':' + tag + payload.length.toString(16) + ','), payload]);
const prelude = json(0, ['$@1', '$@2', '$@1', '$@2']);

function expected(aFirst) {
  if (aFirst) return [
    prelude, define(6, 'T', Buffer.from(text)), json(4, [[7], [7], '$@5', '$6']),
    define(7, 'o', bytes), json(3, [['set', '$W4'], ['$4:1', '$7'], ['$4:0', '$@5']]),
    json(1, { map: '$Q3', x: '$4:1', h: '$@5' }),
    json(2, { set: '$3:0:1', x: '$4:1', h: '$@5' }), json(5, leaf),
  ];
  return [
    prelude, define(5, 'T', Buffer.from(text)), json(3, [[7], [7], '$@4', '$5']),
    json(2, { set: '$W3', x: '$3:1', h: '$@4' }), define(7, 'o', bytes),
    json(6, [['set', '$2:set'], ['$3:1', '$7'], ['$3:0', '$@4']]),
    json(1, { map: '$Q6', x: '$3:1', h: '$@4' }), json(4, leaf),
  ];
}

async function capture(aFirst, word) {
  const a = Promise.withResolvers(), b = Promise.withResolvers(), h = Promise.withResolvers();
  const x = [7], y = [7];
  const set = new Set([y, x, h.promise, text]);
  const map = new Map([['set', set], [x, bytes], [y, h.promise]]);
  const output = new PassThrough();
  const end = finished(output, { signal: AbortSignal.timeout(3000) });
  const chunks = [];
  let size = 0;
  output.on('data', chunk => { chunks.push(chunk); size += chunk.length; });
  renderToPipeableStream([a.promise, b.promise, a.promise, b.promise], {}, {
    onError(error) { output.destroy(error); },
  }).pipe(output);
  await until(() => size >= prelude.length, 'root emitted before settlement');
  await setImmediate();
  const publishA = () => a.resolve({ map, x, h: h.promise });
  const publishB = () => b.resolve({ set, x, h: h.promise });
  for (const publish of aFirst ? [publishA, publishB] : [publishB, publishA]) publish();
  const prefix = Buffer.concat(word.slice(0, -1));
  await until(() => size >= prefix.length, 'both containing models emitted with h still pending');
  assert.deepEqual(Buffer.concat(chunks), prefix);
  h.resolve(leaf);
  await end;
  const captured = Buffer.concat(chunks);
  assert.deepEqual(captured, Buffer.concat(word));
  return captured;
}

async function replay(captured, word, aFirst, early) {
  const source = new PassThrough();
  const response = createFromNodeStream(source, manifest);
  const end = finished(source, { signal: AbortSignal.timeout(3000) });
  const trace = word.map((_, i) => ({ action: 'Publish',
    state: { published: i + 1, first: aFirst ? 'a' : 'b', early } }));
  const granted = new Set();
  const observe = role => {
    assert(!granted.has(role), 'only one grant for ' + role);
    granted.add(role);
    trace.push({ action: 'Observe', params: [role] });
  };
  const errors = [];
  let root, a, b, hResult;
  const fail = error => errors.push(error);
  const demand = () => response.then(value => {
    root = value;
    observe('root');
    value[0].then(value => {
      a = value;
      observe('a');
      value.h.then(result => { hResult = result; observe('h'); }, fail);
    }, fail);
    value[1].then(value => { b = value; observe('b'); }, fail);
  }, fail);
  if (early) demand();
  let offset = 0;
  const roles = aFirst ? ['root', 'text', 'set', 'bin', 'map', 'a', 'b', 'h']
    : ['root', 'text', 'set', 'b', 'bin', 'map', 'a', 'h'];
  const expectedGrants = new Set();
  for (const [i, row] of word.entries()) {
    trace.push({ action: 'Receive', state: { received: i + 1 } });
    source.write(Buffer.from(captured.subarray(offset, offset + row.length)));
    offset += row.length;
    await setImmediate();
    if (early && ['root', 'a', 'b', 'h'].includes(roles[i])) expectedGrants.add(roles[i]);
    assert.deepEqual(errors, []);
    assert.deepEqual(granted, expectedGrants);
  }
  assert.equal(offset, captured.length);
  trace.push({ action: 'Close', state: { eof: true } });
  source.end();
  await end;
  if (!early) demand();
  await until(() => granted.size === 4 || errors.length, 'all public demands serviced');
  assert.deepEqual(errors, []);
  assert.equal(root.length, 4);
  assert.equal(root[0], root[2]);
  assert.equal(root[1], root[3]);
  assert.notEqual(root[0], root[1]);
  assert.deepEqual(Object.keys(a), ['map', 'x', 'h']);
  assert.deepEqual(Object.keys(b), ['set', 'x', 'h']);
  assert.equal(Object.getPrototypeOf(a.map), Map.prototype);
  assert.equal(Object.getPrototypeOf(b.set), Set.prototype);
  const [y, x, handle, long] = b.set;
  assert.equal(b.set.size, 4);
  assert.deepEqual([y, x], [[7], [7]]);
  assert.notEqual(y, x);
  assert.equal(a.x, x);
  assert.equal(b.x, x);
  assert.equal(a.h, handle);
  assert.equal(b.h, handle);
  assert.notEqual(handle, root[0]);
  assert.notEqual(handle, root[1]);
  assert.equal(long, text);
  const entries = [...a.map];
  assert.equal(entries.length, 3);
  assert.equal(entries[0][0], 'set');
  assert.equal(entries[0][1], b.set);
  assert.equal(entries[1][0], x);
  assert.equal(entries[2][0], y);
  assert.equal(entries[2][1], handle);
  assert.equal(Object.getPrototypeOf(entries[1][1]), Uint8Array.prototype);
  assert.deepEqual(entries[1][1], bytes);
  assert.equal(a.map.get(x), entries[1][1]);
  assert.equal(a.map.get(y), handle);
  assert.deepEqual(hResult, leaf);
  return trace;
}

const modelDir = fileURLToPath(new URL('../../tree/l4/flight-wire/', import.meta.url));
const scratch = mkdtempSync(join(tmpdir(), 'closed-outline-'));
try {
  for (const aFirst of [true, false]) {
    const word = expected(aFirst);
    const captured = await capture(aFirst, word);
    for (const early of [true, false]) {
      const trace = await replay(captured, word, aFirst, early);
      const path = join(scratch, 'trace.jsonl');
      writeFileSync(path, trace.map(step => JSON.stringify(step)).join('\n') + '\n');
      execFileSync('pnpm', ['--config.verify-deps-before-run=false', '--offline', 'exec', 'everystate',
        'conform', '-hidden', '8', '-trace', path, 'FlightClosedOutline'],
      { cwd: modelDir, encoding: 'utf8', timeout: 5000 });
    }
    console.log((aFirst ? 'A' : 'B') + ' first: ' + captured.length
      + ' exact bytes, early and after-EOF replays and conforming projections');
  }
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
