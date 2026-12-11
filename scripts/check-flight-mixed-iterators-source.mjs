// Exact pinned words and step-boundary client traces for LLPs 0156 B40 and 0157 B23.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';

const [artifacts, reports, bin, capture] = process.argv.slice(2);
assert(artifacts && reports && bin,
  'usage: check-flight-mixed-iterators-source.mjs <pinned .react> <new report dir> <native-everystate>');
assert.equal(process.env.NODE_ENV, 'production');
const source = resolve(artifacts, 'source');
const pin = readFileSync(new URL('../react.sha', import.meta.url), 'utf8').trim();
for (const stamp of ['built.sha', 'flight.sha']) {
  assert.equal(readFileSync(join(artifacts, stamp), 'utf8').trim(), pin);
}
assert.equal(execFileSync('git', ['-C', source, 'rev-parse', 'HEAD'], { encoding: 'utf8', timeout: 3000 }).trim(), pin);
const load = createRequire(join(source, 'build/node_modules/react/package.json'));
const long = 'é'.repeat(1366);
const record = { leaf: '$' + 'a'.repeat(1365) };
const profiles = {
  'x-main': [
    { items: [record, ''], ret: { leaf: long }, calls: [4] },
    { items: [long], ret: 42, calls: [3] },
  ],
  'x-alt': [
    { items: [record], calls: [3] },
    { items: [], ret: long, calls: [2] },
    { items: [''], calls: [2] },
  ],
  'X-main': [
    { repeat: true, items: [11], ret: 12, calls: [3, 3, 1] },
    { items: [21], ret: 22, calls: [3] },
  ],
  'X-alt': [
    { repeat: true, items: [11, 12], ret: 13, calls: [1, 4] },
    { items: [], calls: [2] },
  ],
};

function fixture(handles) {
  const rows = [];
  let nextId = handles.length + 1;
  const push = (id, tag, body) => rows.push({
    id, tag: tag ? tag.charCodeAt(0) : 0, body,
    bytes: Buffer.from(id.toString(16) + ':' + (tag === 'T' ?
      'T' + Buffer.byteLength(body).toString(16) + ',' + body : tag + body + '\n')),
  });
  const model = (id, value) => push(id, '', JSON.stringify(value));
  handles.forEach((h, i) => push(i + 1, h.repeat ? 'X' : 'x', ''));
  model(0, Object.fromEntries(handles.map((_, i) => ['f' + (i + 1), '$' + (i + 1).toString(16)])));
  const rootLength = rows.length;
  const blocks = handles.map(({ items, ret }, i) => {
    const id = i + 1;
    const counts = [];
    for (const item of items) {
      if (typeof item === 'object') {
        const def = nextId++;
        push(def, 'T', item.leaf);
        model(id, { leaf: '$' + def.toString(16) });
        counts.push(2);
      } else {
        if (typeof item === 'string') push(id, 'T', item);
        else model(id, item);
        counts.push(1);
      }
    }
    if (ret === undefined) {
      push(id, 'C', '');
      counts.push(1);
    } else {
      const writer = nextId++;
      if (typeof ret === 'object' || typeof ret === 'string') {
        const def = nextId++;
        push(def, 'T', ret.leaf ?? ret);
        const ref = '$' + def.toString(16);
        model(writer, typeof ret === 'string' ? ref : { leaf: ref });
        counts.push(3);
      } else {
        model(writer, ret);
        counts.push(2);
      }
      push(id, 'C', JSON.stringify('$' + writer.toString(16)));
    }
    return counts;
  });
  return { rows, rootLength, blocks };
}

