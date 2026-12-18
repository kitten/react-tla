import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {expect, test} from 'vitest';

// Delay the scheduled turn after the replacement, without changing the
// stylesheet callbacks, host probes or the observer's polling interval.
const delay = `
const post = globalThis.setImmediate;
globalThis.setImmediate = (cb, ...args) => {
  if (globalThis.document?.getElementById('root')?.textContent === 'replacement') {
    console.error('holding the replacement turn');
    return setTimeout(() => post(cb, ...args), 35);
  }
  return post(cb, ...args);
};`;
const observer = fileURLToPath(new URL('./observe-resources.mjs', import.meta.url));

test.each(['development', 'production'])('cancel includes the delayed host turn in %s', mode => {
  const {status, stdout, stderr} = spawnSync(process.execPath, [
    '--import', 'data:text/javascript,' + encodeURIComponent(delay),
    observer, 'main', mode, 'stylesheet-cancel',
  ], {env: {...process.env, NODE_ENV: mode}, encoding: 'utf8'});
  expect(status, stderr).toBe(0);
  expect(stderr).toContain('holding the replacement turn');
  const {steps, snapshots} = JSON.parse(stdout);
  expect(steps.slice(-3).map(({call}) => call.op)).toEqual(['settle', 'beginWait', 'endWait']);
  expect(snapshots.at(-1).body).toBe('replacement');
});
