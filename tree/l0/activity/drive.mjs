import { flushWithMicrotasks } from '../../../harness/adapter/drive.mjs';
export const fixtures = Object.entries({
  lifecycle: ['visible', 'increment', 'hide', 'hidden-increment', 'reveal'],
  prerender: ['hidden-mount', 'drain-hidden', 'reveal'],
  nested: ['nested-hidden', 'drain-hidden', 'outer-reveal', 'inner-reveal', 'outer-hide', 'inner-hide', 'outer-reveal-again'],
  'paired-reveal': ['hidden-mount', 'drain-hidden', 'ordinary-pair', 'transition-pair', 'urgent-reveal', 'drain-visible'],
}).map(([id, ops]) => ({ id, steps: ops.map(op => ({ id, op })) }));

export function makeActivityFixture({ react, scheduler, reconciler }, host, root, emit) {
  const h = react.createElement;
  let childUpdate, outsideUpdate, step;
  let outer = 'visible', inner = 'visible';
  const log = (op, value) => emit('activity', { step, op, payload: JSON.stringify(value) });
  function Child() {
    const [state, set] = react.useState(0);
    childUpdate = set;
    react.useLayoutEffect(() => {
      log('layout', 'setup');
      return () => log('layout', 'cleanup');
    }, []);
    react.useEffect(() => {
      log('passive', 'setup');
      return () => log('passive', 'cleanup');
    }, []);
    log('render', state);
    return h('inside', { state });
  }
  function Outside() {
    const [state, set] = react.useState(0);
    outsideUpdate = set;
    return h('outside', { state });
  }
  const snapshot = () => {
    const child = host.container.children.find(node => node.type === 'inside');
    return {
      shown: !!child && !child.hidden,
      inside: child?.props.state ?? null,
      outside: host.container.children.find(node => node.type === 'outside')?.props.state ?? null,
    };
  };
  host.setCommitObserver(phase => {
    if (phase === 'publish') log('publish', snapshot());
  });
  function drain() {
    flushWithMicrotasks(host, scheduler);
  }
  const sync = callback => reconciler.flushSyncFromReconciler(callback);
  const tree = id => h(react.Fragment, null, h(Outside),
    h(react.Activity, { mode: outer }, id === 'nested'
      ? h(react.Activity, { mode: inner }, h(Child)) : h(Child)));
  const mount = id => sync(() => reconciler.updateContainer(tree(id), root, null, null));
  return {
    step({ id, op }) {
      step = op;
      log('begin', op);
      switch (op) {
        case 'visible': mount(id); drain(); break;
        case 'increment': sync(() => childUpdate(n => n + 3)); drain(); break;
        case 'hide': outer = 'hidden'; mount(id); drain(); break;
        case 'hidden-increment': childUpdate(n => n + 5); drain(); break;
        case 'hidden-mount': outer = 'hidden'; mount(id); break;
        case 'nested-hidden': outer = inner = 'hidden'; mount(id); break;
        case 'drain-hidden':
        case 'drain-visible': drain(); break;
        case 'reveal':
        case 'outer-reveal':
        case 'outer-reveal-again': outer = 'visible'; mount(id); drain(); break;
        case 'inner-reveal': inner = 'visible'; mount(id); drain(); break;
        case 'outer-hide': outer = 'hidden'; mount(id); drain(); break;
        case 'inner-hide': inner = 'hidden'; mount(id); drain(); break;
        case 'ordinary-pair':
          outsideUpdate(1);
          childUpdate(1);
          host.drainMicrotasks();
          scheduler.unstable_flushUntilNextPaint();
          break;
        case 'transition-pair':
          react.startTransition(() => { outsideUpdate(2); childUpdate(2); });
          break;
        case 'urgent-reveal': outer = 'visible'; mount(id); break;
        default: throw new Error(`Unknown Activity step ${op}`);
      }
      log('view', snapshot());
    },
  };
}
