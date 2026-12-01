import { readFileSync } from 'node:fs';

export const fixtures = JSON.parse(readFileSync(new URL('./fixtures.json', import.meta.url)));

export async function drive(exchange, fixture) {
  await exchange({ op: 'mount', fixture: fixture.id }, 'mounted');
  await exchange({ op: 'drain' }, 'stepped');
  for (const step of fixture.steps) await exchange(step, 'stepped');
}

export function makeQueueFixture({ react, scheduler, reconciler, constants }, host, root, emit) {
  let setValue;
  let callCount = 0;
  const dispatch = (set, label, kind, event, fields) => {
    const id = ++callCount;
    emit(event, { id, label, ...fields });
    set(Object.assign(
      (previous) => kind === 'identity' ? previous : previous + label, { rtlaId: id },
    ));
  };

  function Tail() {
    return null;
  }

  function Queue({ adjustment }) {
    const [value, set] = react.useState('');
    setValue = set;
    if (adjustment && !value.includes(String(adjustment.id)) &&
        (!adjustment.unless || !value.includes(adjustment.unless))) {
      dispatch(set, adjustment.id, 'append', 'queue-adjustment');
    } else {
      scheduler.log(value);
    }
    return react.createElement('queue-value', { value }, react.createElement(Tail));
  }

  const render = (adjustment) => reconciler.updateContainer(
    react.createElement(Queue, { adjustment }), root, null, null,
  );
  const sync = (operation) => {
    const previous = host.config.getCurrentUpdatePriority();
    host.config.setCurrentUpdatePriority(constants.DiscreteEventPriority);
    try {
      operation();
    } finally {
      host.config.setCurrentUpdatePriority(previous);
    }
  };
  render();

  return {
    step({ op, id, priority, kind = 'append', unless }) {
      switch (op) {
        case 'update': {
          const update = () => dispatch(setValue, id, kind, 'queue-request', { priority, kind });
          if (priority === 'sync') sync(update);
          else react.startTransition(update);
          break;
        }
        case 'adjust': {
          const update = () => render({ id, unless });
          if (priority === 'transition') react.startTransition(update);
          else sync(update);
          break;
        }
        case 'clear-adjustment':
          sync(() => render());
          break;
        case 'yield':
          emit('queue-run');
          host.drainMicrotasks();
          scheduler.unstable_clearLog();
          scheduler.unstable_flushNumberOfYields(1);
          if (scheduler.unstable_clearLog().length !== 1) {
            throw new Error('Expected the queue to render before yielding');
          }
          emit('queue-yield');
          break;
        case 'drain':
          emit('queue-run');
          host.drainMicrotasks();
          scheduler.unstable_flushAllWithoutAsserting();
          host.drainMicrotasks();
          scheduler.unstable_clearLog();
          emit('queue-drain', { value: host.container.children[0].props.value });
          break;
        default:
          throw new Error(`Unknown queue fixture step: ${op}`);
      }
    },
  };
}
