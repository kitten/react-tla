import assert from 'node:assert/strict';

// Only these fixtures' server rows are admitted. The optional time origin
// belongs to the development sideband and does not occupy a FIFO position.
function payload(bytes, mode) {
  const text = new TextDecoder('utf-8', {fatal: true, ignoreBOM: true}).decode(bytes);
  return mode === 'development' ? text.replace(/^:N\d+(?:\.\d+)?\n/, '') : text;
}

export function dateMarker(bytes, place, mode) {
  const row = /^0:([^\n]+)\n$/.exec(payload(bytes, mode));
  assert(row, 'expected exactly one Date model row at ID 0');
  const root = JSON.parse(row[1]);
  assert.equal(row[1], JSON.stringify(root), 'expected a single canonical Date slot');
  const token = place === 'bare' ? root : place === 'record' ? root.d : root[0];
  if (place === 'record') assert.deepEqual(root, {d: token});
  if (place === 'array') assert.deepEqual(root, [token]);
  if (token === null) return 'null';
  if (token === '$Dnull') return 'Dnull';
  assert.equal(token, '$D1970-01-01T00:00:00.000Z');
  return 'Depoch';
}

export function transportReceipt(bytes, mode) {
  const text = payload(bytes, mode);
  const header = /^([1-9a-f][0-9a-f]*):R\n0:([^\n]+)\n/.exec(text);
  assert(header, 'missing stream start or ordinary root');
  const [, id, model] = header;
  assert.equal(model, JSON.stringify({ordinary: 'ok', stream: '$' + id}));

  // T frames have no trailing newline. These two ASCII units are each
  // exactly two bytes, even when a single write carries multiple frames.
  let rest = text.slice(header[0].length);
  const units = [];
  while (rest.startsWith(id + ':T')) {
    const frame = /^([0-9a-f]+):T2,(u[12])/.exec(rest);
    assert(frame, 'malformed stream unit');
    units.push(frame[2]);
    rest = rest.slice(frame[0].length);
  }
  assert.deepEqual(units, ['u1', 'u2']);
  const receipt = 1 + units.length;
  if (!rest) return {receipt, transport: 'interrupted', effect: 'interruption'};
  const end = /^([0-9a-f]+):([CE])([^\n]*)\n$/.exec(rest);
  assert(end, 'expected one complete terminal row');
  assert.equal(end[1], id);
  if (end[2] === 'C') assert.equal(end[3], '');
  else assert.equal(JSON.parse(end[3]).digest, 'stream-failed');
  return {receipt: receipt + 1, transport: 'complete', effect: end[2] === 'C' ? 'done' : 'producer error'};
}
