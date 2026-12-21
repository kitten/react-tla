// @ref LLP 0328#b17
import { traceCheck } from '../../../src/models/replay/trace-check.mjs';
import assert from 'node:assert/strict';
import { EventEmitter, once } from 'node:events';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { compileFunction } from 'node:vm';
import { verifyDevToolsSource, fromSource, fromBuild } from './backend-fixture.mjs';
const source = verifyDevToolsSource('react-devtools');
const dir = resolve(source, 'packages/react-devtools');
const coreLoad = createRequire(resolve(dir, '../react-devtools-core/package.json'));
assert.equal(coreLoad('ws/package.json').version, '7.5.13');
const load = createRequire(resolve(dir, 'package.json'));
const read = (name) => readFileSync(resolve(dir, name), 'utf8');
// Run the executable logic with local substitutes for the notifier and
// Electron process. No update checks or desktop applications are launched.
const argv = ['projectA', 'projectB'];
const processArgs = ['node', 'devtools', ...argv];
const exits = [];
for (const status of [0, 7]) {
  const events = [];
  const spawn = {
    sync(exe, args, opts) {
      assert.equal(exe, 'test-electron');
      assert.deepEqual(args, [resolve(dir, 'app.js'), ...argv]);
      assert.deepEqual(opts, { stdio: 'ignore' });
      events.push('spawn');
      return { status };
    },
  };
  const require = Object.assign(
    (id) =>
      ({ 'cross-spawn': spawn, electron: 'test-electron', './package.json': load('./package.json') })[id],
    { resolve: load.resolve }
  );
  const shim = async (id) => {
    assert.equal(id, 'update-notifier');
    return {
      default: () => {
        events.push('notifier');
        return {};
      },
    };
  };
  const code = read('bin.js')
    .replace(/^#!.*\n/, '')
    .replace("import('update-notifier')", "shim('update-notifier')")
    .replace('\nmain();', '\nreturn main();');
  await compileFunction(code, ['require', 'process', 'shim'])(
    require,
    { argv: processArgs, exit: (n) => exits.push(n) },
    shim
  );
  assert.deepEqual(events, ['notifier', 'spawn']);
}
const app = new EventEmitter();
const actions = [];
app.quit = () => actions.push('quit');
let script;
let instance;
class BrowserWindow extends EventEmitter {
  constructor(options) {
    super();
    assert.equal(options.webPreferences.preload, join(dir, 'preload.js'));
    this.webContents = {
      setWindowOpenHandler() {},
      executeJavaScript: (input) => {
        script = input;
      },
    };
    instance = this;
  }
  loadURL(url) {
    assert.equal(url, 'file://' + join(dir, 'app.html'));
    actions.push('load');
  }
}
const electron = { app, BrowserWindow };
compileFunction(read('app.js'), ['require', 'process', '__dirname'])(
  (id) => (id === 'electron' ? electron : id === 'os' ? { platform: () => 'linux' } : load(id)),
  { argv: processArgs },
  dir
);
app.emit('ready');
const { JSDOM } = createRequire(new URL('../../../harness/package.json', import.meta.url))('jsdom');
const dom = new JSDOM(read('app.html'), { runScripts: 'outside-only' });
const { window } = dom;
const document = window.document;
// Use the standalone lifecycle functions, omitting the connected UI.
// The actual ws server receives errors from Node's underlying HTTP server.
const lines = read('../react-devtools-core/src/standalone.js').split('\n');
const input =
  [
    [36, 43],
    [52, 79],
    [98, 105],
    [172, 209],
    [293, 293],
    [328, 459],
  ]
    .map(([a, b]) => lines.slice(a - 1, b).join('\n'))
    .join('\n') + '\nexport function roots(){return projectRoots;}';
const { code } = fromSource('@babel/core').transformFromAstSync(
  fromSource('hermes-parser').parse(input, { babel: true }),
  input,
  {
    babelrc: false,
    configFile: false,
    plugins: [
      fromSource('@babel/plugin-transform-flow-strip-types'),
      fromSource('@babel/plugin-transform-modules-commonjs'),
    ],
  }
);
let endpoint, occupied;
const servers = [];
// Hold callbacks so that shutdown and a subsequent retry have an
// explicit order. Never let a background retry escape the fixture.
const timers = new Set();
const stop = (cb) => {
  timers.delete(cb);
};
const listen = [];
function server() {
  const http = createServer();
  servers.push(http);
  const bind = http.listen.bind(http);
  http.listen = (port, cb) => {
    listen.push(port);
    bind(occupied?.address().port ?? 0, '127.0.0.1', cb);
  };
  endpoint = http;
  return http;
}
const core = {};
const unavailable = () => assert.fail('unexpected connection');
const bindings = {
  log: {
    error() {
      actions.push('error');
    },
  },
  exports: core,
  document,
  require: (id) => {
    assert.equal(id, 'http');
    return { createServer: server };
  },
  Server: coreLoad('ws').Server,
  registerDevToolsEventLogger() {},
  getSavedComponentFilters: () => [],
  flushSync: fromBuild('react-dom').flushSync,
  join,
  __dirname: dir,
  readFileSync: () => '/* fixture */',
  setTimeout: (cb, ms) => {
    assert.equal(ms, 1000);
    timers.add(cb);
    return cb;
  },
  clearTimeout: stop,
  connectToSocket: unavailable,
  openProfiler: unavailable,
  initialize: unavailable,
};
compileFunction(code, Object.keys(bindings))(...Object.values(bindings));
electron.contextBridge = {
  exposeInMainWorld: (key, value) => {
    window[key] = value;
  },
};
const env = {
  HOST: 'localhost',
  REACT_DEVTOOLS_PORT: '8999',
  PORT: '8000',
  REACT_DEVTOOLS_PATH: '/test',
  REACT_DEVTOOLS_CLIENT_HOST: 'device.local',
  REACT_DEVTOOLS_CLIENT_PORT: '9001',
  REACT_DEVTOOLS_CLIENT_USE_HTTPS: 'true',
};
compileFunction(read('preload.js'), ['require', 'process'])(
  (id) =>
    ({
      electron,
      fs: {},
      'internal-ip': { v4: { sync: () => '127.0.0.1' } },
      'react-devtools-core/standalone': core,
    })[id],
  { env }
);
const start = document.querySelector('script').textContent;
let pending;
try {
  window.eval(start);
  await once(endpoint, 'listening');
  window.eval(script);
  assert.deepEqual([...core.roots()], argv);
  const response = await fetch('http://127.0.0.1:' + endpoint.address().port + '/test', {
    headers: { connection: 'close' },
  });
  const text = await response.text();
  assert(
    text.includes(
      "ReactDevToolsBackend.connectToDevTools({port: 9001, host: 'device.local', useHttps: true, path: '/test'});"
    )
  );
  const closed = once(endpoint, 'close');
  window.server.close();
  await closed;
  assert(!endpoint.listening);
  occupied = createServer();
  servers.push(occupied);
  occupied.listen(0, '127.0.0.1');
  await once(occupied, 'listening');
  window.eval(start);
  const [failure] = await once(endpoint, 'error');
  assert.equal(failure.code, 'EADDRINUSE');
  assert.match(document.querySelector('#container').textContent, /Another instance of DevTools is running/);
  pending = [timers.size];
  window.server.close();
  await new Promise((done) => occupied.close(done));
  pending.push(timers.size);
  const failed = endpoint;
  occupied = undefined;
  assert.equal(timers.size, 1);
  const [retry] = timers;
  timers.delete(retry);
  retry();
  assert.notEqual(endpoint, failed);
  await once(endpoint, 'listening');
  actions.push('restart');
  await new Promise((done) => endpoint.close(done));
  assert(!endpoint.listening);
  instance.emit('closed');
  app.emit('window-all-closed');
} finally {
  for (const http of servers) if (http.listening) await new Promise((done) => http.close(done));
  dom.window.close();
}

const sample = { exits, actions, listen, pending };
const compare = traceCheck(new URL('./', import.meta.url), 'TraceLauncher', []);
const result = await compare(sample);
assert.equal(result.status, 'success', JSON.stringify(result).slice(0, 400));
assert.equal(result.distinctStates, 2);
for (const change of [
  (t) => t.pending.pop(),
  (t) => t.pending.push(t.pending[0]),
  (t) => (t.exits[1] = 0),
  (t) => t.actions.pop(),
  (t) => (t.listen[1] = 8000),
  (t) => (t.pending[0] = 1),
  (t) => (t.pending[1] = 0),
  (t) => t.actions.splice(2, 1),
]) {
  const bad = structuredClone(sample);
  change(bad);
  const rejected = await compare(bad);
  assert.equal(rejected.status, 'invariant-violation');
  assert.equal(rejected.violation.name, 'Launcher');
}
console.log('PASS launcher handoff and eight controls. One retry survives close after a port conflict.');
