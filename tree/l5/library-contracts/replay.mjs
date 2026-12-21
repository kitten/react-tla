import assert from 'node:assert/strict';
import { builtReactStampMessage, loadReact } from '../../../harness/adapter/load-react.mjs';
import { makeHost } from '../../../harness/adapter/host.mjs';

const [mode, hostMode, pattern, order, source = 'main'] = process.argv.slice(2);
assert.ok(['main', 'release'].includes(source));
assert.ok(['development', 'production'].includes(mode));
assert.ok(['mutation', 'persistence'].includes(hostMode));
process.env.NODE_ENV = mode;

let host;
let loaded;
try {
  loaded = loadReact(source, mode, (api, config) => {
    host = makeHost(api, config, () => {}, hostMode);
    return host.config;
  });
} catch (error) {
  if (error?.message === builtReactStampMessage) {
    console.error(builtReactStampMessage);
    process.exit(1);
  }
  throw error;
}
const { react, reconciler, constants, scheduler } = loaded;
const h = react.createElement;
const raise = error => { throw error; };
const root = reconciler.createContainer(
  host.container, constants.ConcurrentRoot, null, false, null, '',
  raise, raise, raise, () => {}, null,
);
const rows = [];
async function drain() {
  // Flush retries queued by both React's scheduler and the promise reactions.
  for (let round = 0; round < 4; round++) {
    await Promise.resolve();
    host.drainMicrotasks();
    scheduler.unstable_flushAllWithoutAsserting();
    host.drainMicrotasks();
  }
  assert.equal(scheduler.unstable_hasPendingWork(), false);
}

function mount(element) {
  reconciler.updateContainer(element, root, null, null);
}

async function selectors() {
  let state = Object.freeze({ low: 0, high: 0 });
  const subscriptions = new Set();
  function subscribe(listener) {
    subscriptions.add(listener);
    return () => subscriptions.delete(listener);
  }
  const readLow = () => state.low;
  const readHigh = () => state.high;
  function Reader({ read }) {
    return h('selected', { value: react.useSyncExternalStore(subscribe, read) });
  }
  function readView() {
    const children = host.container.children;
    assert.equal(children.length, 2);
    assert.ok(children.every(child => child.type === 'selected'));
    return children.map(child => child.props.value);
  }
  host.setCommitObserver(stage => {
    if (stage === 'publish') rows.push({ kind: 'frame', selected: readView() });
  });
  mount(h(react.Fragment, null, h(Reader, { read: readLow }), h(Reader, { read: readHigh })));
  await drain();
  assert.equal(subscriptions.size, 2);
  for (const batch of [[1], [3], [2, 0], [0], [3, 2]]) {
    for (const value of batch) {
      rows.push({ kind: 'write', value });
      state = Object.freeze({ low: value % 2, high: Math.floor(value / 2) });
      const listeners = [...subscriptions];
      assert.equal(listeners.length, 2);
      for (const listener of listeners) listener();
    }
    await drain();
    rows.push({ kind: 'drained', selected: readView() });
  }
}

function cachedRoute(route, ready) {
  const entry = { value: ready ? route + 10 : null };
  if (!ready) entry.promise = new Promise(resolve => { entry.resolve = resolve; });
  return entry;
}

async function router() {
  const twoRoutes = ['suspended', 'prefetched', 'return'].includes(order);
  const routes = twoRoutes ? [1, 2] : [1, 2, 3];
  const cache = new Map(routes.map(route => [route, cachedRoute(route, route === 1)]));
  let navigate;
  function Page({ route }) {
    const entry = cache.get(route);
    if (entry.value === null) return h('page', { route, value: react.use(entry.promise) });
    return h('page', { route, value: entry.value });
  }
  function Router() {
    const [route, setRoute] = react.useState(1);
    const [pending, startTransition] = react.useTransition();
    react.useLayoutEffect(() => {
      navigate = next => startTransition(() => setRoute(next));
    }, [startTransition]);
    return h(react.Fragment, null, h('indicator', { pending }),
      h(react.Suspense, { fallback: h('loading') }, h(Page, { route })));
  }
  function readView() {
    const visible = host.container.children.filter(instance => !instance.hidden);
    const indicator = visible.find(child => child.type === 'indicator');
    const page = visible.find(child => child.type === 'page');
    const fallback = visible.find(child => child.type === 'loading');
    assert.ok(indicator && Boolean(page) !== Boolean(fallback));
    return page
      ? { view: 'content', route: page.props.route, value: page.props.value, pending: indicator.props.pending }
      : { view: 'fallback', route: 0, value: 0, pending: indicator.props.pending };
  }
  host.setCommitObserver(stage => {
    if (stage === 'publish') rows.push({ kind: 'frame', screen: readView() });
  });
  mount(h(Router));
  await drain();
  const settlements = order === 'latest-first' ? [3, 2] : [2, 3];
  const operations = twoRoutes ? [['navigate', 2], ['settle', 2]] : [
    ['navigate', 2], ['navigate', 3], ...settlements.map(route => ['settle', route]), ['navigate', 2],
  ];
  if (order === 'prefetched') operations.reverse();
  if (order === 'return') operations[1] = ['navigate', 1];
  for (const [kind, route] of operations) {
    rows.push({ kind, route });
    if (kind === 'navigate') {
      navigate(route);
      rows.push({ kind: 'peek', screen: readView() });
    } else {
      const entry = cache.get(route);
      entry.value = route + 10;
      entry.resolve(entry.value);
    }
    await drain();
    rows.push({ kind: 'drained', screen: readView() });
  }
}

if (pattern === 'selectors') await selectors();
else if (pattern === 'router') await router();
else throw new Error(`Unknown pattern ${pattern}`);
console.log(JSON.stringify(rows));
