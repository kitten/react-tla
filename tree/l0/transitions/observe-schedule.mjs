import { checkSchedule } from './schedule-replay.mjs';
import assert from 'node:assert/strict';
import { setImmediate } from 'node:timers/promises';
import { classHost } from '../../../harness/adapter/class-host.mjs';

const [source, mode] = process.argv.slice(2);
assert.ok(['main', 'release'].includes(source) && ['development', 'production'].includes(mode));
assert.equal(process.env.NODE_ENV, mode);

function setup() {
  const build = classHost({ source, mode, hostMode: 'mutation', instrumentMain: false });
  const { react, reconciler, root, sync, flush } = build;
  function mount(App) {
    sync(() => reconciler.updateContainer(react.createElement(App), root, null, null));
    flush();
  }
  return { ...build, mount };
}

// @ref LLP 0445#b1
async function suspended(kind) {
  const { react: R, scheduler, host, root, mount, sync, flush } = setup();
  const gate = Promise.withResolvers();
  const h = R.createElement;
  let next = 0, snapshot = 0, write, notify, ready = false;
  const subscribe = fn => { notify = fn; return () => { notify = undefined; }; };
  const passive = [];
  const frames = [];
  function Primary({ value }) {
    const [identity] = R.useState(() => ++next);
    R.useEffect(() => { passive.push(value); }, [value]);
    if (value && !ready) throw gate.promise;
    return h('content', { identity, value });
  }
  function App() {
    const [state, set] = R.useState(0);
    const [pending, start] = R.useTransition();
    const store = R.useSyncExternalStore(subscribe, () => snapshot);
    write = () => kind === 'transition' ? start(() => set(1)) : sync(() => set(1));
    return h('outer', { pending }, h(R.Suspense, { fallback: h('fallback') },
      h(Primary, { value: kind === 'store' ? store : state })));
  }
  host.setCommitObserver(stage => {
    if (stage !== 'publish') return;
    const [outer] = host.container.children;
    const primary = outer.children.find(node => node.type === 'content');
    const visible = outer.children.filter(node => !node.hidden);
    assert.equal(visible.length, 1);
    frames.push({ view: visible[0].type, pending: outer.props.pending,
      identity: primary.props.identity, value: primary.props.value });
  });
  mount(App);
  if (kind === 'store') {
    snapshot = 1;
    queueMicrotask(() => R.startTransition(notify));
    assert.equal(root.pendingLanes, 0);
    await Promise.resolve();
  } else write();
  const scheduled = root.pendingLanes;
  flush();
  scheduler.unstable_advanceTime(1000);
  ready = true;
  gate.resolve();
  await setImmediate();
  flush();
  return { kind, scheduled, frames, passive };
}

async function optimistic() {
  const { react: R, host, mount, sync, flush } = setup();
  const gate = Promise.withResolvers();
  let show, rebase;
  const rows = [];
  function App() {
    const [base, set] = R.useState({ title: 'base', tag: 1 });
    const [shown, apply] = R.useOptimistic(base, (item, title) => ({ ...item, title }));
    show = () => R.startTransition(async () => {
      apply('first');
      apply('second');
      await gate.promise;
    });
    rebase = () => set({ title: 'new', tag: 2 });
    return R.createElement('row', { shown });
  }
  host.setCommitObserver(stage => {
    if (stage === 'publish') rows.push(host.container.children[0].props.shown);
  });
  mount(App);
  show();
  flush();
  sync(rebase);
  flush();
  gate.resolve();
  await setImmediate();
  flush();
  return rows;
}

// @ref LLP 0445#b2
function interrupt() {
  const { react: R, host, scheduler, mount, sync, flush } = setup();
  const frames = [];
  let send;
  function App() {
    const [value, dispatch] = R.useReducer((prev, id) => prev + id, '');
    send = dispatch;
    scheduler.log('render');
    return R.createElement('box', { value }, R.createElement('tail'));
  }
  host.setCommitObserver(stage => {
    if (stage === 'publish') frames.push(host.container.children[0].props.value);
  });
  mount(App);
  R.startTransition(() => send('1'));
  host.drainMicrotasks();
  scheduler.unstable_flushNumberOfYields(1);
  assert.deepEqual(scheduler.unstable_clearLog(), ['render']);
  assert.deepEqual(frames, ['']);
  sync(() => send('2'));
  flush();
  return frames;
}

const groups = [];
for (const kind of ['urgent', 'transition', 'store']) groups.push(await suspended(kind));
const report = { groups, optimistic: await optimistic(), interrupt: interrupt() };
await checkSchedule(report);
console.log(JSON.stringify(report));
