import { readFileSync } from 'node:fs';

const only = (value, ...keys) => Object.keys(value).every(key => key === 'op' || keys.includes(key));

export function queueStep(step) {
  if (!step || typeof step !== 'object' || Array.isArray(step) || !Object.hasOwn(step, 'op')) {
    throw new Error('Invalid queue step');
  }
  const { op, id, priority, kind, group, unless, optional } = step;
  const label = Object.hasOwn(step, 'id') && Number.isSafeInteger(id);
  const lane = priority === 'sync' || priority === 'transition';
  if (op === 'update' && only(step, 'id', 'priority', 'kind', 'group') && label && Object.hasOwn(step, 'priority') && lane &&
      [undefined, 'append', 'identity', 'value'].includes(kind) &&
      [undefined, 'transition-a', 'transition-b'].includes(group)) return;
  if (op === 'adjust' && only(step, 'id', 'priority', 'unless') && label && (lane || priority === undefined) &&
      (unless === undefined || typeof unless === 'string')) return;
  if (op === 'yield' && only(step, 'optional') && (optional === undefined || typeof optional === 'boolean')) return;
  if (['drain', 'clear-adjustment', 'commit'].includes(op) && only(step)) return;
  throw new Error('Invalid queue step');
}

export function fixtureDriver(base, { drain }) {
  const fixtures = JSON.parse(readFileSync(new URL('./fixtures.json', base)));
  function drive(exchange, fixture) {
    return driveFixture(exchange, fixture, { drain });
  }
  return { fixtures, drive };
}

export async function driveFixture(exchange, fixture, { leaf, drain = false } = {}) {
  await exchange(leaf ? { op: 'leaf-mount', leaf } : { op: 'mount', fixture: fixture.id }, 'mounted');
  const step = value => exchange(leaf ? { op: 'leaf-step', step: value } : value, 'stepped');
  if (drain) await step({ op: 'drain' });
  for (const value of fixture.steps) await step(value);
}

export function flushWithMicrotasks(host, scheduler) {
  host.drainMicrotasks();
  scheduler.unstable_flushAllWithoutAsserting();
  host.drainMicrotasks();
}

export function withUpdatePriority(host, priority, run) {
  const previous = host.config.getCurrentUpdatePriority();
  host.config.setCurrentUpdatePriority(priority);
  try {
    run();
  } finally {
    host.config.setCurrentUpdatePriority(previous);
  }
}
