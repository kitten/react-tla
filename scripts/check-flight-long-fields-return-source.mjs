// LLP 0149 B11–B12. Capture the pinned production word, then replay whole rows.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';

const [artifacts, reports, checker, capture] = process.argv.slice(2);
assert(artifacts && reports && checker,
  'usage: check-flight-long-fields-return-source.mjs <local .react dir> <new report dir> <native everystate>');
assert.equal(process.env.NODE_ENV, 'production');
const source = resolve(artifacts, 'source');
const pin = readFileSync(new URL('../react.sha', import.meta.url), 'utf8').trim();
for (const stamp of ['built.sha', 'flight.sha']) {
  assert.equal(readFileSync(join(artifacts, stamp), 'utf8').trim(), pin);
}
assert.equal(execFileSync('git', ['-C', source, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(), pin);
const load = createRequire(join(source, 'build/node_modules/react/package.json'));

const href = 'https://example.test';
const first = '$' + 'a'.repeat(1365);
const last = 'é'.repeat(1366);
const profiles = {
  one: { first, middle: null },
  distinct: { first, middle: null, last },
  equal: { first, middle: null, last: first },
};

if (capture) {
  const React = load('react');
  const { prefetchDNS } = load('react-dom');
  const { renderToPipeableStream } = load('react-server-dom-webpack/server.node');
  function Hint() {
    prefetchDNS(href);
    if (capture === 'one') prefetchDNS(href);
    return null;
  }
  async function* authored() {
    if (capture !== 'one') prefetchDNS(href);
    yield 'item';
    return profiles[capture];
  }
  const stream = new PassThrough();
  const chunks = [];
  stream.on('data', bytes => chunks.push(bytes));
  const end = finished(stream, { signal: AbortSignal.timeout(3000) });
  renderToPipeableStream({ h: React.createElement(Hint), sequence: authored() }, {}, {
    onError(error) { stream.destroy(error); },
  }).pipe(stream);
  await end;
  process.stdout.write(Buffer.concat(chunks).toString('base64'));
} else {
  mkdirSync(reports);
  const { createFromNodeStream } = load('react-server-dom-webpack/client.node');
  const spec = fileURLToPath(new URL('../tree/l4/flight-wire/FlightLongFieldsReturn.tla', import.meta.url));
  const base = readFileSync(spec.replace(/\.tla$/, '.cfg'), 'utf8');
  const manifest = { moduleMap: {}, serverModuleMap: null, moduleLoading: null };

  function tokens({ done, value }, record) {
    if (!done) {
      assert.equal(value, 'item');
      return ['yield', ['item']];
    }
    if (value === undefined) return ['done', []];
    assert.equal(Object.getPrototypeOf(value), Object.prototype);
    assert.deepEqual(Object.keys(value), Object.keys(record));
    assert.deepEqual(value, record);
    return ['done', Object.entries(value).map(([key, text]) =>
      [key, text === null ? 'null' : text === first ? 'dollar-text' : 'unicode-text'])];
  }

  let traces = 0;
  for (const [label, record] of Object.entries(profiles)) {
    const p = label === 'one' ? 1 : 2;
    const captured = execFileSync(process.execPath, ['--conditions=react-server',
      fileURLToPath(import.meta.url), artifacts, reports, checker, label],
    { encoding: 'utf8', timeout: 8000 });
    const bytes = Buffer.from(captured, 'base64');
    const text = (id, value) => [id, 84, value, id + ':T' + Buffer.byteLength(value).toString(16) + ',' + value];
    const writer = p === 1 ? '{"first":"$3","middle":null}' : '{"first":"$3","middle":null,"last":"$4"}';
    const rows = [
      [0, 72, 'D' + JSON.stringify(href), ':HD' + JSON.stringify(href) + '\n'],
      [1, 120, '', '1:x\n'],
      [0, 0, '{"h":null,"sequence":"$1"}', '0:{"h":null,"sequence":"$1"}\n'],
      text(1, 'item'), text(3, first),
      ...(p === 1 ? [] : [text(4, record.last)]),
      [2, 0, writer, '2:' + writer + '\n'],
      [1, 67, '"$2"', '1:C"$2"\n'],
    ];
    assert.deepEqual(bytes, Buffer.from(rows.map(row => row[3]).join('')));
    const config = resolve(reports, label + '.cfg');
    writeFileSync(config, base.replace('RetP = 1', 'RetP = ' + p)
      .replace('Equal = FALSE', 'Equal = ' + (label === 'equal' ? 'TRUE' : 'FALSE')));

    for (const mode of ['early', 'mixed', 'after-eof']) {
      const stream = new PassThrough();
      const root = createFromNodeStream(stream, manifest);
      let sequence, received = 0, hint = false, issued = 0, eof = false, closes = 0;
      const results = Array.from({ length: 3 }, () => ['uncalled', []]);
      const dispatched = [];
      const trace = [];
      const snap = action => trace.push({ action, state: structuredClone({ received, hint, issued, results, eof }) });
      const rejections = [];
      function request() {
        const i = issued++;
        results[i] = ['pending', []];
        sequence.next().then(val => { results[i] = tokens(val, record); }, err => rejections.push(err));
        snap('Request');
      }
      globalThis.__rtlaFlightClient = (event, ...args) => {
        if (event === 'row') dispatched.push(args);
        if (event === 'close') closes++;
      };
      try {
        snap();
        let offset = 0;
        for (const [id, tag, body, wire] of rows) {
          const end = offset + Buffer.byteLength(wire);
          stream.write(bytes.subarray(offset, end));
          offset = end;
          assert.deepEqual(dispatched.splice(0), [[id, tag, body]]);
          assert.deepEqual(rejections, []);
          if (tag === 72) hint = true;
          else received++;
          snap(tag === 72 ? 'Hint' : 'Receive');
          if (received === 2) {
            const model = await root;
            assert.equal(model.h, null);
            sequence = model.sequence;
            assert.equal(sequence[Symbol.asyncIterator](), sequence);
            if (mode === 'early') while (issued < 3) request();
            if (mode === 'mixed') request();
          }
          if (mode === 'mixed' && tag === 84 && id === 3) request();
          if (mode === 'mixed' && tag === 67) request();
        }
        const end = finished(stream, { signal: AbortSignal.timeout(3000) });
        stream.end();
        await end;
        assert.equal(closes, 1);
        eof = true;
        snap('EOF');
        while (issued < 3) request();
        assert.deepEqual(rejections, []);
        assert.deepEqual(results, [tokens({ done: false, value: 'item' }, record),
          tokens({ done: true, value: record }, record), ['done', []]]);
      } finally {
        delete globalThis.__rtlaFlightClient;
      }
      const file = resolve(reports, label + '-' + mode + '.jsonl');
      writeFileSync(file, trace.map(obs => JSON.stringify(obs)).join('\n') + '\n');
      const output = execFileSync(resolve(checker), ['conform', '-config', config, '-trace', file, spec],
        { encoding: 'utf8', timeout: 3000 });
      writeFileSync(file.replace(/\.jsonl$/, '.log'), output);
      traces++;
    }
  }
  console.log(`Pinned React ${pin}: ${traces} complete-row traces conform`);
}
