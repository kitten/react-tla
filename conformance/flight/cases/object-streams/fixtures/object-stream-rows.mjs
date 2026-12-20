import assert from 'node:assert/strict';
import { Writable } from 'node:stream';
import { setImmediate } from 'node:timers/promises';

// Only the admitted row alphabet. An incomplete final row is not emitted.
export function scan(wire, dev) {
  const rows = [];
  let offset = 0;
  while (offset < wire.length) {
    const colon = wire.indexOf(58, offset);
    if (colon === -1 || colon+1 === wire.length) break;
    const hex = wire.toString('ascii', offset, colon);
    assert.match(hex, /^[0-9a-f]*$/);
    if (!hex) assert(dev && wire[colon+1] === 78, 'development time origin');
    const tag = String.fromCharCode(wire[colon+1]);
    let end;
    let payload;
    if (tag === 'T' || tag === 'o') {
      const comma = wire.indexOf(44, colon+2);
      if (comma < 0) break;
      const length = wire.toString('ascii', colon+2, comma);
      assert.match(length, /^[0-9a-f]+$/);
      end = comma+1+parseInt(length, 16);
      if (end > wire.length) break;
      payload = wire.subarray(comma+1, end);
    } else {
      const newline = wire.indexOf(10, colon+1);
      if (newline < 0) break;
      end = newline+1;
      payload = wire.toString('utf8', colon+1, newline);
    }
    rows.push({ id: hex, tag, payload, bytes: wire.subarray(offset, end) });
    offset = end;
  }
  return { rows, offset };
}

export function pressureSink(chunks, highWaterMark, onDrain) {
  let pressure = false;
  const sink = new Writable({
    highWaterMark,
    write(chunk, encoding, callback) {
      chunks.push(Buffer.from(chunk));
      pressure ||= sink.writableNeedDrain;
      setImmediate().then(() => callback());
    },
  });
  sink.on('drain', onDrain);
  return { sink, pressure: () => pressure };
}
