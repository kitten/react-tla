import assert from 'node:assert/strict';
import {classHost} from '../../../harness/adapter/class-host.mjs';

export const oracle = {
  dev: {
    layout: {parent: 2, child: 2, renders: 4, listeners: 0},
    update: {held: 1, mount: 4, store: 5, listeners: 1},
    readers: {parent: 7, child: 7, renders: 4, wrote: true},
    render: {value: 3, renders: 3},
  },
  prod: {
    layout: {parent: 2, child: 2, renders: 2, listeners: 0},
    update: {held: 1, mount: 1, store: 4, listeners: 1},
    readers: {parent: 1, child: 1, renders: 1, wrote: false},
    render: {value: 3, renders: 2},
  },
};

function session(source, mode) {
  const box = classHost({source, mode, hostMode: 'mutation'});
  const log = [];
  const note = (op, value) => log.push([op, value]);
  const settle = () => {
    for (let i = 0; i < 40; i++) {
      box.flush();
      if (!box.scheduler.unstable_hasPendingWork() && box.root.pendingLanes === 0) return;
    }
    throw new Error(`pending work: ${JSON.stringify(log)}`);
  };
  return {...box, log, note, settle};
}

function count(log, op, name) {
  return log.filter(([kind, value]) => kind === op && (name === undefined || value[0] === name)).length;
}

export function measure(source, mode) {
  const label = mode === 'development' ? 'dev' : 'prod';
  const layout = session(source, mode);
  {
    const {react, reconciler, root, note, settle} = layout;
    const h = react.createElement;
    let snapshot = 1;
    const listeners = new Set();
    const subscribe = listener => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    };
    function Child() {
      const value = react.useSyncExternalStore(subscribe, () => snapshot);
      react.useLayoutEffect(() => {
        if (snapshot === 1) {
          snapshot = 2;
          note('write', listeners.size);
          for (const listener of listeners) listener();
        }
      });
      note('child', value);
      return h('text', {value});
    }
    function Parent() {
      const value = react.useSyncExternalStore(subscribe, () => snapshot);
      note('parent', value);
      return h(Child);
    }
    reconciler.updateContainer(h(react.StrictMode, null, h(Parent)), root, null, null);
    settle();
  }
  const update = session(source, mode);
  {
    const {react, reconciler, root, sync, note, settle} = update;
    const h = react.createElement;
    let snapshot = 1;
    let step = 0;
    const listeners = new Set();
    const subscribe = listener => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    };
    let setDep;
    function App() {
      const [dep, set] = react.useState(0);
      setDep = set;
      const seen = react.useSyncExternalStore(subscribe, () => snapshot);
      const [held] = react.useState(snapshot);
      react.useEffect(() => () => {}, [dep]);
      react.useEffect(() => () => {
        step += 1;
        snapshot = step + 3;
        note('write', listeners.size);
        for (const listener of listeners) listener();
      }, [dep]);
      note('render', [dep, seen, held]);
      return h('text', {dep, seen, held});
    }
    reconciler.updateContainer(h(react.StrictMode, null, h(App)), root, null, null);
    settle();
    note('phase', 'mounted');
    sync(() => setDep(1));
    settle();
  }
  const readers = session(source, mode);
  {
    const {react, reconciler, root, note, settle} = readers;
    const h = react.createElement;
    let snapshot = 1;
    const listeners = new Set();
    const subscribe = listener => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    };
    function Reader({name}) {
      const seen = react.useSyncExternalStore(subscribe, () => snapshot);
      react.useEffect(() => () => {
        if (name === 'child') {
          snapshot = 7;
          note('write', listeners.size);
          for (const listener of listeners) listener();
        }
      }, []);
      note(name, seen);
      return h('text', {name, seen});
    }
    function Tree() {
      return h('div', null, h(Reader, {name: 'parent'}), h(Reader, {name: 'child'}));
    }
    reconciler.updateContainer(h(react.StrictMode, null, h(Tree)), root, null, null);
    settle();
  }
  const render = session(source, mode);
  {
    const {react, reconciler, root, note, settle} = render;
    const h = react.createElement;
    function App() {
      const [n, set] = react.useState(1);
      if (n === 1) set(3);
      note('render', n);
      return h('text', {value: n});
    }
    reconciler.updateContainer(h(react.StrictMode, null, h(App)), root, null, null);
    settle();
  }
  const layoutWrites = layout.log.filter(([op]) => op === 'write').map(([, size]) => size);
  const updateWrites = update.log.filter(([op]) => op === 'write').map(([, size]) => size);
  const mounted = update.log.findIndex(([op]) => op === 'phase');
  const before = update.log.slice(0, mounted).filter(([op]) => op === 'render').at(-1)[1];
  const after = update.log.filter(([op]) => op === 'render').at(-1)[1];
  const parentValues = layout.log.filter(([op]) => op === 'parent').map(([, value]) => value);
  const childValues = layout.log.filter(([op]) => op === 'child').map(([, value]) => value);
  const readerParent = readers.log.filter(([op]) => op === 'parent').map(([, value]) => value);
  const readerChild = readers.log.filter(([op]) => op === 'child').map(([, value]) => value);
  const renderValues = render.log.filter(([op]) => op === 'render').map(([, value]) => value);
  const measured = {
    layout: {
      parent: parentValues.at(-1),
      child: childValues.at(-1),
      renders: parentValues.length,
      listeners: layoutWrites[0],
    },
    update: {
      held: after[2],
      mount: before[1],
      store: after[1],
      listeners: updateWrites.at(-1),
    },
    readers: {
      parent: readerParent.at(-1),
      child: readerChild.at(-1),
      renders: readerParent.length,
      wrote: readers.log.some(([op]) => op === 'write'),
    },
    render: {value: renderValues.at(-1), renders: renderValues.length},
  };
  assert.equal(childValues.length, parentValues.length);
  assert.equal(readerChild.length, readerParent.length);
  assert.equal(count(readers.log, 'child'), readerChild.length);
  assert.deepEqual(measured, oracle[label], JSON.stringify({measured, expected: oracle[label], layout: layout.log, update: update.log, readers: readers.log, render: render.log}));
  return measured;
}

const source = process.argv[2];
const mode = process.argv[3];
if (source && mode) {
  const measured = measure(source, mode);
  console.log(JSON.stringify({source, mode, cells: Object.keys(measured).length}));
}
