import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import { fixture, profiles } from './flight-mixed-iterator-fixture.mjs';
import { loadProductionFlight } from './flight-production-replay.mjs';

const [artifacts, report] = process.argv.slice(2);
assert(artifacts && report, 'usage: check-flight-mixed-callbacks-source.mjs <pinned .react> <new report dir>');
const flight = loadProductionFlight(artifacts);
const dir = resolve(report);
mkdirSync(dir);
const capture = fileURLToPath(new URL('./check-flight-mixed-iterators-source.mjs', import.meta.url));
const models = fileURLToPath(new URL('../tree/l4/flight-wire/', import.meta.url));
const bin = fileURLToPath(new URL('../node_modules/.bin/everystate', import.meta.url));
assert.match(execFileSync(bin, ['-h'], { encoding: 'utf8', timeout: 2000 }), /^everystate 0\.4\.7 /);
const deadline = Date.now() + 120_000;
function conform(name, trace, expected = 0) {
  const file = resolve(dir, name + '.jsonl');
  writeFileSync(file, trace.map(e => JSON.stringify(e)).join('\n') + '\n');
  const remaining = deadline - Date.now();
  assert(remaining > 0);
  const run = spawnSync(bin, ['conform', '-hidden', '0', '-trace', file, 'FlightMixedCallbacks'],
    { cwd: models, encoding: 'utf8', timeout: Math.min(8000, remaining), killSignal: 'SIGKILL' });
  const log = run.stdout + run.stderr;
  writeFileSync(resolve(dir, name + '.log'), log);
  assert.ifError(run.error);
  assert.equal(run.status, expected, log);
  if (expected) assert.match(log, /Trace does not conform.*cannot be matched/);
}

