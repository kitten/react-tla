import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  captureServerJSON, feedLedgerWord, ledgerConformance, ledgerSchedules, ledgerTrace,
  rejectLedgerEdits, startLedgerCapture,
} from '../../../../src/flight/shared/production-replay.mjs';
import { flightFileHash, openPinnedFlightNode } from '../../../../src/flight/shared/node-artifacts.mjs';

const [artifacts, capture, mode, bit] = process.argv.slice(2);
assert(artifacts, 'usage: pnpm flight captured-reuse --mode production -- <pinned .react dir>');
assert.equal(process.env.NODE_ENV, 'production');
const here = fileURLToPath(import.meta.url);
const source = resolve(artifacts, 'source');
const { pin, load } = openPinnedFlightNode(artifacts, { source });
const rows = ['', '2:K0', '3:Y2', '0:Q[null,[]]', '4:Q["0",["3"]]', '4:F["1"]',
  '1:Q["0",[]]', '1:Z["2",1]', '0:["$@1","$@1","$y3"]', '1:"$$🍐"'];
const rootBatch = [1, 2, 3, 4, 5, 8];
const text = '$🍐';
const turn = () => new Promise(resolve => setImmediate(resolve));

if (capture === 'capture') {
  const writing = bit === 'true';
  const { chunks, events, request, stream, end, settle, writes } =
    startLedgerCapture(load, writing, mode, text, (d, p, t) => [p, d, t]);
  if (mode === 'early') {
    request.pipe(stream);
    for (let i = 0; i < 20 && !chunks.length; i++) await turn();
    assert.equal(chunks.length, 1, 'root flushed before settlement');
    settle();
  } else {
    if (mode !== 'settled') settle();
    for (let i = 0; i < 20 && !events.some(e => e[0] === 'model' && e[1] === 1); i++) await turn();
    assert(events.some(e => e[0] === 'model' && e[1] === 1), 'retry published before pipe');
    request.pipe(stream);
  }
  await end;
  assert.equal(writes(), Number(writing));
  const cjs = join(source, 'build/node_modules/react-server-dom-webpack/cjs');
  console.log(JSON.stringify({ events, chunks, artifact: flightFileHash(join(cjs, 'react-server-dom-webpack-server.node.production.js')) }));
} else {
  const { createFromNodeStream } = load('react-server-dom-webpack/client.node');
  const manifest = { moduleMap: {}, serverModuleMap: null, moduleLoading: null };
  const cjs = join(source, 'build/node_modules/react-server-dom-webpack/cjs');
  const model = fileURLToPath(new URL('../../../../tree/l4/flight-wire/FlightCapturedReuse.tla', import.meta.url));
  const scratch = mkdtempSync(join(tmpdir(), 'flight-captured-reuse-'));

  const conform = ledgerConformance(scratch, model);

  async function replay(writing, timing, demand) {
    const { events, chunks, artifact } = captureServerJSON([
      here, artifacts, 'capture', timing, String(writing),
    ], 5000);
    const byName = name => events.filter(e => e[0] === name).map(e => e.slice(1));
    assert.deepEqual(byName('new'), [[0], [1]]);
    assert.deepEqual(byName('model'), [8, 9].map(id => {
      const row = rows[id];
      return [Number(row[0]), row.slice(2)];
    }));
    assert.deepEqual(byName('error'), []);
    const retry = writing ? [6, 7, 9] : [9];
    const batches = timing === 'early' ? [rootBatch, retry] : [[...rootBatch.slice(0, -1), ...retry.slice(0, -1), 8, 9]];
    const recording = ledgerTrace(rows, writing, chunks, batches, writing ? 103 : 80);
    const { word, trace, log } = recording;
    if (timing === 'early') {
      log('Pipe');
      log('RootBatch', { pending: 2 });
      log('Flush', { wire: rootBatch, firstFlush: 1, pending: 1 });
    } else {
      log('RootBatch', { pending: 2 });
      log('RetryBatch');
      log('Pipe');
      log('Flush', { wire: word, firstFlush: 2, pending: 0 });
    }

    const checkEnd = feedLedgerWord(recording, { createFromNodeStream, manifest, rows,
      demand, timing, writing, text, rootRow: 8, handles: [1, 1, 3] });
    await turn();
    checkEnd();
    const label = [writing ? 'write' : 'empty', timing, demand].join('-');
    conform(label, trace);
    return { artifact, trace };
  }

  try {
    console.log('pin=' + pin + ' client=' + flightFileHash(join(cjs, 'react-server-dom-webpack-client.node.production.js')));
    for (const writing of [false, true]) {
      for (const [timing, demand] of ledgerSchedules) {
        const { artifact, trace } = await replay(writing, timing, demand);
        if (!writing && timing === 'early') console.log('server=' + artifact);
        if (writing && timing === 'early') {
          rejectLedgerEdits(conform, trace, [1, 4, 3], 8);
        }
      }
    }
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}
