import { readFileSync } from 'node:fs';

export const fixtures = JSON.parse(readFileSync(new URL('./fixtures.json', import.meta.url)));

export async function drive(exchange, fixture) {
  await exchange({ op: 'mount', fixture: fixture.id }, 'mounted');
  await exchange({ op: 'drain' }, 'stepped');
  for (const step of fixture.steps) await exchange(step, 'stepped');
}

export function makeScheduleFixture({ react, scheduler, reconciler, constants }, host, root, emit) {
  const containers = { r1: host.container, r2: { children: [] } };
  const roots = {
    r1: root,
    r2: reconciler.createContainer(
      containers.r2, constants.ConcurrentRoot, null, false, null, '',
      () => {}, () => {}, () => {}, () => {}, null,
    ),
  };
  const setters = {};

  function Value({ id, text }) {
    scheduler.log(`${id}:${text}`);
    return react.createElement('schedule-value', { id, text });
  }

  function Parent({ id, text }) {
    scheduler.log(`${id}:parent`);
    return react.createElement(Value, { id, text });
  }

  function Screen({ id }) {
    const [text, setText] = react.useState('');
    setters[id] = setText;
    return react.createElement(Parent, { id, text });
  }

  const mount = (id) => reconciler.updateContainer(
    react.createElement(Screen, { id }), roots[id], null, null,
  );
  mount('r1');
  mount('r2');

  const view = (op, id) => {
    const pending = scheduler.unstable_hasPendingWork();
    const log = scheduler.unstable_clearLog();
    emit('schedule-view', { op, root: id ?? 'r1', pending: pending ? 1 : 0, log: log.join('|') });
    return { pending, log };
  };

  const withPriority = (priority, run) => {
    const previous = host.config.getCurrentUpdatePriority();
    host.config.setCurrentUpdatePriority(priority);
    try {
      run();
    } finally {
      host.config.setCurrentUpdatePriority(previous);
    }
  };

  return {
    step({ op, root = 'r1', lane = 'sync' }) {
      if (!setters[root] && op !== 'drain') {
        host.drainMicrotasks();
        scheduler.unstable_flushAllWithoutAsserting();
        host.drainMicrotasks();
        scheduler.unstable_clearLog();
      }
      switch (op) {
        case 'drain':
          host.drainMicrotasks();
          scheduler.unstable_flushAllWithoutAsserting();
          host.drainMicrotasks();
          scheduler.unstable_clearLog();
          break;
        case 'update':
          if (lane === 'sync') withPriority(constants.DiscreteEventPriority, () => setters[root](root));
          else if (lane === 'blocking') withPriority(constants.ContinuousEventPriority, () => setters[root]('blocking'));
          else react.startTransition(() => setters[root](root));
          break;
        case 'microtask':
          host.drainMicrotasks();
          view(op, root);
          break;
        case 'yield':
          host.drainMicrotasks();
          scheduler.unstable_clearLog();
          scheduler.unstable_flushNumberOfYields(1);
          view(op, root);
          break;
        case 'resume':
          scheduler.unstable_flushNumberOfYields(1);
          view(op, root);
          break;
        case 'preempt':
          withPriority(constants.ContinuousEventPriority, () => setters.r1('preempt'));
          host.drainMicrotasks();
          view(op, 'r1');
          break;
        default:
          throw new Error(`Unknown schedule fixture step: ${op}`);
      }
    },
  };
}
