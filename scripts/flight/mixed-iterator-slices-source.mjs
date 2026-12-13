import { requireFlightRunner } from './worker.mjs';
// Replay the exact successful main words through the pinned public Node client.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import { fixture, profiles } from '../flight-mixed-iterator-fixture.mjs';

requireFlightRunner(import.meta.url);

const [artifacts, reports, checker] = process.argv.slice(2);
assert(artifacts && reports && checker,
  'usage: pnpm flight mixed-iterator-slices-source -- <pinned .react> <new report dir> <native-everystate>');
assert.equal(process.env.NODE_ENV, 'production');
const deadline = Date.now() + 9 * 60_000;
const bin = resolve(checker);
const capture = fileURLToPath(new URL('./mixed-iterators-source.mjs', import.meta.url));
const spec = fileURLToPath(new URL('../../tree/l4/flight-wire/FlightMixedIteratorSlices.tla', import.meta.url));
const load = createRequire(resolve(artifacts, 'source/build/node_modules/react/package.json'));
const { createFromNodeStream } = load('react-server-dom-webpack/client.node');
mkdirSync(reports);

for (const profile of ['x', 'X']) {
  const label = profile + '-main';
  const bytes = Buffer.from(execFileSync(process.execPath, ['--conditions=react-server', capture,
    artifacts, '-', bin, label], { encoding: 'utf8', timeout: 8000 }), 'base64');
  const { rows, blocks } = fixture(profiles[label]);
  assert.deepEqual(bytes, Buffer.concat(rows.map(row => row.bytes)), label);

  const cuts = [0];
  let end = 0;
  for (const row of rows) {
    const text = row.tag === 84;
    const body = Buffer.byteLength(row.body);
    const header = row.bytes.length - body - Number(!text);
    for (let i = 0; i < header; i++) cuts.push(++end);
    if (body) {
      cuts.push(end + 1);
      if (text) cuts.push(end + 2, end + body - 1);
      end += body;
      if (body > 1) cuts.push(end);
    }
    if (!text) cuts.push(++end);
    row.dispatch = end + Number(text && body === 0);
  }
  assert(cuts.every((cut, i) => i === 0 || cut > cuts[i - 1]));
  assert.equal(end, bytes.length);
  async function replay(offsets) {
    assert(Date.now() < deadline, 'mixed slice replay timed out');
    const input = new PassThrough();
    const dispatched = [];
    let closes = 0;
    globalThis.__rtlaFlightClient = (event, ...args) => {
      if (event === 'row') dispatched.push(args);
      if (event === 'close') closes++;
    };
    try {
      const root = createFromNodeStream(input, { moduleMap: {}, serverModuleMap: null, moduleLoading: null });
      let from = 0;
      for (const to of offsets) {
        // A fresh owned buffer for every offer. No mutation or reuse by the producer.
        const offer = Buffer.alloc(to - from);
        bytes.copy(offer, 0, from, to);
        input.write(offer);
        assert.deepEqual(dispatched.splice(0), rows.filter(row => from < row.dispatch && row.dispatch <= to)
          .map(({ id, tag, body }) => [id, tag, body]), label + ' ' + from + '..' + to);
        assert.equal(closes, 0);
        from = to;
      }
      assert.equal(from, end);
      const drained = finished(input, { signal: AbortSignal.timeout(3000) });
      input.end();
      await drained;
      assert.equal(closes, 1);
      assert.deepEqual(dispatched, []);
      const model = await root;
      assert.deepEqual(Object.keys(model), ['f1', 'f2']);
      assert.equal(model.f1[Symbol.asyncIterator]() === model.f1, profile === 'x');
      assert.equal(model.f2[Symbol.asyncIterator](), model.f2);
    } finally {
      delete globalThis.__rtlaFlightClient;
      input.destroy();
    }
  }

  let edges = 0;
  for (const [i, from] of cuts.entries()) {
    for (const to of cuts.slice(i + 1)) {
      await replay([from, to, end].filter((p, j, list) => p && p !== list[j - 1]));
      edges++;
    }
  }
  await replay(cuts.slice(1));

  // Producer steps are inferred from fixed normalized blocks, not from
  // data events. The observed all-cuts replay supplies the Receive sequence.
  const trace = [{ state: { profile } }];
  for (let j = 0; j < 1 + blocks.flat().length; j++) trace.push({ action: 'Commit' });
  for (let pub = 1; pub <= rows.length; pub++) trace.push({ action: 'Publish', state: { pub } });
  for (let pos = 1; pos < cuts.length; pos++) {
    trace.push({ action: 'Receive', state: { goal: pos } });
    trace.push({ action: 'Scan', state: { pos, offset: cuts[pos] } });
  }
  trace.push({ action: 'EOF' });
  const reportName = label.startsWith('X') ? 'repeatable-main' : 'single-shot-main';
  const path = resolve(reports, reportName + '.jsonl');
  writeFileSync(path, trace.map(obs => JSON.stringify(obs)).join('\n') + '\n');
  const log = execFileSync(bin, ['conform', '-config', spec.replace(/\.tla$/, '.cfg'), '-trace', path, spec],
    { encoding: 'utf8', timeout: Math.min(30_000, deadline - Date.now()) });
  writeFileSync(resolve(reports, reportName + '.log'), log);
  console.log(label + ': ' + end + ' bytes, ' + cuts.length + ' landmarks, ' + edges + ' edges and all-cuts trace');
}
