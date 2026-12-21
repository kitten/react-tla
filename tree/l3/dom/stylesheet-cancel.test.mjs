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

// Exhaust the scheduler slice after getResource inserts the preload and
// let the fixture poll before React can stage the sheet on its next turn.
const pauseAfterPreload = `const post = globalThis.setImmediate;
const now = performance.now.bind(performance);
let yielded = false;
performance.now = () => {
  if (!yielded && globalThis.document?.querySelector('link[rel=preload][href="/wait.css"]')) {
    yielded = true;
  }
  return now() + (yielded ? 40 : 0);
};
let held = false;
globalThis.setImmediate = (cb, ...args) => {
  if (yielded && !held) {
    held = true;
    console.error('holding preload turn');
    return setTimeout(() => post(cb, ...args), 35);
  }
  return post(cb, ...args);
};`;

test.each(['development', 'production'])('cancel waits for staging after a preload yield in %s', mode => {
  const {status, stdout, stderr} = spawnSync(process.execPath, [
    '--import', 'data:text/javascript,' + encodeURIComponent(pauseAfterPreload),
    observer, 'main', mode, 'stylesheet-cancel',
  ], {env: {...process.env, NODE_ENV: mode}, encoding: 'utf8'});
  expect(status, stderr).toBe(0);
  expect(stderr).toContain('holding preload turn');
  const {steps, snapshots} = JSON.parse(stdout);
  expect(steps.map(({call}) => call.op)).toEqual([
    'prepare', 'reset', 'settle', 'lookup', 'beginWait', 'stage', 'endWait',
    'prepare', 'reset', 'settle', 'beginWait', 'endWait',
  ]);
  expect(snapshots.at(-1).body).toBe('replacement');
});

// The serialized head is identical after replacing the installed sheet.
// A release observer cannot use private ownership probes to tell them apart.
const swapSheet = `
Object.defineProperty(globalThis, 'window', {
  configurable: true,
  set(window) {
    Object.defineProperty(globalThis, 'window', {value:window, writable:true, configurable:true});
    const proto = window.HTMLLinkElement.prototype;
    const dispatch = proto.dispatchEvent;
    proto.dispatchEvent = function(event) {
      const result = dispatch.call(this,event);
      if (event.type === 'load' && this.rel === 'stylesheet') this.replaceWith(this.cloneNode(true));
      return result;
    };
  },
});`;

test.each(['development', 'production'])('release keeps the sheet that received load in %s', mode => {
  const {status, stderr} = spawnSync(process.execPath, [
    '--import', 'data:text/javascript,' + encodeURIComponent(swapSheet),
    observer, 'release', mode, 'stylesheet-wait',
  ], {env: {...process.env, NODE_ENV: mode}, encoding: 'utf8'});
  expect(status).toBe(1);
  expect(stderr).toContain('The installed stylesheet was replaced during commit');
});
