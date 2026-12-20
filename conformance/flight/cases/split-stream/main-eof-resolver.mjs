// @ref LLP 0122#b6
import assert from 'node:assert/strict';
import { PassThrough, Writable } from 'node:stream';
import { finished } from 'node:stream/promises';
import { setImmediate as turn } from 'node:timers/promises';
import { openPinnedFlightNode } from '../../../../src/flight/shared/node-artifacts.mjs';
const { load } = openPinnedFlightNode('.react');
const React = load('react');
const warnings = [];
console.log = (...args) => warnings.push(args);
const { createFromNodeStream } = load('react-server-dom-webpack/client.node');
const manifest = { moduleMap: {}, serverModuleMap: null, moduleLoading: null };
const options = () => ({ signal: AbortSignal.timeout(5000) });
async function afterMainEOF() {
  const stock = load('react-server-dom-webpack/server.node');
  const main = new PassThrough(),
    debug = new PassThrough();
  const task = Promise.withResolvers(),
    chunks = [],
    outcomes = [],
    events = [];
  let handle;
  warnings.length = 0;
  function Greeting() {
    console.log('signal', task.promise);
    return React.createElement('span', null, 'hello');
  }
  const writer = new Writable({
    write(bytes, enc, callback) {
      chunks.push(Buffer.from(bytes));
      debug.write(bytes);
      callback();
    },
    final(callback) {
      debug.end();
      callback();
    },
  });
  const mainEnd = finished(main, options()),
    debugEnd = finished(debug, options()),
    writerEnd = finished(writer, options());
  const root = createFromNodeStream(main, manifest, { debugChannel: debug, replayConsoleLogs: true });
  const read = () =>
    handle.then(
      (v) => outcomes.push(v),
      (e) => outcomes.push(e.message)
    );
  main.on('end', () => {
    events.push('main');
    // The producer logs the native Promise. Only the replayed call carries
    // the Flight handle whose eventual status we are checking.
    assert.equal(warnings.length, 2);
    assert.equal(warnings[0].at(-1), task.promise);
    assert(warnings[1][0].endsWith('signal'));
    handle = warnings[1].at(-1);
    assert.notEqual(handle, task.promise);
    events.push(handle.status);
    read();
    task.resolve('answer');
    events.push('resolve');
  });
  debug.on('end', () => events.push('debug'));
  stock
    .renderToPipeableStream(
      React.createElement(Greeting),
      {},
      { debugChannel: writer, filterStackFrame: () => false, onError: (e) => main.destroy(e) }
    )
    .pipe(main);
  await Promise.all([mainEnd, debugEnd, writerEnd]);
  assert.equal(await task.promise, 'answer');
  read();
  await turn();
  const value = await root;
  let host;
  React.Children.forEach(value, (e) => (host = e));
  assert.equal(host.type, 'span');
  assert.equal(host.props.children, 'hello');
  assert.deepEqual(events, ['main', 'pending', 'resolve', 'debug']);
  assert(Buffer.concat(chunks).toString().endsWith('3:\n'));
  assert.equal(handle.status, 'halted');
  assert.deepEqual(outcomes, []);
}
await afterMainEOF();
