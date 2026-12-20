import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {compileFunction} from 'node:vm';
import {classHost} from '../../../harness/adapter/class-host.mjs';
import {assertPinnedReactHead} from '../../../src/models/replay/check-observations.mjs';
const [source, mode] = process.argv.slice(2);
assert(['main','release'].includes(source));
assert.equal(mode, process.env.NODE_ENV);
assertPinnedReactHead();
const read = path => readFileSync(new URL('../../../' + path, import.meta.url), 'utf8');
assert.equal(read('.react/compiler.sha').trim(), read('react.sha').trim());
export const tools = createRequire(new URL('../../../.react/source/compiler/package.json', import.meta.url));
export const load = createRequire(new URL(source === 'main' ? '../../../.react/source/build/node_modules/react/package.json'
  : '../../../harness/package.json', import.meta.url));
export const R = load('react');
export function compatibility(react = R) {
  const module = {exports: {}};
  const code = read('.react/source/compiler/packages/react-compiler-runtime/dist/index.js');
  compileFunction(code, ['module','exports','require'])(module, module.exports, name => {
    assert.equal(name, 'react');
    return react;
  });
  return module.exports;
}

export function session() {
  const {react, sync, flush, reconciler, root, host} =
    classHost({source, mode, hostMode: 'mutation', instrumentMain: false});
  assert.equal(react, R);
  return element => {
    sync(() => reconciler.updateContainer(element, root, null, null));
    flush();
    return host.container.children[0]?.props;
  };
}
