import assert from 'node:assert/strict';
import { once } from 'node:events';
import { PassThrough, Writable } from 'node:stream';
import { finished } from 'node:stream/promises';
import { setImmediate } from 'node:timers/promises';

export async function checkOrderedObjectStream({ renderToPipeableStream, createFromNodeStream, manifest }) {
  const target = { detail: { label: '$🍐' } };
  // Wait for the producer to register the Promise's settled model, so the
  // first item can reference that existing model's nested object.
  let controller;
  const items = new ReadableStream({ start(c) { controller = c; } });
  const rows = [];
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let pending = '';
  const errors = [];
  const sink = new Writable({
    write(bytes, _, done) {
      pending += decoder.decode(bytes, { stream: true });
      for (let end; (end = pending.indexOf('\n')) !== -1;) {
        const line = pending.slice(0, end + 1);
        pending = pending.slice(end + 1);
        rows.push(line);
        if (/^[a-f0-9]+:\{"detail":/.test(line)) {
          controller.enqueue(target.detail);
          controller.enqueue(['plum', undefined]);
          controller.close();
        }
      }
      done();
    },
  });
  const produced = finished(sink);
  renderToPipeableStream({ target: Promise.resolve(target), items }, {},
    { onError: error => errors.push(error) }).pipe(sink);
  await produced;
  assert.deepEqual(errors, []);
  assert.equal(pending + decoder.decode(), '');

  const root = JSON.parse(rows.find(row => row.startsWith('0:{')).slice(2));
  const [, targetID] = /^\$@([a-f0-9]+)$/.exec(root.target);
  const [, streamID] = /^\$([a-f0-9]+)$/.exec(root.items);
  const targetRows = rows.filter(row => row.startsWith(targetID + ':'));
  const streamRows = rows.filter(row => row.startsWith(streamID + ':'));
  assert.deepEqual(streamRows, [
    streamID + ':R\n',
    streamID + ':"$' + targetID + ':detail"\n',
    streamID + ':["plum","$undefined"]\n',
    streamID + ':C\n',
  ]);
  const prelude = rows.filter(row => !targetRows.includes(row) && !streamRows.includes(row));
  assert(prelude.every(row => /^(?:0:|:N)/.test(row)), prelude.join(''));
  assert(targetRows.length > 0);
  const schedules = [];
  for (const blocked of [false, true]) for (const split of [false, true]) {
    const input = new PassThrough();
    const decoded = Promise.resolve(createFromNodeStream(input, manifest));
    const sent = [];
    const feed = async (...lines) => {
      sent.push(...lines);
      const bytes = Buffer.from(lines.join(''));
      if (split) {
        for (const byte of bytes) {
          input.write(Buffer.of(byte));
          await setImmediate();
        }
      } else input.write(bytes);
    };
    await feed(...prelude, streamRows[0]);
    const value = await decoded;
    const reader = value.items.getReader();
    const reads = [];
    // Demand all three observations before any item row. Checking the
    // pending prefix guards against both item overtaking and premature EOF.
    const results = Array.from({ length: 3 }, (_, i) => reader.read().then(result => {
      reads.push(i);
      return result;
    }));
    if (!blocked) await feed(...targetRows);
    await feed(...streamRows.slice(1));
    await setImmediate();
    const beforeTarget = [...reads];
    assert.deepEqual(beforeTarget, blocked ? [] : [0, 1, 2]);
    if (blocked) await feed(...targetRows);
    const observation = await Promise.all(results);
    assert.deepEqual(observation, [
      { value: { label: '$🍐' }, done: false },
      { value: ['plum', undefined], done: false },
      { value: undefined, done: true },
    ]);
    assert(Object.hasOwn(observation[1].value, 1));
    const alias = observation[0].value === (await value.target).detail;
    assert(alias);
    // Object-stream EOF has already been observed while the transport is open.
    const end = once(input, 'end');
    input.end();
    await end;
    assert.deepEqual(sent.toSorted(), rows.toSorted());
    schedules.push({ blocked, split, sent, beforeTarget, reads,
      observations: observation.map(({ value, done }) => ({
        done, value, ...(Array.isArray(value) ? { ownUndefinedPosition: Object.hasOwn(value, 1) && value[1] === undefined } : {}),
      })),
      alias, doneBeforeTransportEnd: true });
  }
  return { rows, schedules };
}
