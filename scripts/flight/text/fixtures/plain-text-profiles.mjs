import assert from 'node:assert/strict';

const prefix = 'café 𝄞\n"\\, end ';
const inline = prefix + 'x'.repeat(1023 - prefix.length);
const outlined = inline + 'é';
const model = (id, value) => Buffer.from(id + ':' + JSON.stringify(value) + '\n');

export const profiles = [inline, outlined].flatMap((text, size) => {
  assert.equal(text.length, 1023 + size);
  const payload = Buffer.from(text);
  assert(payload.length > 1024); // The branch tests code units, not UTF-8 bytes.
  assert.equal(payload.toString(), text);
  return [false, true].map(promise => {
    const id = Number(promise);
    const definitionId = id + 1;
    const root = promise ? model(0, { result: '$@1' }) : Buffer.alloc(0);
    const definition = size ? Buffer.concat([
      Buffer.from(definitionId + ':T' + payload.length.toString(16) + ','), payload,
    ]) : Buffer.alloc(0);
    const owner = model(id, size ? '$' + definitionId : text);
    const rows = [root, definition, owner];
    assert(rows.reduce((n, row) => n + row.length, 0) < 4096);
    return { name: (size ? 'outlined' : 'inline') + (promise ? '-promise' : '-root'),
      text, promise, root, owner, rows, author: handle => promise ? { result: handle } : text };
  });
});
