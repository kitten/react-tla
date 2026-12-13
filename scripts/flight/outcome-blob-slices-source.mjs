import { requireFlightRunner } from './worker.mjs';
// LLP 0158 B36. Replay positive landmarks through the public production client.
import assert from 'node:assert/strict';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { loadProductionFlight } from '../flight-production-replay.mjs';
import { orders, owners, produceOutcomeBlobs } from '../flight-outcome-blob-fixture.mjs';

requireFlightRunner(import.meta.url);

const [artifacts] = process.argv.slice(2);
assert(artifacts, 'usage: pnpm flight outcome-blob-slices-source -- <local .react dir>');
const flight = loadProductionFlight(artifacts);
const { createFromNodeStream, manifest } = flight;

function layout(windows, order) {
  const result = [];
  const line = (role, id, tag, body) => result.push({
    role, id, tag: tag ? tag.charCodeAt(0) : 0, header: id.toString(16) + ':' + tag,
    body: Buffer.from(body), tail: '\n',
  });
  const def = (id, body) => result.push({
    role: 'def', id, tag: 111, header: id.toString(16) + ':o' + body.length.toString(16) + ',',
    body: Buffer.from(body), tail: '',
  });
  line('start', 1, 'x', '');
  line('root', 0, '', '{"sequence":"$1"}');
  let cursor = 2;
  const ids = {};
  for (const step of order) {
    if (step === 'Yield') {
      ids.Y = cursor++;
      line('Yield', 1, '', '"$B2"');
    } else if (step === 'Return') {
      const writer = cursor++;
      ids.U = cursor++;
      line('Return', writer, '', JSON.stringify('$B' + ids.U.toString(16)));
      line('C', 1, 'C', JSON.stringify('$' + writer.toString(16)));
    } else {
      const bytes = [58, 10, 0, step === 'Y' ? 250 : 251];
      const parts = windows === 1 ? [bytes] : [bytes.slice(0, 2), bytes.slice(2)];
      const refs = parts.map(body => {
        const id = cursor++;
        def(id, body);
        return '$' + id.toString(16);
      });
      line(step, ids[step], '', JSON.stringify(['text/x-' + step.toLowerCase(), ...refs]));
    }
  }
  return result;
}

for (const windows of [1, 2]) for (const order of orders) {
  const { emitted, blobs, labels } = await produceOutcomeBlobs(flight.renderToPipeableStream, windows, order);
  const frames = layout(windows, order);
  assert.deepEqual(labels, frames.map(row => row.role));
  const bytes = Buffer.concat(emitted.map(row => row.bytes));
  const cuts = [0];
  let end = 0;
  for (const [i, row] of frames.entries()) {
    const exact = Buffer.concat([Buffer.from(row.header), row.body, Buffer.from(row.tail)]);
    assert.deepEqual(emitted[i].bytes, exact, order.join('/') + ' ' + row.role);
    for (let j = 0; j < row.header.length; j++) cuts.push(++end);
    if (row.tag === 111) {
      for (let j = 0; j < row.body.length; j++) cuts.push(++end);
    } else if (row.body.length) {
      cuts.push(end + 1, end += row.body.length);
    }
    if (row.tail) cuts.push(++end);
    row.end = end;
  }
  assert.equal(end, bytes.length);
  assert.equal(new Set(cuts).size, cuts.length);
  const wanted = await Promise.all(owners.map(async b => ({
    type: blobs[b].type, bytes: Buffer.from(await blobs[b].arrayBuffer()),
  })));

  async function replay(offsets) {
    const input = new PassThrough();
    const lines = [];
    const values = [];
    const errors = [];
    let iterator, closes = 0, from = 0;
    globalThis.__rtlaFlightClient = (event, ...args) => {
      if (event === 'row') lines.push(args);
      if (event === 'close') closes++;
    };
    try {
      createFromNodeStream(input, manifest).then(root => { iterator = root.sequence; }, e => errors.push(e));
      for (const to of offsets) {
        // No shared backing store between captures, replays or input slices.
        const inputBytes = Buffer.allocUnsafeSlow(to - from);
        bytes.copy(inputBytes, 0, from, to);
        input.write(inputBytes);
        assert.deepEqual(lines.splice(0), frames.filter(r => r.tag !== 111 && r.end > from && r.end <= to)
          .map(r => [r.id, r.tag, r.body.toString()]), 'lines at ' + from + '..' + to);
        assert.equal(closes, 0);
        const passed = role => frames.find(row => row.role === role).end <= to;
        assert.equal(Boolean(iterator), passed('root'));
        if (iterator && from < frames[1].end) {
          assert.equal(iterator[Symbol.asyncIterator](), iterator);
          for (let i = 0; i < 2; i++) iterator.next().then(v => { values[i] = v; }, e => errors.push(e));
        }
        assert.deepEqual(errors, []);
        assert.equal(Boolean(values[0]), passed('Y'));
        assert.equal(Boolean(values[1]), passed('C') && passed('U'));
        from = to;
      }
      assert.equal(from, end);
      const drained = finished(input, { signal: AbortSignal.timeout(3000) });
      input.end();
      await drained;
      assert.equal(closes, 1);
      assert.deepEqual(lines, []);
      assert.deepEqual(errors, []);
      assert.notEqual(values[0].value, values[1].value);
      for (const [i, { value, done }] of values.entries()) {
        assert.equal(done, i === 1);
        assert(value instanceof Blob);
        assert.notEqual(value, blobs[owners[i]]);
        assert.deepEqual({ type: value.type, bytes: Buffer.from(await value.arrayBuffer()) }, wanted[i]);
      }
    } finally {
      delete globalThis.__rtlaFlightClient;
      input.destroy();
    }
  }

  let edges = 0;
  for (const [i, from] of cuts.entries()) for (const to of cuts.slice(i + 1)) {
    await replay([from, to, end].filter((p, index, list) => p && p !== list[index - 1]));
    edges++;
  }
  await replay(cuts.slice(1));
  console.log(windows + ' ' + order.join('/') + ': ' + end + ' bytes, ' + cuts.length +
    ' landmarks, ' + edges + ' edges and all-cuts path');
}
