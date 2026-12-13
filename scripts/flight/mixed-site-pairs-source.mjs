import { requireFlightRunner } from './worker.mjs';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { setImmediate } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { profiles } from '../flight-mixed-iterator-fixture.mjs';
import { loadProductionFlight } from '../flight-production-replay.mjs';
import { initial, lanesFor, pairs, programFor, resultFor, transition } from './mixed-site-pairs.mjs';

requireFlightRunner(import.meta.url);

const [artifacts, bin] = process.argv.slice(2);
assert(artifacts && bin, 'usage: pnpm flight mixed-site-pairs-source -- <pinned .react> <everystate>');
assert.match(execFileSync(bin, ['-h'], { encoding: 'utf8' }), /^everystate 0\.4\.7 /);
const flight = loadProductionFlight(artifacts);
const model = fileURLToPath(new URL('../../tree/l4/flight-wire/FlightMixedSitePairs.tla', import.meta.url));
const actionNames = { issue: 'Issue', register: 'Register', job: 'Service', row: 'Row', eof: 'End' };
const capture = fileURLToPath(new URL('./mixed-iterators-source.mjs', import.meta.url));

async function replay(profile, handles, program, word, observers, mode, traceFile) {
  const { root: rootRows, lanes } = word;
  const order = lanes.map((_, h) => h);
  if (mode === 'reverse') order.reverse();
  const rows = [...rootRows, ...order.flatMap(h => lanes[h])];
  const bytes = Buffer.concat(rows.map(row => row.bytes));
  const input = new PassThrough();
  const root = flight.createFromNodeStream(input, flight.manifest);
  const seen = [], actual = [], expected = [], chunks = [], values = [], promises = [];
  let offset = 0, carried = 0, closes = 0;
  let state = initial(lanes);
  const trace = [];
  const snapshot = (action, events) => {
    const { pos, lock, eof, keys, jobs, listeners, queue } = state;
    trace.push({
      ...(action && { action: actionNames[action[0]] }),
      state: {
        profile, sites: observers.map(o => o.site + 1), kinds: observers.map(o => o.kind),
        s: { pos, lock: lock + 1, eof, keys: keys.map(([h, k]) => [h + 1, k + Number(h < 0)]),
          jobs, listeners, queue }, events,
      },
    });
  };
  snapshot(null, []);
  globalThis.__rtlaFlightClient = (event, ...args) => {
    if (event === 'row') seen.push(args);
    if (event === 'close') closes++;
  };
  const feed = row => {
    const lookahead = Number(row.tag === 84 && row.body === '');
    const end = offset + row.bytes.length - carried + lookahead;
    assert(input.write(bytes.subarray(offset, end)));
    offset = end;
    carried = lookahead;
    assert.deepEqual(seen.splice(0), [[row.id, row.tag, row.body]]);
  };
  const step = action => {
    const next = transition(lanes, program, observers, state, action);
    state = next.state;
    expected.push(...next.events);
    snapshot(action, next.events);
  };
  const compare = () => assert.deepEqual(actual, expected, JSON.stringify({ profile, observers, mode }));
  const flush = async () => {
    while (state.queue.length) step(['job']);
    await setImmediate();
    compare();
  };

  try {
    rootRows.forEach(feed);
    const decoded = await root;
    const calls = handles.flatMap(({ calls, repeat }, h) => {
      const handle = decoded['f' + (h + 1)];
      const readers = calls.map(n => ({ n, reader: handle[Symbol.asyncIterator]() }));
      assert.equal(readers[0].reader === handle, !repeat);
      assert.equal(new Set(readers.map(r => r.reader)).size, readers.length);
      if (profile === 'X-alt' && h === 0) readers.reverse();
      return readers.flatMap(({ n, reader }) => Array.from({ length: n }, () => reader));
    });
    const issue = end => {
      while (chunks.length < end) {
        const chunk = calls[chunks.length].next();
        step(['issue']);
        const key = state.keys[chunks.length].join();
        for (const [j, old] of chunks.entries()) assert.equal(chunk === old, key === state.keys[j].join());
        chunks.push(chunk);
      }
    };
    const register = i => {
      const { site, kind } = observers[i - 1];
      const chunk = chunks[site];
      const observe = function (...args) {
        assert.equal(this, undefined);
        assert.equal(args.length, 1);
        assert(!Object.hasOwn(values, i));
        const value = args[0];
        assert.deepEqual(value, resultFor(handles, program[site], state.keys[site][0] === -1));
        values[i] = value;
        actual.push(i);
        if (kind === 'direct') {
          assert.equal(chunk.then(nested => {
            assert.equal(nested, value);
            actual.push(-i);
          }), undefined);
          assert.equal(actual.at(-1), -i);
          actual.push(0);
        }
      };
      step(['register', i]);
      if (kind === 'direct') assert.equal(chunk.then(observe), undefined);
      else {
        const promise = Promise.resolve(chunk);
        assert(!promises.includes(promise));
        promises.push(promise);
        promise.then(observe);
      }
      compare();
    };
    let remaining = [1, 2];
    if (mode === 'reverse') remaining.reverse();
    const registerIssued = () => {
      for (const i of remaining.filter(i => observers[i - 1].site < chunks.length)) register(i);
      remaining = remaining.filter(i => observers[i - 1].site >= chunks.length);
    };
    if (mode !== 'late') {
      issue(mode === 'retained' ? 3 : program.length);
      if (mode !== 'ready') registerIssued();
      if (mode !== 'before-j1') await flush();
    }
    for (const h of order) for (const row of lanes[h]) {
      step(['row', h]);
      feed(row);
      compare();
      if (mode === 'ready') {
        const ready = remaining.filter(i => chunks[observers[i - 1].site].status !== 'pending');
        for (const i of ready) register(i);
        remaining = remaining.filter(i => !ready.includes(i));
      }
      if (mode !== 'before-j1') await flush();
    }
    assert.equal(offset, bytes.length);
    await flush();
    const end = finished(input, { signal: AbortSignal.timeout(3000) });
    input.end();
    await end;
    step(['eof']);
    assert.equal(closes, 1);
    issue(program.length);
    registerIssued();
    await flush();
    assert.deepEqual(remaining, []);
    for (const [j, chunk] of chunks.entries()) {
      let result;
      chunk.then(v => { result = v; });
      assert.deepEqual(result, resultFor(handles, program[j], state.keys[j][0] === -1));
      for (const [i, { site }] of observers.entries()) assert.equal(values[i + 1] === result, chunks[site] === chunk);
    }
    writeFileSync(traceFile, trace.map(obs => JSON.stringify(obs)).join('\n') + '\n');
    const output = execFileSync(bin, ['conform', '-hidden', '0', '-trace', traceFile, model],
      { encoding: 'utf8', timeout: 8000 });
    assert.match(output, /Trace conforms/);
  } finally {
    delete globalThis.__rtlaFlightClient;
    input.destroy();
  }
}

const scratch = mkdtempSync(join(tmpdir(), 'flight-mixed-site-pairs-'));
try {
  for (const [profile, handles] of Object.entries(profiles)) {
    const program = programFor(profile, handles);
    const word = lanesFor(handles);
    const bytes = Buffer.from(execFileSync(process.execPath, ['--conditions=react-server',
      capture, artifacts, '.', bin, profile], { encoding: 'utf8', timeout: 8000 }), 'base64');
    assert.deepEqual(bytes, Buffer.concat([...word.root, ...word.lanes.flat()].map(row => row.bytes)));
    let count = 0;
    for (const observers of pairs(program)) {
      for (const mode of ['early', 'reverse', 'before-j1', 'ready', 'late', ...(profile === 'X-main' ? ['retained'] : [])]) {
        await replay(profile, handles, program, word, observers, mode, join(scratch, 'trace.jsonl'));
        count++;
      }
    }
    console.log(profile, count, 'pinned site-pair replays conform (zero hidden steps)');
  }
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
