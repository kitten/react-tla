// Pinned wire and single-reader controller traces for LLP 0155 B18.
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
  'usage: check-flight-owed-returns-source.mjs <local .react dir> <new report dir> <native-everystate>');
assert.equal(process.env.NODE_ENV, 'production');
const source = resolve(artifacts, 'source');
const pin = readFileSync(new URL('../react.sha', import.meta.url), 'utf8').trim();
for (const stamp of ['built.sha', 'flight.sha']) {
  assert.equal(readFileSync(join(artifacts, stamp), 'utf8').trim(), pin);
}
assert.equal(execFileSync('git', ['-C', source, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(), pin);
const load = createRequire(join(source, 'build/node_modules/react/package.json'));
const href = 'https://example.test';
const item = { leaf: '$' + 'a'.repeat(1365) };
const text = 'é'.repeat(1366);
const returns = { scalar: 42, 'record-inline': { leaf: 42 }, 'record-long': { leaf: text }, text };

if (capture) {
  const React = load('react');
  const { prefetchDNS } = load('react-dom');
  const { renderToPipeableStream } = load('react-server-dom-webpack/server.node');
  function Hint() {
    prefetchDNS(href);
    return null;
  }
  async function* authored() {
    await null;
    yield { ...item };
    return returns[capture];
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
  const manifest = { moduleMap: {}, serverModuleMap: null, moduleLoading: null };
  const spec = fileURLToPath(new URL('../tree/l4/flight-wire/FlightSurplusNext.tla', import.meta.url));
  const base = readFileSync(spec.replace(/\.tla$/, '.cfg'), 'utf8');
  // Name the four arms of the existing existential for the trace checker.
  const named = resolve(reports, 'FlightSurplusNext.tla');
  const next = readFileSync(spec, 'utf8');
  const quantified = '  \\/ \\E k \\in 1 .. Len(sites) : Then(k)';
  assert(next.includes(quantified));
  const arms = [1, 2, 3, 4].map(k => 'Then' + k);
  writeFileSync(named, next.replace('Next ==', arms.map((arm, i) =>
    arm + ' == ' + (i + 1) + ' <= Len(sites) /\\ Then(' + (i + 1) + ')').join('\n') + '\n\nNext ==')
    .replace(quantified, '  \\/ ' + arms.join(' \\/ ')));
  const json = (id, body, action) => [id, 0, body, id + ':' + body + '\n', action];
  const trow = (id, value) => [id, 84, value, id + ':T' + Buffer.byteLength(value).toString(16) + ',' + value];
  for (const [label, ret] of Object.entries(returns)) {
    const ref = label.startsWith('record');
    const defs = label === 'record-long' || label === 'text';
    const captured = execFileSync(process.execPath, ['--conditions=react-server',
      fileURLToPath(import.meta.url), artifacts, reports, checker, label],
    { encoding: 'utf8', timeout: 8000 });
    const bytes = Buffer.from(captured, 'base64');
    const writer = label === 'record-long' ? '{"leaf":"$4"}' :
      label === 'text' ? '"$4"' : JSON.stringify(ret);
    const rows = [
      [0, 72, 'D' + JSON.stringify(href), ':HD' + JSON.stringify(href) + '\n'],
      [1, 120, '', '1:x\n'],
      json(0, '{"h":null,"sequence":"$1"}'),
      trow(2, item.leaf), json(1, '{"leaf":"$2"}', 'Row'),
      ...(defs ? [trow(4, text)] : []), json(3, writer, 'URow'),
      [1, 67, '"$3"', '1:C"$3"\n', 'Close'],
    ];
    assert.deepEqual(bytes, Buffer.from(rows.map(row => row[3]).join('')), label);
    const cfg = resolve(reports, label + '.cfg');
    writeFileSync(cfg, base.replace('M = 2', 'M = 1').replace('K = 6', 'K = 4')
      .replace('Ret = "ref"', 'Ret = "' + (ref ? 'ref' : label === 'text' ? 'text' : 'plain') + '"')
      .replace('RefHasDefs = TRUE', 'RefHasDefs = ' + (label === 'record-long' ? 'TRUE' : 'FALSE')));

    for (const [mode, early] of [['mixed', 3], ['late', 0]]) {
      const input = new PassThrough();
      const root = createFromNodeStream(input, manifest);
      let sequence, writing, closes = 0;
      const trace = [{}], sites = [], values = [], chunks = [], dispatched = [], errors = [];
      function request() {
        const ordinal = sites.length + 1;
        const fast = ordinal > early && ordinal >= 3;
        const chunk = sequence.next();
        chunks.push(chunk);
        assert.equal(chunk.status, fast ? 'fulfilled' : ordinal <= early ? 'pending' : 'resolved_model');
        sites.push({ cell: fast ? -1 : ordinal - 1, early: ordinal <= early, fin: ordinal > early, '...': 0 });
        trace.push({ action: 'Call', state: { sites: [...sites] } });
        chunk.then(value => {
          values[ordinal - 1] = value;
          if (writing) {
            const action = ordinal === 1 ? 'Row' : ordinal === 2 ? 'Close' : 'Loop';
            assert.equal(writing, ordinal === 1 ? 'Row' : 'Close');
            trace.push({ action, state: { wake: ordinal - 1 } },
              { action: 'EndWake', state: { wake: -1 } });
          } else if (!fast) {
            trace.push({ action: 'Then' + ordinal });
          }
        }, error => errors.push(error));
        if (ordinal <= early) trace.push({ action: 'Then' + ordinal });
      }

      globalThis.__rtlaFlightClient = (event, ...args) => {
        if (event === 'row') dispatched.push(args);
        if (event === 'close') closes++;
      };
      try {
        let offset = 0;
        for (const [id, tag, body, wire, action] of rows) {
          const size = Buffer.byteLength(wire);
          writing = action;
          const before = trace.length;
          input.write(bytes.subarray(offset, offset + size));
          writing = undefined;
          offset += size;
          assert.deepEqual(dispatched.splice(0), [[id, tag, body]]);
          if (action && trace.length === before) trace.push({ action });
          if (id === 0 && tag === 0) {
            const model = await root;
            assert.equal(model.h, null);
            sequence = model.sequence;
            assert.equal(sequence[Symbol.asyncIterator](), sequence);
            for (let i = 0; i < early; i++) request();
          }
        }
        assert.equal(values.filter(Boolean).length, early);
        const end = finished(input, { signal: AbortSignal.timeout(3000) });
        input.end();
        await end;
        assert.equal(closes, 1);
        while (sites.length < 4) request();
        assert.deepEqual(errors, []);
        assert.equal(new Set(chunks).size, 4);
        assert.equal(new Set(values).size, 4);
        assert.deepEqual(values.slice(0, 2), [{ done: false, value: item }, { done: true, value: ret }]);
        if (ref) assert.notEqual(values[0].value, values[1].value);
        for (const [i, value] of values.slice(2).entries()) {
          assert.equal(value.done, true);
          assert.equal(value.value, undefined);
          assert.equal(Object.hasOwn(value, 'value'), i + 3 > early);
        }
      } finally {
        delete globalThis.__rtlaFlightClient;
      }
      const path = resolve(reports, label + '-' + mode);
      writeFileSync(path + '.jsonl', trace.map(obs => JSON.stringify(obs)).join('\n') + '\n');
      const output = execFileSync(resolve(checker), ['conform', '-config', cfg, '-trace', path + '.jsonl', named],
        { encoding: 'utf8', timeout: 3000 });
      writeFileSync(path + '.log', output);
    }
    console.log(label + ': pinned word and mixed/late controller traces conform');
  }
}
