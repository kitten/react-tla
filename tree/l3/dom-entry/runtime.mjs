import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {domHostRequires, assertDOMStamps} from '../../../kit/host-replay.mjs';
import {assertPinnedReactHead} from '../../../src/models/replay/check-observations.mjs';

export const [source, mode] = process.argv.slice(2);
assert(['main', 'release'].includes(source));
assert(['development', 'production'].includes(mode));
assert.equal(mode, process.env.NODE_ENV);
export const dev = mode === 'development';
export const {published, require: load} = domHostRequires(source);
export const project = new URL('../../../', import.meta.url);
if (source === 'main') {
  assertPinnedReactHead();
  assertDOMStamps();
} else {
  for (const pkg of ['react', 'react-dom']) assert.equal(load(pkg + '/package.json').version, '19.3.1');
}

export function checkFlight() {
  if (source === 'main') {
    const stamp = file => readFileSync(new URL(file, project), 'utf8').trim();
    for (const part of ['flight', 'fizz']) assert.equal(stamp('.react/' + part + '.sha'), stamp('react.sha'));
  } else assert.equal(load('react-server-dom-webpack/package.json').version, '19.3.1');
}

export function fizz() {
  return source === 'release' ? load('react-dom/server') : load(fileURLToPath(new URL(
    `.react/source/build/node_modules/react-dom/cjs/react-dom-server.node.${mode}.js`, project)));
}
