import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

export const [source, mode, target] = process.argv.slice(2);
assert(['main', 'release'].includes(source));
assert(['production', 'development'].includes(mode));
assert.equal(process.env.NODE_ENV, mode);
export const pin = source === 'main', dev = mode === 'development';
const root = new URL('../../../', import.meta.url);
export const build = new URL('.react/source/build/', root);
export const load = createRequire(pin
  ? new URL('node_modules/react/package.json', build)
  : new URL('harness/package.json', root));
if (pin) {
  const sha = path => readFileSync(new URL(path, root), 'utf8').trim();
  const expected = sha('react.sha');
  for (const name of ['built', 'fizz', 'fizz-platforms']) assert.equal(sha('.react/' + name + '.sha'), expected);
  if (target === 'flight') assert.equal(sha('.react/flight.sha'), expected);
  const cwd = fileURLToPath(new URL('.react/source/', root));
  assert.equal(execFileSync('git', ['rev-parse', 'HEAD'], {cwd, encoding: 'utf8'}).trim(), expected);
} else {
  for (const pkg of ['react', 'react-dom', 'react-server-dom-webpack']) assert.equal(load(pkg + '/package.json').version, '19.3.1');
}
export const React = load('react'), h = React.createElement;
