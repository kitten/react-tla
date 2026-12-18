import {checkQueueSearch} from './queue-search-replay.mjs';
import assert from 'node:assert/strict';
import { setImmediate } from 'node:timers/promises';
import { classHost } from '../../../harness/adapter/class-host.mjs';

const [source, mode] = process.argv.slice(2);
assert.ok(['main', 'release'].includes(source) && ['development', 'production'].includes(mode));
assert.equal(process.env.NODE_ENV, mode);

// @ref LLP 0449#b2
async function run(linked, arrival, policy, early) {
  const width = linked ? 2 : 1;
  const urgent = width + 1;
  const last = urgent + 1;
  const controls = new Map();
  const queue = [], completions = [], frames = [], events = [], errors = [];
  const { react: R, scheduler, host, reconciler, root, sync, flush } = classHost({
    source, mode, hostMode: 'mutation', instrumentMain: false,
    onCaughtError(error) { errors.push(error.message); },
  });
  const h = R.createElement;
  let send, change, reply, submit, interrupt, reading = false;
  class Boundary extends R.Component {
    state = { failed: false };
    static getDerivedStateFromError() { return { failed: true }; }
    render() { return this.state.failed ? h('error') : this.props.children; }
  }
  function Results({ request }) {
    const [result, dispatch, pending] = R.useActionState(async (previous, id) => {
      events.push({kind: 'start', id, previous});
      const gate = Promise.withResolvers();
      controls.set(id, gate);
      try {
        const result = await gate.promise;
        events.push({kind: 'resolve', id, result});
        return result;
      } catch (error) {
        events.push({kind: 'reject', id, reason: error.message});
        throw error;
      }
    }, 0);
    const [preview, update] = R.useOptimistic(result, (_, value) => value);
    submit = () => R.startTransition(() => {
      update(request);
      dispatch(request);
      dispatch(request + 1);
    });
    return h('results', { result, preview, pending });
  }
  function App() {
    const [batch, push] = R.useReducer((previous, id) => {
      const ids = previous.ids.concat(id);
      if (id === urgent) return {ids, active: id, response: 0};
      return {ids, active: previous.active, response: previous.active === 1 ? 1 : 0};
    }, {ids: [], active: 1, response: 0});
    const [query, set] = R.useState({id: 1, label: 'a', received: 0});
    send = push;
    change = (offset, label) => set({id: batch.active + offset, label, received: 0});
    reply = id => set(current => id === current.id ? {...current, received: id} : current);
    scheduler.log('render');
    return h('search', { batch, query }, h(Boundary, null, h(Results, { request: query.id })));
  }
  host.setCommitObserver(stage => {
    if (stage === 'publish') {
      const [outer] = host.container.children;
      const { batch, query } = outer.props;
      if (!reading) {
        queue.push(batch.ids);
        completions.push([batch.active, batch.response]);
      } else {
        const [node] = outer.children;
        const result = node.props.result ?? 0;
        frames.push([query.id, query.received || result, node.props.preview ?? 0, query.label]);
        if (node.type === 'results' && controls.size) {
          events.push({kind: 'view', pending: node.props.pending, shown: result});
        }
      }
    }
    if (stage === interrupt) {
      interrupt = undefined;
      sync(() => send(urgent));
    }
  });
  sync(() => reconciler.updateContainer(h(App), root, null, null));
  flush();
  R.startTransition(() => { for (let id = 1; id <= width; id++) send(id); });
  host.drainMicrotasks();
  scheduler.unstable_flushNumberOfYields(1);
  assert.deepEqual(scheduler.unstable_clearLog(), ['render']);
  assert.deepEqual(queue, [[]]);
  if (arrival === 'before') sync(() => send(urgent));
  else interrupt = arrival === 'sealed' ? 'begin' : 'publish';
  flush();
  assert.equal(interrupt, undefined);

  // @ref LLP 0449#b3
  reading = true;
  const type = (offset, label) => { sync(() => change(offset, label)); flush(); };
  type(0, 'b');
  const query = policy === 'empty' ? '' : policy === 'return' ? 'a' : 'c';
  type(1, query);
  let replyAt;
  const stale = () => { replyAt = frames.length; sync(() => reply(1)); flush(); };
  if (early) stale();
  if (query) {
    submit();
    flush();
    if (policy === 'failed') controls.get(last).reject(new Error('error'));
    else controls.get(last).resolve(last);
    await setImmediate();
    flush();
    if (policy !== 'failed') {
      controls.get(last + 1).resolve(last);
      await setImmediate();
      flush();
    }
  }
  if (!early) stale();
  assert.deepEqual(errors, policy === 'failed' ? ['error'] : []);
  host.setCommitObserver(null);
  sync(() => reconciler.updateContainer(null, root, null, null));
  flush();
  return {arrival, policy, early, queue, completions, frames, events, replyAt};
}

const reports = [];
for (const linked of [false, true]) {
  const rows = [];
  for (const arrival of ['before','sealed','commit']) {
    for (const policy of ['new','return','empty','failed']) {
      for (const early of [false,true]) rows.push(await run(linked, arrival, policy, early));
    }
  }
  await checkQueueSearch(rows, linked);
  reports.push({linked, rows});
}
console.log(JSON.stringify(reports));
