import { requireFlightRunner } from './worker.mjs';
// Pinned wire and single-reader controller traces for the bounded owed programs.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';

requireFlightRunner(import.meta.url);

const [artifacts, reports, checker, profile, capture] = process.argv.slice(2);
assert(artifacts && reports && checker,
  'usage: pnpm flight owed-returns-source -- <local .react dir> <new report dir> <native-everystate> [--text-yields]');
assert(profile === undefined || profile === '--text-yields' || profile === 'record-yield');
const direct = profile === '--text-yields';
assert.equal(process.env.NODE_ENV, 'production');
const source = resolve(artifacts, 'source');
const pin = readFileSync(new URL('../../react.sha', import.meta.url), 'utf8').trim();
for (const stamp of ['built.sha', 'flight.sha']) {
  assert.equal(readFileSync(join(artifacts, stamp), 'utf8').trim(), pin);
}
assert.equal(execFileSync('git', ['-C', source, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(), pin);
const load = createRequire(join(source, 'build/node_modules/react/package.json'));
const href = 'https://example.test';
const item = { leaf: '$' + 'a'.repeat(1365) };
const text = 'é'.repeat(1366);
const yields = direct ? ['é'.repeat(2048), ''] : [item];
const terminal = yields.length + 1;
const calls = terminal + 2;
const genHref = 'https://second.test';
const returns = { scalar: 42, 'record-inline': { leaf: 42 },
  ...(!direct && { 'record-long': { leaf: text } }), text };

if (capture) {
  const React = load('react');
  const { prefetchDNS } = load('react-dom');
  const { renderToPipeableStream } = load('react-server-dom-webpack/server.node');
  function Hint() {
    prefetchDNS(href);
    return null;
  }
  async function* authored() {
    if (direct) prefetchDNS(genHref);
    await null;
    for (const value of yields) yield direct ? value : { ...value };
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
  const spec = fileURLToPath(new URL('../../tree/l4/flight-wire/FlightSurplusNext.tla', import.meta.url));
  const base = readFileSync(spec.replace(/\.tla$/, '.cfg'), 'utf8');
  // Name the bounded arms of the existing existential for the trace checker.
  const named = resolve(reports, 'FlightSurplusNext.tla');
  const next = readFileSync(spec, 'utf8');
  const quantified = '  \\/ \\E k \\in 1 .. Len(sites) : Then(k)';
  assert(next.includes(quantified));
  const arms = Array.from({ length: calls }, (_, i) => 'Then' + (i + 1));
  writeFileSync(named, next.replace('Next ==', arms.map((arm, i) =>
    arm + ' == ' + (i + 1) + ' <= Len(sites) /\\ Then(' + (i + 1) + ')').join('\n') + '\n\nNext ==')
    .replace(quantified, '  \\/ ' + arms.join(' \\/ ')));
  const json = (id, body, action) => [id, 0, body, id + ':' + body + '\n', action];
  const trow = (id, value, action) =>
    [id, 84, value, id + ':T' + Buffer.byteLength(value).toString(16) + ',' + value, action];
  for (const [label, ret] of Object.entries(returns)) {
    const ref = label.startsWith('record');
    const defs = label === 'record-long' || label === 'text';
    const captured = execFileSync(process.execPath, ['--conditions=react-server',
      fileURLToPath(import.meta.url), artifacts, reports, checker, profile ?? 'record-yield', label],
    { encoding: 'utf8', timeout: 8000 });
    const bytes = Buffer.from(captured, 'base64');
    const u = direct ? 2 : 3;
    const writer = label === 'record-long' ? '{"leaf":"$4"}' :
      label === 'text' ? JSON.stringify('$' + (u + 1)) : JSON.stringify(ret);
    const hint = value => [0, 72, 'D' + JSON.stringify(value), ':HD' + JSON.stringify(value) + '\n'];
    const rows = [
      hint(href), ...(direct ? [hint(genHref)] : []),
      [1, 120, '', '1:x\n'],
      json(0, '{"h":null,"sequence":"$1"}'),
      ...(direct ? yields.map(value => trow(1, value, 'Row')) :
        [trow(2, item.leaf), json(1, '{"leaf":"$2"}', 'Row')]),
      ...(defs ? [trow(u + 1, text)] : []), json(u, writer, 'URow'),
      [1, 67, '"$' + u + '"', '1:C"$' + u + '"\n', 'Close'],
    ];
    assert.deepEqual(bytes, Buffer.from(rows.map(row => row[3]).join('')), label);
    const cfg = resolve(reports, label + '.cfg');
    writeFileSync(cfg, base.replace('M = 2', 'M = ' + yields.length).replace('K = 6', 'K = ' + calls)
      .replace('Recs = {1}', direct ? 'Recs = {}' : 'Recs = {1}')
      .replace('Ret = "ref"', 'Ret = "' + (ref ? 'ref' : label === 'text' ? 'text' : 'plain') + '"')
      .replace('RefHasDefs = TRUE', 'RefHasDefs = ' + (label === 'record-long' ? 'TRUE' : 'FALSE')));

    const programs = [['mixed', terminal + 1, false], ['late', 0, false]];
    if (direct) programs.push(['late-attachment', terminal + 1, true]);
    for (const [mode, early, deferExtra] of programs) {
      const input = new PassThrough();
      const root = createFromNodeStream(input, manifest);
      let sequence, writing, closes = 0;
      const trace = [{}], sites = [], values = [], chunks = [], dispatched = [], errors = [];
      let attachExtra;
      function request() {
        const ordinal = sites.length + 1;
        const fast = ordinal > early && ordinal > terminal;
        const chunk = sequence.next();
        chunks.push(chunk);
        assert.equal(chunk.status, fast ? 'fulfilled' : ordinal <= early ? 'pending' :
          direct && ordinal < terminal ? 'fulfilled' : 'resolved_model');
        sites.push({ cell: fast ? -1 : ordinal - 1, early: ordinal <= early, fin: ordinal > early, '...': 0 });
        trace.push({ action: 'Call', state: { sites: [...sites] } });
        const attach = () => chunk.then(value => {
          values[ordinal - 1] = value;
          if (writing) {
            const action = ordinal < terminal ? 'Row' : ordinal === terminal ? 'Close' : 'Loop';
            assert.equal(writing, ordinal < terminal ? 'Row' : 'Close');
            trace.push({ action, state: { wake: ordinal - 1 } },
              { action: 'EndWake', state: { wake: -1 } });
          } else if (!fast && !(direct && ordinal < terminal)) {
            trace.push({ action: 'Then' + ordinal });
          }
        }, error => errors.push(error));
        if (deferExtra && ordinal === terminal + 1) attachExtra = attach;
        else {
          attach();
          if (ordinal <= early) trace.push({ action: 'Then' + ordinal });
        }
      }

      globalThis.__rtlaFlightClient = (event, ...args) => {
        if (event === 'row') dispatched.push(args);
        if (event === 'close') closes++;
      };
      try {
        let offset = 0, prefed = 0;
        for (const [id, tag, body, wire, action] of rows) {
          const size = Buffer.byteLength(wire);
          writing = action;
          const before = trace.length;
          // The parser completes an empty T row when it sees the next byte.
          const lookahead = tag === 84 && body === '' ? 1 : 0;
          input.write(bytes.subarray(offset + prefed, offset + size));
          if (lookahead) {
            assert.deepEqual(dispatched, []);
            input.write(bytes.subarray(offset + size, offset + size + lookahead));
          }
          prefed = lookahead;
          writing = undefined;
          offset += size;
          assert.deepEqual(dispatched.splice(0), [[id, tag, body]]);
          if (action && trace.length === before) trace.push({ action });
          if (action === 'Close' && deferExtra) {
            assert.equal(chunks[terminal].status, 'resolved_model');
            trace.push({ action: 'Loop' });
          }
          if (id === 0 && tag === 0) {
            const model = await root;
            assert.equal(model.h, null);
            sequence = model.sequence;
            assert.equal(sequence[Symbol.asyncIterator](), sequence);
            for (let i = 0; i < early; i++) request();
          }
        }
        assert.equal(values.filter(Boolean).length, early - Number(deferExtra));
        const end = finished(input, { signal: AbortSignal.timeout(3000) });
        input.end();
        await end;
        assert.equal(closes, 1);
        if (deferExtra) attachExtra();
        while (sites.length < calls) request();
        assert.deepEqual(errors, []);
        assert.equal(new Set(chunks).size, calls);
        assert.equal(new Set(values).size, calls);
        assert.deepEqual(values.slice(0, terminal),
          [...yields.map(value => ({ done: false, value })), { done: true, value: ret }]);
        if (ref && !direct) assert.notEqual(values[0].value, values[1].value);
        for (const [i, value] of values.slice(terminal).entries()) {
          assert.equal(value.done, true);
          assert.equal(value.value, undefined);
          assert.equal(Object.hasOwn(value, 'value'), i + terminal + 1 > early);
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
    console.log(label + ': pinned word and controller traces conform');
  }
}
