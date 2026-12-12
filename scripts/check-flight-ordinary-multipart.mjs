// @ref LLP 0296#b1
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';

const checkout = realpathSync(resolve(process.argv[2] ?? '.'));
assert.equal(process.env.NODE_ENV, 'production');
assert(process.execArgv.includes('--conditions=react-server'));
const lockfile = readFileSync(new URL('../pnpm-lock.yaml', import.meta.url));
assert.deepEqual(readFileSync(join(checkout, 'pnpm-lock.yaml')), lockfile);
const load = createRequire(join(checkout, 'harness/package.json'));
const name = 'react-server-dom-webpack';
const manifest = load.resolve(name + '/package.json');
assert(manifest.startsWith(join(checkout, 'node_modules/.pnpm') + '/'));
assert.equal(load(manifest).version, '19.3.1');
const artifact = createRequire(manifest);
const hashes = {
  'client.node.js': '704a07592993924515710e08c9365e8d6b49d96df54166b869f0210d004b8685',
  'server.node.js': '218c48074fc0737329d0db31603fa0194d659f980b12c1920c88aa644e07d906',
  'cjs/react-server-dom-webpack-client.node.production.js':
    '72747b5877956983d587effd3502cd357d4b8a9bf6409380e4eefcb1c562a9a4',
  'cjs/react-server-dom-webpack-server.node.production.js':
    '5ccf49ef1504f7e6819b55122363f1dd3ae107dcf3ac7ba0ea7d86534ca211d0',
};
for (const [file, hash] of Object.entries(hashes)) {
  const path = artifact.resolve('./' + file);
  assert.equal(createHash('sha256').update(readFileSync(path)).digest('hex'), hash, file);
}
assert.equal(load.resolve(name + '/client.node'), artifact.resolve('./client.node.js'));
assert.equal(load.resolve(name + '/server.node'), artifact.resolve('./server.node.js'));
const { encodeReply } = load(name + '/client.node');
const { decodeReply } = load(name + '/server.node');

const bytes = Uint8Array.of(104, 101, 108, 108, 111);
const data = new Blob([bytes], { type: 'text/plain' });
const body = await encodeReply({ label: 'sample', data });
assert(body instanceof FormData);
const parts = [...body.values()];
assert.equal(parts.length, 2);
assert.equal(parts.filter(part => typeof part === 'string').length, 1);
assert.equal(parts.filter(part => part instanceof Blob && part.size === bytes.length).length, 1);

const result = await decodeReply(body, {});
assert.deepEqual(Object.keys(result).sort(), ['data', 'label']);
assert.equal(result.label, 'sample');
assert(result.data instanceof Blob);
assert.equal(result.data.type, data.type);
assert.equal(result.data.size, bytes.length);
assert.deepEqual(new Uint8Array(await result.data.arrayBuffer()), bytes);
console.log('Ordinary multipart reply completed with its label, media type and five bytes');
