import assert from 'node:assert/strict';
import { setImmediate } from 'node:timers/promises';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { classHost } from '../../../harness/adapter/class-host.mjs';
import { withScratch } from '../../../kit/host-replay.mjs';

const [source, mode, control] = process.argv.slice(2);
assert(['main', 'release'].includes(source));
assert.equal(process.env.NODE_ENV, mode);
assert(['development', 'production'].includes(mode));
assert(control === undefined || (source === 'main' && control === 'ignore-review'));
const checkout = new URL('../../../.react/source/', import.meta.url);
const pin = 'bd1b10d8245dafb4aa78bd459ea546464fd0faa0';

async function run() {
  const cases = {};
  const names = control ? ['stale', 'resource-stale']
    : ['stable', 'stale', 'gap', 'gap-without-refresh', 'resource', 'resource-stale'];
  for (const name of names) {
    cases[name] = await capture(name);
  }
  return cases;
}

async function capture(name) {
  const { react, scheduler, host, root, reconciler, sync, flush } = classHost({
    source, mode, hostMode: 'mutation',
  });
  assert.equal(react.version, source === 'main' ? '19.3.0' : '19.3.1');
  const events = [];
  const record = (...event) => events.push(event);
  if (source === 'main') {
    globalThis.__rtlaProbe = (kind, data) => {
      if (kind === 'store-register') record('register', data.slot, data.value);
      if (kind === 'store-consistency-sample') record('compare', data.before, data.current);
      if (kind === 'store-snapshot-check') record('check-installed', data.value);
    };
  }

  let version = 'v0';
  const listeners = new Set();
  const write = () => {
    assert.equal(version, 'v0');
    version = 'v1';
    record('write', version, listeners.size);
  };
  const getters = [0, 1].map(slot => {
    const get = () => {
      record('get', slot, version);
      return version;
    };
    get.slot = slot;
    return get;
  });
  const subscribes = [0, 1].map(slot => notify => {
    listeners.add(notify);
    record('subscribe', slot);
    return () => {
      assert(listeners.delete(notify));
      record('unsubscribe', slot);
    };
  });
  function Reader({ slot }) {
    const get = getters[slot];
    const subscribe = subscribes[slot];
    const value = name === 'gap-without-refresh'
      ? usePassiveStore(get, subscribe)
      : react.useSyncExternalStore(subscribe, get);
    record('read', slot, value);
    scheduler.log(slot);
    return react.createElement('value', { slot, value });
  }
  function usePassiveStore(get, subscribe) {
    const [value, setValue] = react.useState(get);
    react.useEffect(() => subscribe(() => setValue(get())), [get, subscribe]);
    return value;
  }

  const h = react.createElement;
  const resource = name.startsWith('resource');
  const suspended = name === 'resource';
  const { promise, resolve } = Promise.withResolvers();
  function Resource() {
    const value = suspended ? react.use(promise) : 'ready';
    record('ready', value);
    return h('payload', { value });
  }
  function App({ active }) {
    react.useLayoutEffect(() => {
      if (name.startsWith('gap')) write();
    }, []);
    return h(react.Suspense, { fallback: h('fallback') }, active
      ? [h(Reader, { key: 'left', slot: 0 }),
         resource && h(Resource, { key: 'resource' }),
         h(Reader, { key: 'right', slot: 1 })]
      : h('previous'));
  }
  host.setCommitObserver(stage => {
    if (stage === 'publish') {
      const children = host.container.children;
      const rows = children.filter(node => node.type !== 'payload').map(node => node.props.value ?? node.type);
      const payloads = children.filter(node => node.type === 'payload');
      if (payloads.length) {
        assert.deepEqual(children.map(node => node.type), ['value', 'payload', 'value']);
        record('publish', rows, payloads[0].props.value);
      } else record('publish', rows);
    }
  });
  const update = element => reconciler.updateContainer(element, root, null, null);
  function slice() {
    host.drainMicrotasks();
    scheduler.unstable_flushNumberOfYields(1);
    assert.deepEqual(scheduler.unstable_clearLog(), [0]);
  }
  if (resource) {
    sync(() => update(h(App, { active: false })));
    flush();
  }
  if (name.startsWith('gap')) {
    sync(() => update(h(App, { active: true })));
  } else {
    react.startTransition(() => update(h(App, { active: true })));
    slice();
    assert.equal(listeners.size, 0);
    record('yield');
    if (suspended) {
      flush();
      assert.equal(listeners.size, 0);
      assert.equal(host.container.children[0].type, 'previous');
      record('waiting');
      write();
      record('resolve');
      resolve('ready');
      await setImmediate();
    } else if (name.endsWith('stale')) {
      write();
    }
  }
  flush();
  assert.equal(listeners.size, 2, JSON.stringify({name, events}));
  sync(() => update(null));
  flush();
  assert.equal(listeners.size, 0);
  delete globalThis.__rtlaProbe;
  return events;
}

let cases;
if (source === 'main') {
  for (const file of ['react.sha', '.react/built.sha']) {
    assert.equal(readFileSync(new URL('../../../' + file, import.meta.url), 'utf8').trim(), pin);
  }
  assert.equal(execFileSync('git', ['rev-parse', 'HEAD'], { cwd: checkout, encoding: 'utf8' }).trim(), pin);
  // Compile an instrumented copy in scratch. The shared artifact stays read-only.
  const bundle = readFileSync(new URL(
    'build/node_modules/react-reconciler/cjs/react-reconciler.' + mode + '.js', checkout), 'utf8');
  const hook = 'function pushStoreConsistencyCheck(fiber, getSnapshot, renderedSnapshot) {';
  assert.equal(bundle.split(hook).length, 2);
  cases = await withScratch('store-registration-', async dir => {
    const filename = join(dir, 'reconciler.js');
    let instrumented = bundle.replace(hook, hook + `
      globalThis.__rtlaProbe?.("store-register", {
        slot: getSnapshot.slot, value: renderedSnapshot,
      });
    `);
    if (control) {
      const guard = '!isRenderConsistentWithExternalStores(forceSync)';
      assert.equal(instrumented.split(guard).length, 2);
      instrumented = instrumented.replace(guard, '(isRenderConsistentWithExternalStores(forceSync), false)');
    }
    writeFileSync(filename, instrumented);
    process.env.RTLA_MUTATED_BUNDLE = filename;
    return await run();
  });
} else {
  cases = await run();
}
console.log(JSON.stringify(cases));
