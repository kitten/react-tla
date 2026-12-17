import assert from 'node:assert/strict';
import {load, pin, target} from './packages.mjs';

const React = load('react');
const touchA = target === 'a';
const trace = [{state: {pin, touchA, step: 0}}];
if (!pin) {
  assert.throws(() => load('react-cache'), {name: 'TypeError', message: /ReactCurrentOwner/});
  trace.push({state: {step: 1, reads: ['incompatible'], fetches: []}});
} else {
  const {renderToString} = load('react-dom/server.node');
  const {unstable_createResource: resource, unstable_setGlobalCacheLimit: limit} = load('react-cache');
  const scheduler = load('scheduler');
  const a = Promise.withResolvers(), b = Promise.withResolvers();
  const failure = new Error('bad'), fetches = [];
  const create = (id, gate) => resource(input => {
    assert.equal(input.key, 1);
    fetches.push(id);
    return gate.promise;
  }, input => input.key);
  const A = create('a', a), B = create('b', b);
  function read(entry, method = 'read') {
    try {
      const result = entry[method]({key: 1});
      return result === undefined ? 'void' : result;
    } catch (e) {
      if (e === failure) return 'bad';
      if (e === a.promise) return 'wait-a';
      if (e === b.promise) return 'wait-b';
      assert.match(e.message, /read and preload may only be called/);
      return 'outside';
    }
  }
  function sample(...reads) {
    trace.push({state: {step: trace.length, reads, fetches: [...fetches]}});
  }
  function render(fn) {
    function Page() { sample(...fn()); return 'ok'; }
    assert.equal(renderToString(React.createElement(Page)), 'ok');
  }
  sample(read(A), read(A, 'preload'));
  render(() => [read(A, 'preload'), read(A), read(B), read(B, 'preload')]);
  a.resolve('value');
  b.reject(failure);
  await Promise.allSettled([a.promise, b.promise]);
  render(() => [read(A), read(B)]);
  limit(1);
  render(() => [read(touchA ? A : B)]);
  await new Promise(resolve => scheduler.unstable_scheduleCallback(scheduler.unstable_IdlePriority, () => resolve()));
  render(() => [read(A), read(B)]);
}
process.stdout.write(JSON.stringify({ResourceLRU: [trace]}));
