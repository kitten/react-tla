import { readFileSync } from 'node:fs';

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
