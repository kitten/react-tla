import assert from 'node:assert/strict';
import {load, target} from './packages.mjs';

async function postTask() {
  const tasks = [], timers = [];
  let now = 100;
  globalThis.window = {performance: {now: () => now}, setTimeout: fn => timers.push(fn)};
  globalThis.TaskController = class {
    constructor({priority}) { this.signal = {priority, aborted: false}; }
    abort() { this.signal.aborted = true; }
  };
  globalThis.scheduler = {
    postTask(fn, options) {
      const ticket = Promise.withResolvers();
      tasks.push({fn, ...options, ticket, via: 'post'});
      return ticket.promise;
    },
  };
  if (target === 'yield') scheduler.yield = options => {
    const ticket = Promise.withResolvers();
    tasks.push({...options, ticket, via: 'yield'});
    return ticket.promise;
  };
  const S = load('scheduler/unstable_post_task'), traces = [];
  for (const priority of [1, 2, 3, 4, 5]) {
    const trace = [{state: {step: 0, priority, yielding: target === 'yield'}}];
    const calls = [];
    function callback(timeout) {
      assert.equal(timeout, false);
      calls.push(S.unstable_getCurrentPriorityLevel());
      assert.equal(S.unstable_shouldYield(), false);
      now += 5;
      assert.equal(S.unstable_shouldYield(), true);
      return () => calls.push(S.unstable_getCurrentPriorityLevel());
    }
    const node = S.unstable_scheduleCallback(priority, callback, {delay: 9});
    const first = tasks.shift();
    trace.push({state: {step: 1, host: first.signal.priority, delay: first.delay}});
    first.ticket.resolve(first.fn());
    assert.equal(S.unstable_getCurrentPriorityLevel(), 3);
    const next = tasks.shift();
    assert.equal(next.signal, first.signal);
    assert.equal(next.delay, undefined);
    trace.push({state: {step: 2, via: next.via, calls: [...calls]}});
    next.ticket.resolve(next.fn?.());
    await Promise.resolve();
    S.unstable_cancelCallback(node);
    trace.push({state: {step: 3, calls, aborted: first.signal.aborted}});
    traces.push(trace);
  }
  const node = S.unstable_scheduleCallback(3, () => assert.fail('cancelled'));
  S.unstable_cancelCallback(node);
  const cancelled = tasks.shift();
  assert.equal(cancelled.signal.aborted, true);
  cancelled.ticket.reject(new Error('aborted'));
  const failure = new Error('throw');
  S.unstable_scheduleCallback(2, () => { throw failure; });
  const task = tasks.shift();
  task.ticket.resolve(task.fn());
  assert.throws(timers.shift(), e => e === failure);
  assert.equal(tasks.length, 0);
  return {PostTask: traces};
}

async function native() {
  const bound = target === 'native';
  const trace = [{state: {step: 0, bound}}];
  const events = [];
  if (bound) globalThis.nativeRuntimeScheduler = {
    unstable_ImmediatePriority: 11, unstable_UserBlockingPriority: 12, unstable_NormalPriority: 13,
    unstable_LowPriority: 14, unstable_IdlePriority: 15,
    unstable_scheduleCallback(priority, callback) {
      const node = {callback, priority};
      events.push(node);
      return node;
    },
    unstable_cancelCallback(node) { node.callback = null; },
    unstable_getCurrentPriorityLevel() { return 13; },
    unstable_shouldYield() { return true; },
    unstable_now() { return 100; },
    unstable_requestPaint() { events.push('paint'); },
  };
  const S = load('scheduler/index.native');
  const priorities = ['Immediate', 'UserBlocking', 'Normal', 'Low', 'Idle'].map(key => S['unstable_' + key + 'Priority']);
  trace.push({state: {step: 1, priorities, current: S.unstable_getCurrentPriorityLevel()}});
  const done = Promise.withResolvers(), calls = [];
  const node = S.unstable_scheduleCallback(S.unstable_ImmediatePriority, () => calls.push('cancelled'));
  S.unstable_cancelCallback(node);
  S.unstable_scheduleCallback(S.unstable_NormalPriority, () => {calls.push('run'); done.resolve();});
  S.unstable_requestPaint();
  if (bound) {
    assert.equal(S.unstable_now(), 100);
    assert.equal(S.unstable_shouldYield(), true);
    assert.equal(events[0], node);
    assert.equal(events[0].callback, null);
    assert.equal(events[1].priority, 13);
    assert.equal(events[2], 'paint');
    events[1].callback();
  }
  await done.promise;
  let unsupported = 0;
  for (const key of ['next', 'runWithPriority', 'wrapCallback', 'forceFrameRate']) {
    assert.throws(() => S['unstable_' + key](), /Not implemented/);
    unsupported++;
  }
  trace.push({state: {step: 2, calls, unsupported}});
  return {NativeScheduler: [trace]};
}

function mock() {
  const S = load('scheduler/unstable_mock');
  const trace = [{state: {step: 0}}];
  const record = () => trace.push({state: {step: trace.length, log: S.unstable_clearLog(),
    time: S.unstable_now(), pending: S.unstable_hasPendingWork()}});
  S.reset();
  S.unstable_scheduleCallback(3, () => {
    S.log('one');
    return () => { S.log('paint'); S.unstable_requestPaint(); };
  });
  S.unstable_scheduleCallback(3, () => S.log('two'));
  S.unstable_scheduleCallback(1, () => S.log('expired'), {delay: 8});
  S.unstable_flushNumberOfYields(1);
  record();
  S.unstable_flushUntilNextPaint();
  record();
  S.unstable_setDisableYieldValue(true);
  S.log('hidden');
  S.unstable_advanceTime(12);
  S.unstable_setDisableYieldValue(false);
  S.unstable_flushExpired();
  record();
  S.unstable_advanceTime(8);
  S.unstable_flushExpired();
  record();
  assert.equal(S.unstable_flushAllWithoutAsserting(), true);
  assert.throws(() => S.unstable_flushAll(), /Log is not empty/);
  record();
  assert.equal(S.unstable_flushAllWithoutAsserting(), false);
  S.reset();
  S.unstable_flushAll();
  record();
  return {MockControls: [trace]};
}
const result = target === 'mock' ? mock()
  : ['native', 'fallback'].includes(target) ? await native() : await postTask();
process.stdout.write(JSON.stringify(result));