async function replay(profile, handles, word, bytes, mode) {
  const { rows, rootLength, blocks } = word;
  const input = new PassThrough();
  const root = flight.createFromNodeStream(input, flight.manifest);
  const trace = [{ state: { Profile: profile } }];
  const seen = [];
  let offset = 0, closes = 0;
  const delivered = [], selected = [], sites = [];
  const pos = handles.map(() => 0);
  const frozen = handles.map(() => 0);
  const writes = handles.map(() => 0);
  let regs = 0;
  let active = false;
  let actualResult;
  const reject = e => { throw e; };
  const snap = (action, state = {}) => trace.push({
    action, state: structuredClone({ selected, regs, delivered, ...state }),
  });
  globalThis.__rtlaFlightClient = (event, ...args) => {
    if (event === 'row') seen.push(args);
    if (event === 'close') closes++;
  };
  let carried = 0;
  const feed = row => {
    // The empty length row dispatches when the parser sees one more byte.
    const lookahead = Number(row.tag === 'T'.charCodeAt(0) && row.body === '');
    const end = offset + row.bytes.length - carried + lookahead;
    assert(end <= bytes.length && input.write(bytes.subarray(offset, end)));
    offset = end;
    carried = lookahead;
    assert.deepEqual(seen.splice(0), [[row.id, row.tag, row.body]]);
  };
  try {
    rows.slice(0, rootLength).forEach(row => feed(row));
    const decoded = await root;
    assert.deepEqual(Object.keys(decoded), handles.map((_, i) => 'f' + (i + 1)));
    snap('Root', { root: true });
    const program = handles.flatMap((handle, h) => {
      const instance = decoded['f' + (h + 1)];
      const readers = handle.calls.map(n => ({
        n, reader: instance[Symbol.asyncIterator](),
      }));
      assert.equal(readers[0].reader === instance, !handle.repeat);
      assert.equal(new Set(readers.map(r => r.reader)).size, readers.length);
      if (profile === 'X-alt' && h === 0) readers.reverse();
      return readers.flatMap(({ n, reader }) =>
        Array.from({ length: n }, (_, i) => ({ reader, h, k: i + 1 })));
    });
    const second = profile === 'X-main' ? 3 : profile === 'X-alt' ? 4 : 0;
    const firstWrite = handles[0].repeat ? 1 : 2;
    const issueUntil = count => {
      while (sites.length < count) {
        const { reader, h, k } = program[sites.length];
        const chunk = reader.next();
        const fast = frozen[h] > 0 && k > frozen[h];
        if (fast) assert.equal(chunk.status, 'fulfilled');
        if (frozen[h] === 0 && k > writes[h]) assert.equal(chunk.status, 'pending');
        else assert.notEqual(chunk.status, 'pending');
        const key = fast ? [0, sites.length + 1] : [h + 1, k];
        for (const old of sites) assert.equal(chunk === old.chunk,
          key[0] === old.key[0] && key[1] === old.key[1]);
        sites.push({ chunk, h, k, fast, key });
        selected.push(fast ? 0 : k);
        snap('Issue');
      }
    };

    function record(id, site, receiver, args) {
      assert.equal(receiver, undefined);
      assert.equal(args.length, 1);
      assert.deepEqual(args[0], { done: false, value: handles[0].items[0] });
      actualResult ??= args[0];
      assert.equal(args[0], actualResult);
      assert.equal(args[0], site.chunk.value);
      assert.equal(site.chunk, sites[0].chunk);
      delivered.push([id, site.key, handles[0].repeat ? '11' : 'record-A']);
    }

    const attachUntil = count => {
      while (regs < count) {
        const id = ++regs;
        const site = sites[id === 2 ? second : 0];
        const before = delivered.length;
        const ready = pos[0] >= firstWrite;
        assert.equal(site.chunk.then(function (...args) {
          record(id, site, this, args);
          if (id === 1) {
            active = true;
            assert.equal(site.chunk.then(function (...nested) {
              assert(active);
              record(0, site, this, nested);
            }, reject), undefined);
            assert.equal(delivered.at(-1)[0], 0);
            active = false;
            record(4, site, this, args);
          }
          return 'ignored';
        }, reject), undefined);
        assert.equal(delivered.length - before, ready ? (id === 1 ? 3 : 1) : 0);
        snap('Attach');
      }
    };

    if (mode !== 'late' && mode !== 'recipe') {
      issueUntil(mode === 'retained' ? second : program.length);
      // retained calls only the first reader on f1 before C, not its peer.
      attachUntil(mode === 'pending' ? 3 : 1);
      assert.equal(sites[0].chunk.status, 'pending');
    }

    let n = rootLength;
    for (const [h, sizes] of blocks.entries()) {
      for (const [job, size] of sizes.entries()) {
        for (let i = 0; i < size; i++) {
          const before = delivered.length;
          const row = rows[n++];
          feed(row);
          pos[h]++;
          if (i === size - 1) writes[h]++;
          if (job === sizes.length - 1 && i === size - 1) {
            assert.equal(rows[n - 1].tag, 'C'.charCodeAt(0));
            frozen[h] = Math.max(sizes.length, ...sites.filter(s => s.h === h).map(s => s.k));
          }
          const selectedWrite = h === 0 && pos[h] === firstWrite;
          assert.equal(delivered.length - before, selectedWrite && regs ? regs + 2 : 0);
          snap('Dispatch', { pos, frozen });
          if (selectedWrite && mode === 'split') attachUntil(3);
          if (selectedWrite && mode === 'recipe') {
            issueUntil(program.length);
            assert.equal(sites[0].chunk.status, 'resolved_model');
            attachUntil(3);
          }
        }
      }
    }
    assert.equal(offset, bytes.length);
    const end = finished(input, { signal: AbortSignal.timeout(3000) });
    input.end();
    await end;
    assert.equal(closes, 1);
    snap('End', { eof: true });
    issueUntil(program.length);
    if (mode === 'late') assert.equal(sites[0].chunk.status, 'resolved_model');
    attachUntil(3);
    assert.deepEqual(delivered.map(e => e[0]), [1, 0, 4, 2, 3]);

    // Read observations after the matched program. These probes cannot influence
    // which cell was selected or when a checked callback ran.
    const observations = [];
    for (const s of sites) {
      let result;
      s.chunk.then(v => { result = v; }, reject);
      const { items, ret } = handles[s.h];
      assert.deepEqual([result.done, result.value],
        [s.k > items.length, s.k <= items.length ? items[s.k - 1] :
          s.k === items.length + 1 ? ret : undefined]);
      if (s.k > items.length + 1) assert.equal(Object.hasOwn(result, 'value'), s.fast);
      for (const other of observations) assert.equal(other.result === result, other.chunk === s.chunk);
      observations.push({ chunk: s.chunk, result });
    }
    return trace;
  } finally {
    delete globalThis.__rtlaFlightClient;
    input.destroy();
  }
}

for (const [profile, handles] of Object.entries(profiles)) {
  const word = fixture(handles);
  const bytes = Buffer.from(execFileSync(process.execPath, ['--conditions=react-server',
    capture, artifacts, dir, bin, profile], { encoding: 'utf8', timeout: 8000 }), 'base64');
  assert.deepEqual(bytes, Buffer.concat(word.rows.map(r => r.bytes)), profile);
  for (const mode of ['pending', 'split', 'recipe', 'late', ...(profile.startsWith('X') ? ['retained'] : [])]) {
    const trace = await replay(profile, handles, word, bytes, mode);
    conform(profile + '-' + mode, trace);
    if (profile === 'x-main' && mode === 'pending') {
      const reordered = structuredClone(trace);
      const wake = reordered.find(e => e.state?.delivered?.length === 5);
      [wake.state.delivered[1], wake.state.delivered[2]] =
        [wake.state.delivered[2], wake.state.delivered[1]];
      conform('rejected-nested-order', reordered, 20);
    }
    if (profile === 'X-main' && mode === 'late') {
      const alias = structuredClone(trace);
      const fast = alias.find(e => e.action === 'Issue' && e.state.selected.length === 6);
      fast.state.selected[5] = 3;
      conform('rejected-fast-as-retained', alias, 20);
    }
    console.log(profile, mode, 'pinned direct callbacks conform');
  }
}
