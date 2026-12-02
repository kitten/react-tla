import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const fixtures = JSON.parse(readFileSync(new URL('./fixtures.json', import.meta.url), 'utf8'));

const require = createRequire(fileURLToPath(new URL('../../../harness/package.json', import.meta.url)));

const priorityLevel = {
  immediate: 'unstable_ImmediatePriority',
  'user-blocking': 'unstable_UserBlockingPriority',
  normal: 'unstable_NormalPriority',
  low: 'unstable_LowPriority',
  idle: 'unstable_IdlePriority',
};

export function replay(fixture, scheduler = require('scheduler/unstable_mock')) {
  return replaySegments(fixture, scheduler).flat();
}

export function replaySegments(fixture, scheduler = require('scheduler/unstable_mock')) {
  scheduler.reset();
  const tasks = new Map();
  const log = [];
  const callback = (id, continuation, during) => {
    let continued = false;
    let nested = false;
    const run = () => {
      scheduler.log(id);
      if (during && !nested) {
        nested = true;
        const nestedTask = scheduler.unstable_scheduleCallback(
          scheduler[priorityLevel[during.priority]],
          callback(during.id, during.continuation),
          during.delay ? { delay: during.delay } : undefined,
        );
        tasks.set(during.id, nestedTask);
      }
      if (!continuation || continued) return undefined;
      continued = true;
      return run;
    };
    return run;
  };
  for (const step of fixture.steps) {
    if (step.op === 'schedule') {
      const task = scheduler.unstable_scheduleCallback(
        scheduler[priorityLevel[step.priority]],
        callback(step.id, step.continuation, step.during),
        step.delay ? { delay: step.delay } : undefined,
      );
      tasks.set(step.id, task);
    } else if (step.op === 'cancel') {
      scheduler.unstable_cancelCallback(tasks.get(step.id));
    } else if (step.op === 'advance') {
      scheduler.unstable_advanceTime(step.by);
    } else if (step.op === 'yield') {
      scheduler.unstable_flushNumberOfYields(1);
    } else if (step.op === 'yield-now') {
      scheduler.unstable_flushNumberOfYields(0);
    } else if (step.op === 'flush') {
      scheduler.unstable_flushAllWithoutAsserting();
    } else {
      throw new Error(`Unknown scheduler fixture step: ${step.op}`);
    }
    if (step.expect || step.collect) {
      const segment = scheduler.unstable_clearLog();
      if (step.expect && segment.join() !== step.expect.join()) {
        throw new Error(`${fixture.id} ${step.op}: saw ${segment.join(',')}`);
      }
      log.push(segment);
    }
  }
  return log;
}
