import assert from 'node:assert/strict';
import {classHost} from '../../../harness/adapter/class-host.mjs';

// @ref LLP 0447#b2
// A small application adapter. Values are two-bit words. A request number
// identifies one cache entry even if the same query was submitted earlier.
export function inputs({first = 1, latest = 3} = {}) {
  assert([1, 2].includes(first) && [0, 3].includes(latest));
  return [
    ['mount'], ['batch', first, 0], ['batch', first ^ 3, first], ['parent'],
    ['prefetch', 1], ['start', 2], ['start', 3], ['resolve', 1, 3], ['reuse', 1], ['start', 4],
    ['resolve', 4, latest], ['resolve', 3, 0], ['resolve', 2, 3 - latest], ['swap'], ['queue', 2],
    ['single'], ['remount'], ['unmount'],
  ];
}

const select = (word, index) => (word >>> index) & 1;
const textOf = (value, props, context) => [value, props, context].join('/');

export async function captureSelectorWord(source, mode, schedule) {
  const {react: R, host, reconciler, root, flush, sync} = classHost({
    source, mode, hostMode: 'mutation', instrumentMain: false,
  });
  const h = R.createElement, Context = R.createContext(0);
  const listeners = new Map(), resources = new Map(), cache = new Map();
  const history = [0], rows = [], word = [], identity = new Map();
  let attempt = 0, commit = 0, ordinal = 0, wanted = 0;
  let swap = 0, single = false, lifetime = 1, queued = false, delivered = 0;
  function token(fn, id) {
    if (identity.has(id)) assert.equal(identity.get(id), fn);
    else identity.set(id, fn);
    return id;
  }
  function Reader({reader, selector, props, life}) {
    const context = R.useContext(Context);
    const id = reader + ':' + life;
    const subscribe = R.useCallback(notify => {
      assert(!listeners.has(id));
      listeners.set(id, notify);
      return () => assert(listeners.delete(id));
    }, [id]);
    const get = R.useCallback(() => String(select(history.at(-1), selector)), [selector]);
    const epoch = history.length - 1;
    const value = select(history[epoch], selector);
    const selected = R.useMemo(() => ({label: textOf(value, props, context)}), [value, props, context]);
    const sampled = get();
    const returned = R.useSyncExternalStore(subscribe, get);
    const row = {
      attempt: ++attempt, reader, lifetime: life, context, props, selector, epoch, sampled, returned,
      selected: selected.label, getter: token(get, 'get:' + id + ':' + selector),
      subscription: token(subscribe, id),
    };
    return h('cell', {row, selected}, selected.label);
  }
  function Writer({next}) {
    if (next !== undefined && !queued) {
      queued = true;
      history.push(next);
      queueMicrotask(() => {
        delivered++;
        queued = false;
        notify();
      });
    }
    return null;
  }
  function notify() {
    for (const cb of listeners.values()) cb();
  }
  function render(next) {
    const tree = h(Context.Provider, {value: swap * 2},
      h(Reader, {key: 'left' + lifetime, reader: 1, selector: swap, props: swap, life: lifetime}),
      single ? null : h(Reader, {key: 'right', reader: 2, selector: 1 - swap, props: swap, life: 1}),
      h(Writer, {next}));
    sync(() => reconciler.updateContainer(tree, root, null, null));
  }
  const previous = new Map();
  host.setCommitObserver(stage => {
    if (stage !== 'publish') return;
    commit++;
    for (const cell of host.container.children) {
      const {row, selected} = cell.props;
      const prior = previous.get(row.subscription);
      if (prior?.row.attempt === row.attempt) continue;
      const text = cell.children[0].text;
      rows.push({...row, ordinal, commit, text, reused: prior?.selected === selected});
      previous.set(row.subscription, {row, selected});
    }
  });
  for (const [op, arg, payload] of schedule) {
    ordinal++;
    const start = rows.length;
    switch (op) {
      case 'mount': case 'parent': render(); break;
      case 'batch': history.push(arg, payload); notify(); break;
      case 'prefetch': case 'start': {
        if (op === 'start') wanted = arg;
        const gate = Promise.withResolvers();
        resources.set(arg, gate);
        gate.promise.then(data => {
          cache.set(arg, data);
          if (arg === wanted) { history.push(data); notify(); }
        });
        break;
      }
      case 'resolve': resources.get(arg).resolve(payload); await Promise.resolve(); break;
      case 'reuse': assert(cache.has(arg)); wanted = arg; history.push(cache.get(arg)); notify(); break;
      case 'swap': swap = 1; render(); break;
      case 'queue': render(arg); flush(); assert(queued); await Promise.resolve(); break;
      case 'single': single = true; render(); break;
      case 'remount': lifetime++; render(); break;
      case 'unmount': sync(() => reconciler.updateContainer(null, root, null, null)); break;
      default: throw new Error(op);
    }
    flush();
    word.push({ordinal, op, commit, epoch: history.length - 1, wanted, delivered,
      attempts: rows.slice(start).map(row => row.attempt), pending: queued ? ['notify'] : [],
      active: [...listeners.keys()].sort(),
      text: host.container.children.map(cell => cell.children[0].text)});
  }
  return {word, rows, history};
}

