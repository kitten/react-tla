// @ref LLP 0328#b18
import { traceCheck } from '../../../src/models/replay/trace-check.mjs';
// @ref LLP 0328#b18
import assert from 'node:assert/strict';
import { checkInspection, rootPacket, backendFixture, fromSource, fiberHost, turn } from './backend-fixture.mjs';
import { compileFunction } from 'node:vm';
import { readFileSync } from 'node:fs';
import { once } from 'node:events';
import { createRequire } from 'node:module';

const load = createRequire(fromSource.resolve('react-devtools-core/package.json'));
const Socket = load('ws');
const { backend, hook } = await backendFixture();
const { root, render } = fiberHost();
const a = root(),
  b = root();
render(a, 'one');
render(b, 'two');
const server = new Socket.Server({ host: '127.0.0.1', port: 0 });
await once(server, 'listening');
const sessions = [],
  retries = [],
  urls = [];
const deadline = AbortSignal.timeout(5000);
async function until(ready) {
  while (!ready()) {
    deadline.throwIfAborted();
    await turn();
  }
}
// Run the standalone JSON wall with a recording bridge and inert UI.
const lines = readFileSync(load.resolve('./src/standalone.js'), 'utf8').split('\n');
const src = lines.slice(76, 78).concat(lines.slice(230, 291), lines.slice(294, 311)).join('\n');
const { code } = fromSource('@babel/core').transformFromAstSync(
  fromSource('hermes-parser').parse(src, { babel: true }),
  src,
  { babelrc: false, configFile: false, plugins: [fromSource('@babel/plugin-transform-flow-strip-types')] }
);
let closed = 0;
const opened = [];
class RecordingBridge {
  constructor(wall) {
    this.wall = wall;
    this.history = [];
    wall.listen((m) => this.history.push(m));
  }
  addListener(name, cb) {
    this.wall.listen((m) => {
      if (m.event === name) cb(m.payload);
    });
  }
}
const log = () => {};
log.error = (...args) => assert.fail(String(args));
const bindings = {
  Bridge: RecordingBridge,
  Store: class {},
  log,
  __DEBUG__: false,
  subscribeToStoreErrors() {},
  reload() {},
  statusListener: (text, status) => opened.push(status),
  onDisconnected() {
    closed++;
  },
};
const connect = compileFunction(
  code + '\nreturn socket=>{connectToSocket(socket);return bridge;}',
  Object.keys(bindings)
)(...Object.values(bindings));
server.on('connection', (socket) => {
  const bridge = connect(socket);
  sessions.push({ socket, messages: bridge.history, send: bridge.wall.send });
});
const original = globalThis.setTimeout;
const nativeSocket = globalThis.WebSocket;
const delay = 1973;
globalThis.setTimeout = (cb, ms, ...args) => {
  if (ms !== delay) return original(cb, ms, ...args);
  retries.push(cb);
  return cb;
};
globalThis.WebSocket = class extends Socket {
  constructor(url) {
    urls.push(url);
    super(url);
  }
};
const take = (i, name) => sessions[i]?.messages.filter((m) => m.event === name).map((m) => m.payload) ?? [];
const port = server.address().port;
const reads = [],
  attempts = [],
  agents = [];
async function inspect(i, id) {
  const requestID = reads.length + 1;
  sessions[i].send('inspectElement', { id, rendererID: 1, requestID, path: null, forceFullData: true });
  const replies = () => take(i, 'inspectedElement').filter((m) => m.responseID === requestID);
  await until(() => replies().length);
  assert.equal(replies().length, 1);
  const response = replies()[0];
  checkInspection(response, requestID, id);
  const missing = { ...response, type: 'not-found' };
  assert.throws(() => checkInspection(missing, requestID, id), assert.AssertionError);
  const stale = { ...response, value: { ...response.value, id: id + 1 } };
  assert.throws(() => checkInspection(stale, requestID, id), assert.AssertionError);
  reads.push([i, id, response.value.props.data.label]);
}
async function close(i) {
  sessions[i].socket.close();
  await until(() => retries.length && closed === i + 1);
  attempts.push(retries.length);
  agents.push(!!hook.reactDevtoolsAgent);
}
let retired;

try {
  backend.connectToDevTools({ host: '127.0.0.1', port, path: 'fixture', retryConnectionDelay: delay });
  await until(() => take(0, 'operations').length >= 2);
  await inspect(0, 2);
  await inspect(0, 5);
  await close(0);
  retired = sessions[0].messages.length;
  render(a, null);
  render(b, 'updated');
  retries.shift()();
  await until(() => take(1, 'operations').length);
  sessions[0].send('inspectElement', { id: 8, rendererID: 1, requestID: 100, path: null });
  await inspect(1, 8);
  render(b, null);
  await until(() => take(1, 'operations').length === 2);
  await close(1);
} finally {
  for (const socket of server.clients) socket.terminate();
  await new Promise((done) => server.close(done));
  globalThis.setTimeout = original;
  globalThis.WebSocket = nativeSocket;
}
assert.deepEqual(urls, Array(2).fill('ws://127.0.0.1:' + port + '/fixture'));
const observation = {
  opened,
  closed,
  attempts,
  agents,
  reads,
  operations: sessions.map((s, i) =>
    take(i, 'operations').map((batch, j) => rootPacket(batch, i === 1 && j === 1 ? 'remove' : 'initial'))
  ),
  events: sessions.map((s) => s.messages.map((m) => m.event)),
  retired: sessions[0].messages.length - retired,
};
const [addition, removal] = take(1, 'operations');
assert.throws(() => rootPacket(addition.slice(0, 4 + addition[2]), 'initial'), assert.AssertionError);
const wrongRoot = addition.with(4 + addition[2], 1);
assert.throws(() => rootPacket(wrongRoot, 'initial'), assert.AssertionError);
assert.throws(() => rootPacket(removal.slice(0, -1), 'remove'), assert.AssertionError);
const compare = traceCheck(new URL('./', import.meta.url), 'TraceSocket', []);
const result = await compare(observation);
assert.equal(result.status, 'success', JSON.stringify(result).slice(0, 480));
assert.equal(result.distinctStates, 2);
for (const change of [
  (t) => t.events.pop(),
  (t) => t.events.push(t.events[0]),
  (t) => t.operations.pop(),
  (t) => t.operations.push(t.operations[0]),
  (t) => t.operations[0].pop(),
  (t) => t.operations[1].unshift([1, 1, 1]),
  (t) => t.attempts[0]++,
  (t) => (t.agents[1] = true),
  (t) => (t.reads[2][2] = 'two'),
  (t) => t.retired++,
  (t) => t.events[1].pop(),
]) {
  const bad = structuredClone(observation);
  change(bad);
  const failure = await compare(bad);
  assert.equal(failure.status, 'invariant-violation');
  assert.equal(failure.violation.name, 'SocketHistory');
}
console.log('PASS two loopback sessions, three inspections and eleven controls');