if (capture) {
  const { renderToPipeableStream } = load('react-server-dom-webpack/server.node');
  const handles = profiles[capture];
  const gates = handles.map(() => Promise.withResolvers());
  const author = Object.fromEntries(handles.map(({ repeat, items, ret }, i) => {
    async function* generate() {
      await gates[i].promise;
      yield* items;
      return ret;
    }
    return ['f' + (i + 1), repeat ? { [Symbol.asyncIterator]: generate } : generate()];
  }));
  const stream = new PassThrough();
  const chunks = [];
  let released = 0;
  stream.on('data', chunk => {
    chunks.push(chunk);
    const text = Buffer.concat(chunks).toString();
    // Release the first job after the root and each successor after its predecessor's C.
    if (released === 0 && /(?:^|\n)0:.*\n/.test(text)) gates[released++].resolve();
    else if (released < gates.length && text.includes('\n' + released.toString(16) + ':C')) {
      gates[released++].resolve();
    }
  });
  const end = finished(stream, { signal: AbortSignal.timeout(3000) });
  renderToPipeableStream(author, {}, { onError(error) { stream.destroy(error); } }).pipe(stream);
  await end;
  process.stdout.write(Buffer.concat(chunks).toString('base64'));
} else {
  assert.match(execFileSync(resolve(bin), ['-h'], { encoding: 'utf8', timeout: 3000 }), /^everystate 0\.4\.7 /);
  mkdirSync(reports);
  const models = fileURLToPath(new URL('../tree/l4/flight-wire/', import.meta.url));
  const { createFromNodeStream } = load('react-server-dom-webpack/client.node');
  for (const [label, handles] of Object.entries(profiles)) {
    const repeatable = label.startsWith('X');
    const model = repeatable ? 'FlightRepeatableReaders' : 'FlightMultiHandle';
    const tla = resolve(reports, model + '.tla');
    const spec = readFileSync(join(models, model + '.tla'), 'utf8');
    // Name the two disjoint Call arms for conformance. Their union is Call.
    writeFileSync(tla, repeatable ? spec.replace('Next ==', String.raw`CallFast(p) == Call(p) /\ cur'[p] = cur[p]
CallCell(p) == Call(p) /\ cur'[p] = cur[p] + 1
Next ==`).replace(String.raw`\E p \in Readers : Call(p)`,
      String.raw`\E p \in Readers : CallFast(p) \/ CallCell(p)`) : spec);
    const cfg = resolve(reports, label + '.cfg');
    writeFileSync(cfg, readFileSync(join(models, model + (label.endsWith('alt') ? '.alt' : '') + '.cfg'), 'utf8')
      .replace('SPECIFICATION Spec', 'SPECIFICATION SafetySpec').replace(/^PROPERTIES.*\n/m, ''));
    const bytes = Buffer.from(execFileSync(process.execPath, ['--conditions=react-server',
      fileURLToPath(import.meta.url), artifacts, reports, bin, label], { encoding: 'utf8', timeout: 8000 }), 'base64');
    const { rows, rootLength, blocks } = fixture(handles);
    assert.deepEqual(bytes, Buffer.concat(rows.map(r => r.bytes)), label);

    for (const mode of repeatable && label.endsWith('main') ? ['retained', 'late', 'early'] : ['retained', 'late']) {
      const trace = [{}, { action: 'RootWalk' }];
      const write = n => {
        if (!repeatable) for (let k = 0; k < n; k++) trace.push({ action: 'Write' });
      };
      write(rootLength);
      blocks.forEach((counts, h) => counts.forEach(n => {
        trace.push({ action: repeatable ? 'Emit' : 'React', params: [h + 1] });
        write(n);
      }));

      const input = new PassThrough();
      const root = createFromNodeStream(input, { moduleMap: {}, serverModuleMap: null, moduleLoading: null });
      const dispatched = [];
      let closes = 0, offset = 0, seen = 0;
      globalThis.__rtlaFlightClient = (event, ...args) => {
        if (event === 'row') {
          dispatched.push(args);
          // The repeatable model erases the scalar writer rows.
          if (!repeatable || args[0] <= handles.length) trace.push({ action: 'Dispatch', state: { rcv: ++seen } });
        }
        if (event === 'close') closes++;
      };
      try {
        const feed = rs => {
          for (const row of rs) {
            input.write(bytes.subarray(offset, offset + row.bytes.length));
            offset += row.bytes.length;
          }
          assert.deepEqual(dispatched.splice(0), rs.map(({ id, tag, body }) => [id, tag, body]));
        };
        feed(rows.slice(0, rootLength));
        const decoded = await root;
        assert.deepEqual(Object.keys(decoded), handles.map((_, h) => 'f' + (h + 1)));
        const readers = handles.map((profile, h) => {
          const handle = decoded['f' + (h + 1)];
          const first = handle[Symbol.asyncIterator]();
          assert.equal(first === handle, !profile.repeat);
          return profile.calls.map((_, r) => {
            const iterator = r === 0 ? first : handle[Symbol.asyncIterator]();
            if (r > 0) assert.notEqual(iterator, first);
            return { iterator, sites: [] };
          });
        });
        const calls = (h, r, early) => {
          const { iterator, sites } = readers[h][r];
          const { items, calls } = handles[h];
          while (sites.length < calls[r]) {
            const ordinal = sites.length + 1;
            const retained = early || (mode === 'retained' && h === 0 && handles[h].repeat &&
              handles[h].calls.some((n, i) => i === (label.endsWith('main') ? 0 : 1) && n >= ordinal));
            const fast = !retained && ordinal > items.length + 1;
            const chunk = iterator.next();
            assert.equal(chunk.status === 'pending', early);
            if (fast) assert.equal(chunk.status, 'fulfilled');
            const result = { chunk, fast, ordinal, value: undefined };
            sites.push(result);
            chunk.then(value => { result.value = value; }, error => { throw error; });
            trace.push({ action: repeatable ? (fast ? 'CallFast' : 'CallCell') : 'Call',
              params: repeatable ? [[h + 1, r + 1]] : [h + 1],
              ...(!repeatable && { state: { sel: { [h + 1]: sites.map(s => s.fast ? 0 : s.ordinal), '...': 0 } } }) });
          }
        };
        if (mode !== 'late') {
          handles.forEach((handle, h) => calls(h, handle.repeat && label.endsWith('alt') ? 1 : 0, true));
          if (mode === 'early') calls(0, 1, true);
        }
        feed(rows.slice(rootLength));
        const end = finished(input, { signal: AbortSignal.timeout(3000) });
        input.end();
        await end;
        assert.equal(closes, 1);
        handles.forEach((handle, h) => readers[h].forEach((_, r) => calls(h, r, false)));
        const observed = [];
        readers.forEach((rs, h) => rs.forEach(({ sites }) => sites.forEach(site => {
          const { items, ret } = handles[h];
          const k = site.ordinal;
          const value = site.value;
          assert(value);
          assert.deepEqual([value.done, value.value], [k > items.length, k <= items.length ? items[k - 1] :
            k === items.length + 1 ? ret : undefined]);
          if (k > items.length + 1) assert.equal(Object.hasOwn(value, 'value'), site.fast);
          for (const other of observed) {
            const shared = h === other.h && k === other.ordinal && !site.fast && !other.fast;
            assert.equal(site.chunk === other.chunk, shared);
            assert.equal(value === other.value, shared);
          }
          observed.push({ h, ...site });
        })));
      } finally {
        delete globalThis.__rtlaFlightClient;
      }
      const kind = label.startsWith('X') ? 'repeatable' : 'single-shot';
      const path = resolve(reports, kind + '-' + label + '-' + mode);
      writeFileSync(path + '.jsonl', trace.map(obs => JSON.stringify(obs)).join('\n') + '\n');
      const output = execFileSync(resolve(bin), ['conform', '-config', cfg, '-trace', path + '.jsonl', tla],
        { encoding: 'utf8', timeout: 8000 });
      writeFileSync(path + '.log', output);
      console.log(label + ' ' + mode + ': pinned word and boundary trace conform');
    }
  }
}
