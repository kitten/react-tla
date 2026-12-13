import { requireFlightRunner } from './worker.mjs';
// Pinned production capture and public Node stream replay at model landmarks.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';

requireFlightRunner(import.meta.url);

const [artifacts, checker, mode] = process.argv.slice(2);
assert(artifacts && checker,
  'usage: pnpm flight record-yield-slices-source -- <local .react dir> <native-everystate> [--text-yields]');
assert(mode === undefined || mode === '--text-yields');
const direct = mode === '--text-yields';
assert.equal(process.env.NODE_ENV, 'production');
const capture = fileURLToPath(new URL('./owed-returns-source.mjs', import.meta.url));
const load = createRequire(resolve(artifacts, 'source/build/node_modules/react/package.json'));
const manifest = { moduleMap: {}, serverModuleMap: null, moduleLoading: null };
const item = '$' + 'a'.repeat(1365);
const text = 'é'.repeat(1366);
const line = (id, tag, body) => ({ id, tag, body, header: (tag === 72 ? '' : id) + ':' + (tag ? String.fromCharCode(tag) : ''), tail: '\n' });
const def = (id, body) => ({ id, tag: 84, body,
  header: id + ':T' + Buffer.byteLength(body).toString(16) + ',', tail: '' });
const writers = { scalar: '42', 'record-inline': '{"leaf":42}',
  ...(!direct && { 'record-long': '{"leaf":"$4"}' }), text: direct ? '"$3"' : '"$4"' };

for (const [label, writer] of Object.entries(writers)) {
  // This entry point verifies the build stamps and source HEAD before capture.
  const bytes = Buffer.from(execFileSync(process.execPath, ['--conditions=react-server', capture,
    artifacts, '-', checker, direct ? mode : 'record-yield', label], { encoding: 'utf8', timeout: 8000 }), 'base64');
  const { createFromNodeStream } = load('react-server-dom-webpack/client.node');
  const rows = [
    line(0, 72, 'D"https://example.test"'),
    ...(direct ? [line(0, 72, 'D"https://second.test"')] : []),
    line(1, 120, ''),
    line(0, 0, '{"h":null,"sequence":"$1"}'),
    ...(direct ? [def(1, 'é'.repeat(2048)), def(1, '')] : [def(2, item), line(1, 0, '{"leaf":"$2"}')]),
    ...(label === 'record-long' || label === 'text' ? [def(direct ? 3 : 4, text)] : []),
    line(direct ? 2 : 3, 0, writer), line(1, 67, direct ? '"$2"' : '"$3"'),
  ];
  assert.deepEqual(bytes, Buffer.from(rows.map(row => row.header + row.body + row.tail).join('')), label);

  const cuts = [0];
  let end = 0;
  for (const row of rows) {
    for (let i = 0; i < row.header.length; i++) cuts.push(++end);
    const n = Buffer.byteLength(row.body);
    if (n) {
      cuts.push(end + 1);
      if (row.tag === 84) cuts.push(end + 2, end + n - 1);
      cuts.push(end += n);
    }
    if (row.tail) cuts.push(++end);
    // The zero-length row dispatches only once input extends beyond the
    // comma. It does not consume that following byte.
    row.dispatch = end + Number(row.tag === 84 && n === 0);
  }
  assert.equal(new Set(cuts).size, cuts.length);
  assert.equal(end, bytes.length);

  async function replay(offsets) {
    const input = new PassThrough();
    const pending = [];
    let closes = 0;
    // The instrumented build observes literal decoded rows. All actual input
    // and root acquisition still go through the public Node stream API.
    globalThis.__rtlaFlightClient = (event, ...args) => {
      if (event === 'row') pending.push(args);
      if (event === 'close') closes++;
    };
    try {
      const root = createFromNodeStream(input, manifest);
      let from = 0;
      for (const to of offsets) {
        input.write(bytes.subarray(from, to));
        assert.deepEqual(pending.splice(0), rows.filter(row => from < row.dispatch && row.dispatch <= to)
          .map(({ id, tag, body }) => [id, tag, body]), label + ' slice ' + from + '..' + to);
        assert.equal(closes, 0);
        from = to;
      }
      assert.equal(from, end);
      const drained = finished(input, { signal: AbortSignal.timeout(3000) });
      input.end();
      await drained;
      assert.equal(closes, 1);
      assert.deepEqual(pending, []);
      const model = await root;
      assert.equal(model.h, null);
      assert.equal(model.sequence[Symbol.asyncIterator](), model.sequence);
    } finally {
      delete globalThis.__rtlaFlightClient;
      input.destroy();
    }
  }

  // Exercise each edge in a full replay, and the path taking every cut.
  // The model exhausts paths, not just these edge witnesses.
  let edges = 0;
  for (const [i, from] of cuts.entries()) {
    for (const to of cuts.slice(i + 1)) {
      await replay([from, to, end].filter((p, index, list) => p && p !== list[index - 1]));
      edges++;
    }
  }
  await replay(cuts.slice(1));
  console.log(label + ': ' + end + ' bytes, ' + cuts.length + ' landmarks, ' + edges + ' edges and all-cuts path');
}
