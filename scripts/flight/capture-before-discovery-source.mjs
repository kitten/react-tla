import { requireFlightRunner } from './worker.mjs';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';

requireFlightRunner(import.meta.url);

const [artifactArg, capture, mode, bit] = process.argv.slice(2);
assert(artifactArg, 'usage: pnpm flight capture-before-discovery-source --mode production -- <pinned .react dir>');
assert.equal(process.env.NODE_ENV, 'production');
const here = fileURLToPath(import.meta.url);
const artifacts = resolve(artifactArg);
const source = join(artifacts, 'source');
const pin = readFileSync(new URL('../../react.sha', import.meta.url), 'utf8').trim();
for (const stamp of ['built.sha', 'flight.sha']) {
  assert.equal(readFileSync(join(artifacts, stamp), 'utf8').trim(), pin);
}
assert.equal(execFileSync('git', ['-C', source, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(), pin);
const load = createRequire(join(source, 'build/node_modules/react/package.json'));
const rows = ['', '1:K0', '2:Y1', '0:Q[null,[]]', '0:F["4"]', '3:"$@4"',
  '3:Q["0",["2"]]', '4:Q["3",[]]', '4:Z["1",1]', '0:["$3","$@4","$y2"]', '4:"$$🍐"'];
const rootBatch = [1, 2, 3, 4, 5, 9];
const encoder = ids => Buffer.from(ids.map(id => rows[id] + '\n').join(''));
const text = '$🍐';
const turn = () => new Promise(resolve => setImmediate(resolve));
const step = (action, state = {}, params = []) => ({ action, state, ...(params.length ? { params } : {}) });
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex');

if (capture === 'capture') {
  const writing = bit === 'true';
  const React = load('react');
  const serverPath = load.resolve('react-server-dom-webpack/server.node');
  const { renderToPipeableStream } = load(serverPath);
  const ledger = React.createBitLedger();
  let writes = 0;
  function W() {
    writes++;
    React.addToLedger(ledger);
    return text;
  }
  const outcome = writing ? React.createElement(W) : text;
  const { promise: p, resolve: settle } = Promise.withResolvers();
  const events = [];
  const chunks = [];
  globalThis.__rtlaFlight = (...event) => events.push(event);
  if (mode === 'settled') settle(outcome);
  const { data: d, ledgers: [t] } = React.captureLedgers(p, [ledger]);
  const stream = new PassThrough();
  const end = finished(stream, { signal: AbortSignal.timeout(3000) });
  stream.on('data', bytes => chunks.push(bytes.toString('base64')));
  const request = renderToPipeableStream([d, p, t], {}, {
    onError(error) { stream.destroy(error); },
  });
  if (mode === 'early') {
    request.pipe(stream);
    for (let i = 0; i < 20 && !chunks.length; i++) await turn();
    assert.equal(chunks.length, 1, 'root flushed before settlement');
    settle(outcome);
  } else {
    if (mode !== 'settled') settle(outcome);
    for (let i = 0; i < 20 && !events.some(e => e[0] === 'model' && e[1] === 4); i++) await turn();
    assert(events.some(e => e[0] === 'model' && e[1] === 4), 'retry published before pipe');
    request.pipe(stream);
  }
  await end;
  assert.equal(writes, Number(writing));
  const cjs = join(source, 'build/node_modules/react-server-dom-webpack/cjs');
  console.log(JSON.stringify({ events, chunks, artifact: hash(join(cjs, 'react-server-dom-webpack-server.node.production.js')) }));
} else {
  const { createFromNodeStream } = load('react-server-dom-webpack/client.node');
  const manifest = { moduleMap: {}, serverModuleMap: null, moduleLoading: null };
  const cjs = join(source, 'build/node_modules/react-server-dom-webpack/cjs');
  const model = fileURLToPath(new URL('../../tree/l4/flight-wire/FlightCaptureBeforeDiscovery.tla', import.meta.url));
  const scratch = mkdtempSync(join(tmpdir(), 'flight-capture-before-discovery-'));

  function conform(label, trace, reject = false) {
    const path = join(scratch, label + '.jsonl');
    writeFileSync(path, trace.map(o => JSON.stringify(o)).join('\n') + '\n');
    const run = spawnSync('pnpm', ['--config.verify-deps-before-run=false', '--offline', 'exec',
      'everystate', 'conform', '-trace', path, model], { encoding: 'utf8', timeout: 10_000 });
    assert.ifError(run.error);
    assert.equal(run.status, reject ? 20 : 0, label + '\n' + run.stdout + run.stderr);
    console.log(label + ' ' + (run.stdout || run.stderr).trim().split('\n')[0]);
  }

  async function replay(writing, timing, demand) {
    const { events, chunks, artifact } = JSON.parse(execFileSync(process.execPath, [
      '--conditions=react-server', here, artifacts, 'capture', timing, String(writing),
    ], { encoding: 'utf8', timeout: 5000 }));
    const byName = name => events.filter(e => e[0] === name).map(e => e.slice(1));
    assert.deepEqual(events.map(([name, id]) => [name, id]), [
      ['new', 0], ['attempt', 0], ['new', 3], ['attempt', 3], ['new', 4],
      ['model', 3], ['model', 0], ['ping', 4], ['attempt', 4], ['model', 4],
    ]);
    assert.deepEqual(byName('model'), [5, 9, 10].map(id => {
      const row = rows[id];
      return [Number(row[0]), row.slice(2)];
    }));
    const retry = writing ? [6, 7, 8, 10] : [10];
    const batches = timing === 'early' ? [rootBatch, retry] : [[...rootBatch.slice(0, -2), ...retry.slice(0, -1), 5, 9, 10]];
    const bytes = chunks.map(chunk => Buffer.from(chunk, 'base64'));
    assert.deepEqual(bytes, batches.map(encoder));
    const word = batches.flat();
    assert.equal(Buffer.concat(bytes).length, writing ? 110 : 72);

    const trace = [{ state: { writing } }];
    const log = (...args) => trace.push(step(...args));
    if (timing === 'early') log('Pipe');
    log('Capture', { dedupe: 3, pending: 2 });
    log('ReservePromise', { dedupe: 4, creator: 3, pending: 3 });
    log('PublishRoot', { rootRef: 4, pending: 3 });
    if (timing === 'early') {
      log('Flush', { wire: rootBatch, firstFlush: 3, pending: 1 });
    } else {
      log('RetryBatch');
      log('Pipe');
      log('Flush', { wire: word, firstFlush: 4, pending: 0 });
    }

    const stream = new PassThrough();
    const observed = ['', '', ''];
    let ended = false, root, r = 0, cursor = 0, closed = 0;
    globalThis.__rtlaFlightClient = (event, id, tag, body) => {
      if (event === 'row') {
        const row = word[r++];
        assert.equal(id.toString(16) + ':' + (tag ? String.fromCharCode(tag) : '') + body, rows[row]);
        log('Dispatch', { dispatched: r }, [row]);
      } else if (event === 'close') {
        assert(ended);
        closed++;
        log('End', { eof: true });
      }
    };
    const response = createFromNodeStream(stream, manifest);
    const errors = [];
    const reject = error => errors.push(error);
    function demandRoot() {
      log('Demand', {}, [0]);
      response.then(result => {
        assert(Array.isArray(result));
        assert.equal(result.length, 3);
        assert.equal(result[0], result[1]);
        assert.notEqual(result[0], result[2]);
        assert.equal(typeof result[0].then, 'function');
        assert.equal(typeof result[2].then, 'function');
        root = result;
        log('ReadRoot', { handles: [4, 4, 2] });
      }, reject);
    }
    function demandSlot(i) {
      log('Demand', {}, [i]);
      root[i - 1].then(value => {
        assert.equal(value, i === 3 ? writing : text);
        if (i === 3) assert.equal(closed, 1, 'total must wait for normal EOF');
        observed[i - 1] = i === 3 ? String(value) : value;
        log('Serve', { observed: [...observed] }, [i]);
      }, reject);
    }
    const feed = chunk => {
      cursor += chunk.length;
      log('Receive', { cursor }, [cursor]);
      stream.write(chunk);
    };

    if (demand !== 'after-eof') demandRoot();
    if (demand === 'after-eof') feed(Buffer.concat(bytes));
    else {
      for (const row of word) {
        const line = encoder([row]);
        for (const byte of line) feed(Buffer.from([byte]));
        if (row === 9) {
          assert(root);
          demandSlot(3);
          demandSlot(1);
          if (demand === 'early') demandSlot(2);
          if (timing === 'early') {
            assert.deepEqual(observed, ['', '', '']);
            log('RetryBatch');
            log('Flush', { wire: word, pending: 0 });
          }
        }
      }
      assert.deepEqual(observed, [text, demand === 'early' ? text : '', '']);
    }
    ended = true;
    stream.end();
    await turn();
    assert.equal(closed, 1);
    if (demand === 'after-eof') {
      demandRoot();
      demandSlot(3);
      demandSlot(1);
    }
    if (demand !== 'early') demandSlot(2);
    assert.equal(r, word.length);
    assert.deepEqual(errors, []);
    assert.deepEqual(observed, [text, text, String(writing)]);
    const label = [writing ? 'write' : 'empty', timing, demand].join('-');
    conform(label, trace);
    return { artifact, trace };
  }

  try {
    console.log('pin=' + pin + ' client=' + hash(join(cjs, 'react-server-dom-webpack-client.node.production.js')));
    for (const writing of [false, true]) {
      for (const [timing, demand] of [['early', 'early'], ['late', 'mixed'], ['settled', 'after-eof']]) {
        const { artifact, trace } = await replay(writing, timing, demand);
        if (!writing && timing === 'early') console.log('server=' + artifact);
        if (writing && timing === 'early') {
          const swapped = structuredClone(trace);
          swapped.find(o => o.action === 'ReadRoot').state.handles = [3, 4, 2];
          conform('reject-split-alias', swapped, true);
          const early = structuredClone(trace);
          const serveTotal = early.findIndex(o => o.action === 'Serve' && o.params[0] === 3);
          const eof = early.findIndex(o => o.action === 'End');
          early.splice(eof, 0, ...early.splice(serveTotal, 1));
          conform('reject-total-before-close', early, true);
          const partial = structuredClone(trace);
          const root = partial.findIndex(o => o.action === 'Dispatch' && o.params[0] === 9);
          [partial[root - 1], partial[root]] = [partial[root], partial[root - 1]];
          conform('reject-model-before-lf', partial, true);
        }
      }
    }
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}
