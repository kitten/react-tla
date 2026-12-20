import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {classHost} from '../../../harness/adapter/class-host.mjs';
import {assertPinnedReactHead, checkObservations} from '../../../src/models/replay/check-observations.mjs';

function session(source, mode) {
  const box = classHost({source, mode, hostMode: 'mutation', instrumentMain: false});
  const {react, host, root, reconciler} = box;
  const h = react.createElement;
  const events = [];
  const listeners = new Set();
  let snapshot = 1;
  function subscribe(listener) {
    listeners.add(listener);
    return () => assert(listeners.delete(listener));
  }
  function write(value) {
    events.push(['write', listeners.size]);
    snapshot = value;
    for (const listener of listeners) listener();
  }
  function settle() {
    for (let i = 0; i < 40; i++) {
      box.flush();
      if (!box.scheduler.unstable_hasPendingWork() && root.pendingLanes === 0) {
        return host.container.children[0];
      }
    }
    throw new Error(`pending work: ${JSON.stringify(events)}`);
  }
  function mount(Component) {
    reconciler.updateContainer(h(react.StrictMode, null, h(Component)), root, null, null);
    return settle();
  }
  return {react, h, subscribe, write, events, read: () => snapshot, mount, settle, sync: box.sync};
}

function layout({react, h, subscribe, write, events, read, mount}) {
  let parentRenders = 0, childRenders = 0;
  function Child() {
    childRenders++;
    const value = react.useSyncExternalStore(subscribe, read);
    react.useLayoutEffect(() => {
      if (read() === 1) write(2);
    }, []);
    return h('text', {value});
  }
  function Parent() {
    parentRenders++;
    const value = react.useSyncExternalStore(subscribe, read);
    return h('div', {value}, h(Child));
  }
  const node = mount(Parent);
  return {parent: node.props.value, child: node.children[0].props.value,
    parentRenders, childRenders, events};
}

function update({react, h, subscribe, write, events, read, mount, settle, sync}) {
  function tracked(name, dep, callback) {
    events.push(['subscribe', name, dep]);
    const remove = subscribe(callback);
    return () => {
      remove();
      events.push(['unsubscribe', name, dep]);
    };
  }
  const stores = [0, 1].map(dep => callback => tracked('store', dep, callback));
  let setDep;
  function App() {
    const [dep, set] = react.useState(0);
    setDep = set;
    const seen = react.useSyncExternalStore(stores[dep], read);
    const [held, setHeld] = react.useState(read);
    react.useEffect(() => tracked('effect', dep, () => setHeld(read())), [dep]);
    react.useEffect(() => () => write(read() === 1 ? 4 : 5), [dep]);
    return h('text', {dep, seen, held});
  }
  const mounted = mount(App).props;
  events.push(['update']);
  sync(() => setDep(1));
  const after = settle().props;
  assert.equal(after.dep, 1);
  // A subsequent notification proves that both subscriptions are live.
  sync(() => write(9));
  const follow = settle().props;
  return {mount: mounted.seen, store: after.seen, held: after.held,
    follow: [follow.seen, follow.held], events};
}

function readers({react, h, subscribe, write, events, read, mount}, reconnect) {
  const renders = [0, 0];
  let setups = 0;
  function Reader({index}) {
    renders[index]++;
    const seen = react.useSyncExternalStore(subscribe, read);
    react.useEffect(() => {
      if (reconnect && index === 0 && ++setups === 2) write(7);
      return () => {
        if (!reconnect && index === 1) write(7);
      };
    }, []);
    return h('text', {seen});
  }
  function Tree() {
    return h('div', null, h(Reader, {index: 0}), h(Reader, {index: 1}));
  }
  const node = mount(Tree);
  return {values: node.children.map(child => child.props.seen), renders, events};
}

function render({react, h, mount}) {
  const values = [];
  function App() {
    const [n, set] = react.useState(1);
    if (n === 1) set(3);
    values.push(n);
    return h('text', {value: n});
  }
  return {published: mount(App).props.value, values};
}

export function measure(source, mode) {
  assert(['main', 'release'].includes(source));
  assert(['development', 'production'].includes(mode));
  assert.equal(process.env.NODE_ENV, mode);
  if (source === 'main') assertPinnedReactHead();
  const run = () => session(source, mode);
  const measured = {
    layout: layout(run()),
    update: update(run()),
    readers: readers(run(), false),
    reconnect: readers(run(), true),
    render: render(run()),
  };
  const traces = Object.entries(measured).map(([name, observation]) => [
    {state: {seen: false}},
    {state: {mode: mode === 'development' ? 'dev' : 'prod', name, observation}},
  ]);
  const rejects = structuredClone(traces);
  rejects[0][1].state.observation.parentRenders = 1;
  rejects[1][1].state.observation.held = measured.update.store;
  rejects[2][1].state.observation.values[0] = 0;
  rejects[3][1].state.observation.events = [['write', 0]];
  rejects[4][1].state.observation.published = 1;
  checkObservations('l0/strict-mode/StrictModeResiduals', traces, {
    rejects, libraries: [fileURLToPath(new URL('../../../public/contracts', import.meta.url))],
  });
  return measured;
}

const [source, mode] = process.argv.slice(2);
if (source && mode) {
  console.log(JSON.stringify({source, mode, cells: measure(source, mode)}));
}
