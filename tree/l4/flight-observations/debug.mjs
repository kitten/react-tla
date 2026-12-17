import assert from 'node:assert/strict';
import {PassThrough, Writable} from 'node:stream';
import {finished} from 'node:stream/promises';
import {setImmediate as turn} from 'node:timers/promises';
import {checkObservations} from '../../../scripts/model/check-observations.mjs';
import {assertFlightStamps, readFlightPin} from '../../../scripts/flight/shared/node-artifacts.mjs';
import {openFlight, pin, dev} from './node.mjs';

// Install the host console before React captures the server methods.
const calls = [];
for (const method of ['log', 'info', 'assert', 'dir', 'error']) {
  console[method] = function (...args) {
    assert.equal(this, console);
    calls.push([method, ...args]);
  };
}
const {React, renderToPipeableStream, createFromNodeStream, manifest, load} = openFlight();
const browser = process.argv[4] === 'browser';
let createFromReadableStream;
if (browser) {
  if (pin) assertFlightStamps(readFlightPin(), [new URL('../../../.react/devtools.sha', import.meta.url)]);
  globalThis.__webpack_require__ = {u() { assert.fail('unexpected chunk lookup'); }};
  ({createFromReadableStream} = load('react-server-dom-webpack/client.browser'));
}
const restricted = process.execArgv.includes('--disallow-code-generation-from-strings');
function Greeting() {
  console.log('read %s', 'one');
  console.info(23);
  console.assert(false, 'stop');
  console.dir('plain');
  return 'ready';
}
const main = new PassThrough(), body = [], debug = [];
main.on('data', chunk => body.push(Buffer.from(chunk)));
const side = new Writable({
  write(chunk, encoding, done) { debug.push(Buffer.from(chunk)); done(); },
});
const complete = finished(main);
renderToPipeableStream(React.createElement(Greeting), {}, {
  environmentName: 'Unit', debugChannel: side,
}).pipe(main);
await complete;
if (dev) await finished(side);
assert.deepEqual(calls.splice(0), [
  ['log', 'read %s', 'one'], ['info', 23], ['assert', false, 'stop'], ['dir', 'plain'],
]);
const trace = [{state: {pin, dev, browser, restricted, sideBytes: debug.length > 0}}];
const badge = browser ? '%c%s%c' : '\x1b[0m\x1b[7m%c%s\x1b[0m%c';
let warnings = 0, diagnostic = 'none';
function record(step, attached, result) {
  const methods = [];
  let badgeKind = 'none';
  for (const [name, ...args] of calls.splice(0)) {
    if (name === 'error') {
      assert.match(args[0], /eval\(\) is not supported/);
      diagnostic = args[0].includes('Content-Security-Policy') ? 'browser' : 'node';
      warnings++;
      continue;
    }
    if (name === 'dir') assert.deepEqual(args, ['plain']);
    else {
      if (name === 'assert') assert.equal(args.shift(), false);
      const [format, style, environment, reset, ...rest] = args;
      assert.match(style, /background: light-dark/);
      assert.equal(environment, ' Unit ');
      assert.equal(reset, '');
      const suffix = {log: ' read %s', info: '', assert: ' stop'}[name];
      assert.equal(format, badge + suffix);
      badgeKind = format.startsWith('%c') ? 'css' : 'ansi';
      assert.deepEqual(rest, {log: ['one'], info: [23], assert: []}[name]);
    }
    methods.push(name);
  }
  trace.push({state: {step, warnings, diagnostic, attached, methods, badgeKind, result}});
}
function endpoint() {
  if (browser) {
    let controller;
    const input = new ReadableStream({start(c) { controller = c; }});
    return {input, end(bytes) { controller.enqueue(bytes); controller.close(); }};
  }
  const input = new PassThrough();
  return {input, end(bytes) { input.end(bytes); }};
}

for (const replayConsoleLogs of [false, true]) {
  const stream = endpoint(), channel = endpoint();
  let result = 'pending';
  const root = browser
    ? createFromReadableStream(stream.input, {debugChannel: {readable: channel.input}, replayConsoleLogs})
    : createFromNodeStream(stream.input, manifest, {debugChannel: channel.input, replayConsoleLogs});
  const attached = browser ? channel.input.locked : channel.input.listenerCount('data') > 0;
  const settled = Promise.resolve(root).then(value => { result = value; });
  stream.end(Buffer.concat(body));
  await turn();
  record(trace.length, attached, result);
  channel.end(Buffer.concat(debug));
  await settled;
  await turn();
  record(trace.length, attached, result);
}
const rejects = [];
for (const change of [
  t => { t[4].state.methods = ['dir']; },
  t => { t[3].state.warnings = 2; },
]) {
  const bad = structuredClone(trace);
  change(bad);
  rejects.push(bad);
}
checkObservations('l4/flight-observations/FlightDiagnosticAdapters', [trace], {rejects});
process.stdout.write(JSON.stringify({trace, controls: rejects.length}));
