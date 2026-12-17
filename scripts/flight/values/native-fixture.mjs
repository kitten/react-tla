import assert from 'node:assert/strict';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
export { author, capture, observe };
function author(profile) {
  const blobs = Array.from(
    { length: 2 },
    () => new Blob([Buffer.from([1, 58]), Buffer.from([2, 44])], { type: 'application/octet-stream' })
  );
  const form = new FormData();
  const changed = profile === 'metadata';
  form.append('dup', 'α');
  form.append('other', '');
  form.append(
    'dup',
    new File([Buffer.from([4, 10]), Buffer.from([5])], changed ? 'other.txt' : 'authored.txt', {
      type: 'text/plain',
      lastModified: changed ? 456 : 123,
    })
  );
  form.append('dup', 'ω');
  return profile === 'shared' ? [blobs[0], blobs[0], blobs[1], form, form] : [...blobs, form];
}

async function capture(render, input) {
  const output = new PassThrough();
  const closed = finished(output, { signal: AbortSignal.timeout(3000) });
  const chunks = [];
  output.on('data', (chunk) => chunks.push(chunk));
  render(
    input,
    {},
    {
      onError(error) {
        output.destroy(error);
      },
    }
  ).pipe(output);
  await closed;
  return Buffer.concat(chunks);
}

async function observe(result) {
  assert(Array.isArray(result));
  // Keep the complete alias partition and the value at every slot.
  return {
    identities: result.map((value) => (value === null ? null : result.indexOf(value))),
    slots: await Promise.all(
      result.map(async (value) => {
        if (value === null) return null;
        if (Object.getPrototypeOf(value) === Blob.prototype) return blob(value);
        assert.equal(Object.getPrototypeOf(value), FormData.prototype);
        const entries = await Promise.all(
          [...value.entries()].map(async ([key, entry]) => {
            if (typeof entry === 'string') return [key, entry];
            assert.equal(Object.getPrototypeOf(entry), File.prototype);
            return [
              key,
              { ...(await blob(entry)), kind: 'File', name: entry.name, lastModified: entry.lastModified },
            ];
          })
        );
        return { kind: 'FormData', entries };
      })
    ),
  };
}

async function blob(value) {
  return {
    kind: 'Blob',
    type: value.type,
    size: value.size,
    bytes: [...new Uint8Array(await value.arrayBuffer())],
  };
}
