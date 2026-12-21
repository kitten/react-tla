import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compileFunction } from 'node:vm';
import { loadReact } from '../../../harness/adapter/load-react.mjs';
import { makeHost } from '../../../harness/adapter/host.mjs';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const source = resolve(root, '.react/source');
export const fromSource = createRequire(resolve(source, 'package.json'));
export const fromBuild = createRequire(resolve(source, 'build/node_modules/react/package.json'));

export function verifyDevToolsSource(...packages) {
  process.env.NODE_ENV = 'development';
  const pin = readFileSync(resolve(root, 'react.sha'), 'utf8').trim();
  const git = (...args) => execFileSync('git', args, { cwd: source, encoding: 'utf8' }).trim();
  assert.equal(git('rev-parse', 'HEAD'), pin);
  assert.equal(readFileSync(resolve(root, '.react/built.sha'), 'utf8').trim(), pin);
  git('diff', '--quiet', 'HEAD', '--', 'packages/react-devtools-core', 'packages/react-devtools-shared',
    'packages/react-debug-tools', 'packages/react-is', ...packages.map(name => 'packages/' + name));
  return source;
}

export async function backendFixture() {
  verifyDevToolsSource();
  const stamp = resolve(root, '.react/devtools.sha');
  if (!existsSync(stamp) || readFileSync(stamp, 'utf8').trim() !== readFileSync(resolve(root, 'react.sha'), 'utf8').trim()) {
    throw new Error('Run pnpm build devtools after pnpm build react. A full React build clears the DevTools stamp.');
  }
  const context = resolve(source, 'packages/react-devtools-core');
  const load = createRequire(resolve(context, 'package.json'));
  const webpack = load('webpack');
  const config = load('./webpack.backend.js');
  for (const name of ['react', 'react-dom', 'scheduler']) {
    config.resolve.alias[name] = resolve(source, 'build/node_modules', name);
  }
  for (const name of ['react-debug-tools', 'react-is']) {
    config.resolve.alias[name] = resolve(source, 'packages', name);
  }
  const fs = await compileInMemory(load, webpack({ ...config, context, devtool: false,
    output: { path: '/bundle', filename: '[name].cjs', library: { type: 'commonjs2' } } }));
  globalThis.window = globalThis;
  const mod = { exports: {} };
  compileFunction(fs.readFileSync('/bundle/backend.cjs', 'utf8'), ['module', 'exports'])(mod, mod.exports);
  const backend = mod.exports;
  backend.initialize(new Promise(() => {}), false, undefined, []);
  return { backend, hook: globalThis.__REACT_DEVTOOLS_GLOBAL_HOOK__ };
}

export async function compileInMemory(load, compiler) {
  const { createFsFromVolume, Volume } = load('memfs');
  const fs = createFsFromVolume(new Volume());
  compiler.outputFileSystem = fs;
  try {
    const stats = await new Promise((done, fail) => {
      compiler.run((error, result) => error ? fail(error) : done(result));
    });
    assert(!stats.hasErrors(), stats.toString({ all: false, errors: true }));
  } finally {
    await new Promise((done, fail) => compiler.close(error => error ? fail(error) : done()));
  }
  return fs;
}

export function fiberHost() {
  let host;
  const { react, reconciler, constants, scheduler } = loadReact('main', 'development', (React, priorities) => {
    host = makeHost(React, priorities, () => {}, 'mutation');
    return { ...host.config, rendererPackageName: 'fiber-target' };
  });
  assert.equal(reconciler.injectIntoDevTools(), true);
  function root() {
    const raise = e => { throw e; };
    return reconciler.createContainer({ children: [] }, constants.ConcurrentRoot, null, false, null,
      '', raise, raise, raise, () => {}, null);
  }
  function App({ label }) {
    const [v] = react.useState(5);
    return react.createElement('test', { key: v }, label);
  }
  function flush() {
    host.drainMicrotasks();
    scheduler.unstable_flushAllWithoutAsserting();
    host.drainMicrotasks();
  }
  function render(target, label) {
    reconciler.updateContainer(label === null ? null : react.createElement(App, { label }), target, null, null);
    flush();
  }
  return { root, render, flush };
}

export const turn = () => new Promise(resolve => setImmediate(resolve));

export function connect(backend) {
  let receive;
  const messages = [];
  const disconnect = backend.connectWithCustomMessagingProtocol({
    onSubscribe(fn) { assert.equal(receive, undefined); receive = fn; },
    onUnsubscribe(fn) { assert.equal(receive, fn); receive = undefined; },
    onMessage(event, payload) { messages.push({ event, payload }); },
    isReloadAndProfileSupported: false,
  });
  async function send(event, payload) {
    receive({ event, payload });
    await turn();
  }
  return { send, disconnect, messages };
}

// @ref LLP 0328#b7
// A direct inspection may work with a truncated or missing tree. Validate
// each complete pinned packet before projecting it onto renderer and root.
export function rootPacket(batch, stage) {
  const [renderer, root] = batch;
  assert(renderer === 1 || renderer === 3);
  assert(Number.isSafeInteger(root));
  const legacy = renderer === 3;
  const strings = legacy ? ['Legacy', 'span'] : ['App', 'test', '5'];
  const table = strings.flatMap(word => [word.length, ...Buffer.from(word)]);
  const add = [
    1, root, 11, 0, legacy ? 0 : 5, legacy ? 0 : 1, legacy ? 0 : 1,
    8, root, 0, 0, 0, -1,
    1, root + 1, 5, root, 0, 1, 0, 0,
    1, root + 2, 7, root + 1, root + 1, 2, legacy ? 0 : 3, 0,
  ];
  const remove = [2, 3, root + 2, root + 1, root];
  const suspense = [9, 1, root];
  const initial = stage === 'initial';
  assert(initial || stage === 'remove');
  const operations = initial ? add : legacy ? [...remove, ...suspense] : [...suspense, ...remove];
  const entries = initial ? table : [];
  assert.deepEqual(batch, [renderer, root, entries.length, ...entries, ...operations]);
  return [renderer, root, operations[0]];
}

// @ref LLP 0328#b9
// A missing element and a live component labelled "not-found" project to
// the same string. Validate the reply envelope before retaining the label.
export function checkInspection(response, requestID, id, removed = false) {
  assert.equal(response.responseID, requestID);
  assert.equal(response.id, id);
  if (removed) {
    assert.equal(response.type, 'not-found');
    assert(!Object.hasOwn(response, 'value'));
  } else {
    assert.equal(response.type, 'full-data');
    assert.equal(response.value?.id, id);
  }
}