// The application oracle replays the inputs separately from the component.
// A quiet batch can advance the source epoch with no new hook read.
export function validateSelectorWord(schedule, {word, rows, history}) {
  assert.equal(word.length, schedule.length);
  const data = [0], prior = new Map(), cache = new Map();
  let wanted = 0, delivered = 0, count = 2, left = 1, swap = 0, at = 0, commits = 0;
  schedule.forEach(([op, arg, payload], index) => {
    const row = word[index], ordinal = index + 1;
    const before = data.at(-1);
    if (op === 'batch') data.push(arg, payload);
    if (op === 'start') wanted = arg;
    if (op === 'resolve') {
      cache.set(arg, payload);
      if (wanted === arg) data.push(payload);
    }
    if (op === 'reuse') { wanted = arg; data.push(cache.get(arg)); }
    if (op === 'queue') { delivered++; data.push(arg); }
    if (op === 'swap') swap = 1;
    if (op === 'single') count = 1;
    if (op === 'remount') left++;
    if (op === 'unmount') count = 0;
    const mounted = ['mount', 'parent', 'swap', 'single', 'remount', 'queue'].includes(op);
    const active = [], text = [], attempts = [];
    if (mounted || op === 'unmount') commits++;
    for (const stage of (op === 'queue' ? ['parent', 'notify'] : [mounted ? 'parent' : 'notify'])) {
      const input = stage === 'parent' && op === 'queue' ? before : data.at(-1);
      if (stage === 'notify' && before !== input) commits++;
      for (let reader = 1; reader <= count; reader++) {
        const selector = reader === 1 ? swap : 1 - swap;
        const lifetime = reader === 1 ? left : 1;
        const id = reader + ':' + lifetime;
        const bit = x => selector === 0 ? x % 2 : Math.floor(x / 2);
        const label = bit(input) + '/' + swap + '/' + (2 * swap);
        if (stage === 'notify' || op !== 'queue') { active.push(id); text.push(label); }
        if (stage === 'notify' && bit(input) === bit(before)) continue;
        const actual = rows[at++];
        assert.deepEqual(actual, {
          reader, attempt: at, lifetime, selector, props: swap, context: 2 * swap,
          epoch: data.length - (stage === 'parent' && op === 'queue' ? 2 : 1),
          subscription: id, getter: 'get:' + id + ':' + selector, selected: label,
          sampled: String(bit(input)), returned: String(bit(input)), commit: commits, ordinal,
          text: label, reused: prior.get(id) === label,
        });
        attempts.push(at);
        prior.set(id, label);
      }
    }
    assert.deepEqual(row, {ordinal, op, commit: commits, epoch: data.length - 1,
      wanted, delivered, pending: [], active, text, attempts});
  });
  assert.equal(at, rows.length);
  assert.deepEqual(data, history);
  assert.equal(word.at(-1).op, 'unmount');
}
