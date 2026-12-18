import assert from 'node:assert/strict';
import { classHost } from '../../../harness/adapter/class-host.mjs';
import { checkService } from './service-replay.mjs';

const [source, mode] = process.argv.slice(2);
assert.ok(['main', 'release'].includes(source) && ['development', 'production'].includes(mode));
assert.equal(process.env.NODE_ENV, mode);
const build = () => classHost({source, mode, hostMode: 'mutation', instrumentMain: false});

// @ref LLP 0456#b2
function interrupt(stage, width) {
  const {react: R, reconciler, root, scheduler, host, sync, flush} = build();
  const submitted = [], commits = [];
  let dispatch, interruptAt, attempt = 0;
  function Counter() {
    const [ids, send] = R.useReducer((prev, id) => prev.concat(id), []);
    dispatch = send;
    const cut = submitted.length + 1;
    const owner = attempt++;
    scheduler.log(ids);
    return R.createElement('view', {owner, cut, ids}, R.createElement('tail'));
  }
  function submit() {
    const id = submitted.length + 1;
    submitted.push(id);
    dispatch(id);
  }
  host.setCommitObserver(point => {
    if (point === 'publish') {
      const {owner, cut, ids} = host.container.children[0].props;
      commits.push({owner, cut, ids});
    }
    if (interruptAt === point) {
      interruptAt = undefined;
      sync(submit);
    }
  });
  sync(() => reconciler.updateContainer(R.createElement(Counter), root, null, null));
  flush();
  assert.deepEqual(commits.shift(), {owner: 0, cut: 1, ids: []});
  R.startTransition(() => { for (let i = 0; i < width; ++i) submit(); });
  host.drainMicrotasks();
  scheduler.unstable_flushNumberOfYields(1);
  assert.deepEqual(commits, []);
  const reads = scheduler.unstable_clearLog();
  assert.equal(reads.length, 1);
  if (stage === 'paused') sync(submit);
  else interruptAt = stage === 'sealed' ? 'begin' : 'publish';
  flush();
  assert.equal(interruptAt, undefined);
  return {stage, submitted, read: reads[0], commits};
}

// @ref LLP 0456#b3
function tasks(delayed) {
  const {scheduler: s} = build();
  s.reset();
  s.unstable_advanceTime(10);
  const tasks = [], starts = [];
  function schedule(priority, delay, repeat = false) {
    const order = tasks.length + 1;
    function snapshot() {
      return {id: task.id, order, start: task.startTime, expiration: task.expirationTime};
    }
    function run(expired) {
      starts.push({task: snapshot(), now: s.unstable_now(), expired});
      s.log(order);
      if (repeat) {
        repeat = false;
        return run;
      }
    }
    const task = s.unstable_scheduleCallback(priority, run, {delay});
    tasks.push(snapshot());
    return task;
  }
  const cancel = schedule(s.unstable_ImmediatePriority, 0);
  schedule(s.unstable_NormalPriority, 0, true);
  schedule(s.unstable_NormalPriority, 0);
  schedule(s.unstable_UserBlockingPriority, delayed ? 5 : 0);
  s.unstable_cancelCallback(cancel);
  s.unstable_flushNumberOfYields(1);
  assert.equal(starts.length, 1);
  s.unstable_advanceTime(5000);
  s.unstable_flushExpired();
  assert.equal(starts.length, 4);
  s.unstable_flushAllWithoutAsserting();
  s.unstable_clearLog();
  return {delayed, tasks, starts};
}

// @ref LLP 0456#b3
function twoRoots(kind) {
  const {react: R, reconciler, constants, root, host, sync, flush} = build();
  const raise = error => { throw error; };
  const other = reconciler.createContainer({children: []}, constants.ConcurrentRoot,
    null, false, null, '', raise, raise, raise, () => {}, null);
  const setters = new Map(), turns = [];
  function Screen({id}) {
    const [value, set] = R.useState('');
    setters.set(id, set);
    R.useLayoutEffect(() => { if (value) turns.push(id); }, [id, value]);
    return R.createElement('view', {value});
  }
  sync(() => [root, other].forEach((target, i) => {
    reconciler.updateContainer(R.createElement(Screen, {id: i + 1}), target, null, null);
  }));
  flush();
  function send(id, urgent) {
    const run = urgent ? sync : R.startTransition;
    run(() => setters.get(id)(v => v + (urgent ? 's' : 'd')));
  }
  send(2, kind === 'sync');
  send(1, kind === 'sync' || kind === 'mixed');
  host.drainMicrotasks();
  if (kind === 'replace') {
    send(2, true);
    host.drainMicrotasks();
  }
  const boundary = turns.length;
  flush();
  return {kind, boundary, turns};
}

const queues = [1, 2].flatMap(n => ['paused', 'sealed', 'commit'].map(stage => interrupt(stage, n)));
const roots = ['sync', 'mixed', 'tied', 'replace'].map(twoRoots);
const report = {queues, roots, schedules: [tasks(false), tasks(true)]};
await checkService(report);
console.log(JSON.stringify(report));
