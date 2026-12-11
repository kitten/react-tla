import assert from 'node:assert/strict';

// Exact row roles, independent of the fixture's byte construction.
const layouts = {
  'x-alt': [
    [1, 'x', 'start'], [2, 'x', 'start'], [3, 'x', 'start'], [0, '', 'root'],
    [4, 'T', 'item-text-definition'], [1, '', 'item'], [1, 'C', 'close'],
    [6, 'T', 'return-text-definition'], [5, '', 'return-writer'], [2, 'C', 'close'],
    [3, 'T', 'item'], [3, 'C', 'close'],
  ],
  'X-alt': [
    [1, 'X', 'start'], [2, 'x', 'start'], [0, '', 'root'],
    [1, '', 'item'], [1, '', 'item'], [3, '', 'return-writer'], [1, 'C', 'close'],
    [2, 'C', 'close'],
  ],
};

export function alternateFraming(name, bytes, prefix, rootLength) {
  let offset = 0;
  const rows = layouts[name].map(([id, tag, role], i) => {
    const start = offset;
    const header = Buffer.from(id.toString(16) + ':' + tag);
    assert.deepEqual(bytes.subarray(start, start + header.length), header);
    const bodyStart = start + header.length;
    const lengthFramed = tag === 'T';
    const delimiter = bytes.indexOf(lengthFramed ? 44 : 10, bodyStart);
    assert(delimiter >= bodyStart);
    const lengthHex = bytes.toString('ascii', bodyStart, delimiter);
    if (lengthFramed) assert.match(lengthHex, /^(0|[1-9a-f][0-9a-f]*)$/);
    const payloadStart = lengthFramed ? delimiter + 1 : bodyStart;
    offset = lengthFramed ? payloadStart + Number.parseInt(lengthHex, 16) : delimiter + 1;
    assert(offset <= bytes.length);
    const emptyText = lengthFramed && offset === payloadStart;
    const dispatchAt = offset + Number(emptyText);
    if (emptyText) {
      assert.equal(name, 'x-alt');
      assert.equal(role, 'item');
      assert.equal(id, 3);
      assert.equal(i, layouts[name].length - 2);
      assert(start >= prefix);
      assert.deepEqual(bytes.subarray(offset), Buffer.from('3:C\n'));
    }
    assert.equal(dispatchAt <= prefix, i < rootLength);
    if (role === 'root') assert.equal(offset, prefix);
    const body = bytes.toString('utf8', payloadStart, lengthFramed ? offset : delimiter);
    return { id, tag: tag ? tag.charCodeAt(0) : 0, role, start, end: offset, dispatchAt, body };
  });
  assert.equal(offset, bytes.length);
  return rows;
}
