import { flushWithMicrotasks } from '../../../harness/adapter/drive.mjs';
import { setImmediate } from 'node:timers/promises';

export const fixtures = [
  ['first-mount', ['wait-a', 'idle', 'settle-a']],
  ['hide-and-reveal', ['show', 'wait-a', 'idle', 'settle-a']],
  ['retry-suspends-again', ['wait-both', 'settle-a', 'idle', 'settle-b']],
].map(([id, ops]) => ({ id, steps: ops.map(op => ({ op })) }));

export function makeSuspenseFixture({ react, scheduler, reconciler }, host, root, emit) {
  const h = react.createElement;
  let step;
  let nextIdentity = 0;
  const report = (op, payload) => emit('suspense', { step, op, payload: JSON.stringify(payload) });
  const snapshot = () => host.container.children.map(({ type, props, hidden }) =>
    [type, props.identity ?? null, Boolean(hidden)]);
  const resources = Object.fromEntries(['a', 'b'].map(id => [id, {
    ready: false,
    listeners: [],
    rtlaSuspense: id,
    then(resolve) {
      report('listen', { id });
      if (this.ready) resolve();
      else this.listeners.push(resolve);
    },
  }]));

  function Primary({ needs }) {
    const [identity] = react.useState(() => ++nextIdentity);
    react.useLayoutEffect(() => {
      report('setup', { identity });
      return () => report('cleanup', { identity });
    }, [identity]);
    const waiting = needs.find(id => !resources[id].ready);
    report('attempt', { identity, waiting: waiting ?? null });
    if (waiting) throw resources[waiting];
    return h('primary', { identity });
  }

  host.setCommitObserver(phase => {
    if (phase === 'publish') report('publish', snapshot());
  });
  function flush() {
    flushWithMicrotasks(host, scheduler);
  }
  function render(needs) {
    reconciler.updateContainer(
      h(react.Suspense, { fallback: h('fallback') }, h(Primary, { needs })), root, null, null,
    );
  }
  function update(needs) {
    reconciler.flushSyncFromReconciler(() => render(needs));
    flush();
  }
  return {
    async step({ op }) {
      step = op;
      emit.setSuspenseStep(op);
      switch (op) {
        case 'show': update([]); break;
        case 'wait-a': update(['a']); break;
        case 'wait-both': update(['a', 'b']); break;
        case 'settle-a':
        case 'settle-b': {
          const id = op.at(-1);
          const resource = resources[id];
          scheduler.unstable_advanceTime(1000);
          resource.ready = true;
          report('settle', { id });
          for (const resolve of resource.listeners.splice(0)) resolve();
          report('after-notify', snapshot());
          // The pin routes custom thenable reactions through native promise jobs.
          await setImmediate();
          flush();
          break;
        }
        case 'idle': flush(); break;
        default: throw new Error(`Unknown Suspense step ${op}`);
      }
      report('view', snapshot());
    },
  };
}
