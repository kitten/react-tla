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

const [artifactArg, capture, mode, bit] = process.argv.slice(2);
assert(artifactArg, 'usage: pnpm flight capture-before-discovery-source --mode production -- <pinned .react dir>');
assert.equal(process.env.NODE_ENV, 'production');
const here = fileURLToPath(import.meta.url);
const artifacts = resolve(artifactArg);
const source = join(artifacts, 'source');
const { pin, load } = openPinnedFlightNode(artifacts, { source });
const rows = ['', '1:K0', '2:Y1', '0:Q[null,[]]', '0:F["4"]', '3:"$@4"',
  '3:Q["0",["2"]]', '4:Q["3",[]]', '4:Z["1",1]', '0:["$3","$@4","$y2"]', '4:"$$🍐"'];
const rootBatch = [1, 2, 3, 4, 5, 9];
const text = '$🍐';
const turn = () => new Promise(resolve => setImmediate(resolve));

if (capture === 'capture') {
  const writing = bit === 'true';
  const { chunks, events, request, stream, end, settle, writes } =
    startLedgerCapture(load, writing, mode, text, (d, p, t) => [d, p, t]);
  if (mode === 'early') {
    request.pipe(stream);
    for (let i = 0; i < 20 && !chunks.length; i++) await turn();
    assert.equal(chunks.length, 1, 'root flushed before settlement');
    settle();
  } else {
    if (mode !== 'settled') settle();
    for (let i = 0; i < 20 && !events.some(e => e[0] === 'model' && e[1] === 4); i++) await turn();
    assert(events.some(e => e[0] === 'model' && e[1] === 4), 'retry published before pipe');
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
  const model = fileURLToPath(new URL('../../../../tree/l4/flight-wire/FlightCaptureBeforeDiscovery.tla', import.meta.url));
  const scratch = mkdtempSync(join(tmpdir(), 'flight-capture-before-discovery-'));

  const conform = ledgerConformance(scratch, model);

  async function replay(writing, timing, demand) {
    const { events, chunks, artifact } = captureServerJSON([
      here, artifacts, 'capture', timing, String(writing),
    ], 5000);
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
    const recording = ledgerTrace(rows, writing, chunks, batches, writing ? 110 : 72);
    const { word, trace, log } = recording;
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

    const checkEnd = feedLedgerWord(recording, { createFromNodeStream, manifest, rows,
      demand, timing, writing, text, rootRow: 9, handles: [4, 4, 2] });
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
          rejectLedgerEdits(conform, trace, [3, 4, 2], 9);
        }
      }
    }
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}
