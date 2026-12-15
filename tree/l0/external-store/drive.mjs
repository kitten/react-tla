import { flushWithMicrotasks } from '../../../harness/adapter/drive.mjs';
export const fixtures = [
  { id: 'subscription-lifecycle', steps: ['mount', 'notify', 'bump', 'replace', 'bump', 'unmount', 'bump'] },
  { id: 'notification-between-readers', steps: ['mount', 'slice', 'bump', 'flush'] },
  { id: 'silent-between-readers-r001', steps: ['mount', 'slice', 'silent', 'flush'] },
  { id: 'validate-new-readers', steps: ['slice', 'silent', 'flush'] },
  { id: 'repair-before-subscribe', steps: ['mount-gap'] },
].map(({ id, steps }) => ({ id, steps: steps.map(op => ({ op })) }));

export function makeExternalStoreFixture({ react, scheduler, reconciler }, host, root, emit) {
  let version = 0;
  let revision = 0;
  let subscription = 0;
  let gap = false;
  let sliced = false;
  let step;
  const listeners = new Set();
  emit.enableStoreProbes();
  const report = (op, fields) => emit('external-store', { step, op, payload: JSON.stringify(fields) });
  const getSnapshot = () => version;
  const subscribe = [0, 1].map(key => [0, 1].map(reader => callback => {
    const entry = { key, reader, callback };
    listeners.add(entry);
    report('subscribe', { key, reader });
    return () => {
      listeners.delete(entry);
      report('unsubscribe', { key, reader });
    };
  }));

  function Reader({ reader, subscription, revision }) {
    const value = react.useSyncExternalStore(subscribe[subscription][reader], getSnapshot);
    scheduler.log(reader);
    report('read', { reader, value, version, revision });
    return react.createElement('store-value', { value, revision });
  }

  function App() {
    react.useLayoutEffect(() => {
      if (gap) {
        gap = false;
        write(true);
      }
    }, []);
    return [0, 1].map(reader => react.createElement(Reader, {
      key: reader, reader, subscription, revision,
    }));
  }

  host.setCommitObserver(phase => {
    if (phase === 'publish') report('publish', {
      values: JSON.stringify(host.container.children.map(child => child.props.value)),
      version,
    });
  });

  function write(notify, change = true) {
    if (change) version++;
    report('write', { version, notify: +notify });
    if (notify) for (const { reader, key, callback } of listeners) {
      report('notify', { reader, key, version });
      callback();
    }
  }

  function flush() {
    flushWithMicrotasks(host, scheduler);
    scheduler.unstable_clearLog();
  }

  const update = element => reconciler.updateContainer(element, root, null, null);
  const render = () => update(react.createElement(App));

  return {
    step({ op }) {
      step = op;
      switch (op) {
        case 'mount-gap': gap = true; render(); flush(); break;
        case 'mount': render(); flush(); break;
        case 'replace': subscription++; render(); flush(); break;
        case 'unmount': update(null); flush(); break;
        case 'notify': write(true, false); flush(); break;
        case 'bump': write(true); if (!sliced) flush(); break;
        case 'silent': write(false); break;
        case 'flush': flush(); sliced = false; break;
        case 'slice':
          revision++;
          react.startTransition(render);
          host.drainMicrotasks();
          scheduler.unstable_flushNumberOfYields(1);
          if (scheduler.unstable_clearLog().join() !== '0') throw new Error('Expected a slice after reader 0');
          sliced = true;
          break;
        default: throw new Error(`Unknown external-store step ${op}`);
      }
    },
  };
}
