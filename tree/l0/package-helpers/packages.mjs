import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';

export const [source, mode, target] = process.argv.slice(2);
assert(['main', 'release'].includes(source));
assert(['production', 'development'].includes(mode));
assert.equal(process.env.NODE_ENV, mode);
export const pin = source === 'main', dev = mode === 'development';
const root = new URL('../../../', import.meta.url);
export const src = new URL('.react/source/', root);
export const fromSource = createRequire(new URL('package.json', src));
export const harness = createRequire(new URL('harness/package.json', root));
export const load = pin ? createRequire(new URL('build/node_modules/react/package.json', src)) : harness;
if (pin) {
  const sha = path => readFileSync(new URL(path, root), 'utf8').trim();
  const expected = sha('react.sha');
  for (const name of ['built', 'helpers', 'fizz-platforms']) assert.equal(sha('.react/' + name + '.sha'), expected);
  assert.equal(execFileSync('git', ['rev-parse', 'HEAD'], {cwd: src, encoding: 'utf8'}).trim(), expected);
} else {
  for (const [pkg, version] of Object.entries({
    react: '19.3.1', 'react-dom': '19.3.1', 'react-is': '19.3.1', scheduler: '0.28.0',
    'react-cache': '2.0.0-alpha.1', 'react-refresh': '0.19.0', 'use-subscription': '1.13.0',
    'use-sync-external-store': '1.7.0',
  })) assert.equal(load(pkg + '/package.json').version, version);
}
export function documentHost() {
  const {JSDOM} = harness('jsdom');
  const {window} = new JSDOM('<div id="app"></div>');
  globalThis.window = window;
  globalThis.document = window.document;
  return window.document.getElementById('app');
}
