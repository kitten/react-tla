import { flushWithMicrotasks } from '../../../harness/adapter/drive.mjs';
const step = (id, kind, dep) => ({ id, kind, dep });
const remove = step('clear', 'none', 0);
export const fixtures = [
  { id: 'object-lifetime', steps: [step('a', 'object', 0), step('a', 'object', 1), step('a', 'object', 1), remove] },
  { id: 'callback-lifetime', steps: [step('a', 'callback', 0), step('a', 'callback', 1), step('a', 'callback', 1), remove] },
  { id: 'replace-callback', steps: [step('a', 'callback', 0), step('b', 'callback', 1), remove] },
  { id: 'replace-object', steps: [step('a', 'object', 0), step('b', 'callback', 0), step('a', 'object', 1), remove] },
];

export function makeEffectsRefsFixture({ react, scheduler, reconciler }, host, root, emit) {
  let log;
  const objects = new Map();
  const callbacks = new Map();
  const children = new Map();
  const live = () => host.container.children[0] ?? null;
  const idOf = instance => instance?.props.id ?? 'clear';
  const sample = () => {
    const held = [...Array.from(objects.values(), ref => ref.current), ...callbacks.values()].filter(Boolean);
    return { live: idOf(live()), held: !held.length ? 'clear'
      : held.length === 1 && held[0] === live() ? idOf(held[0]) : 'stale' };
  };
  const record = (op, value) => log.push({ op, ...sample(), value });

  function child(id, kind) {
    const key = id + ':' + kind;
    if (!children.has(key)) {
      const ref = kind === 'object' ? react.createRef() : instance => {
        if (instance === null) {
          callbacks.delete(key);
          record('unexpected-null', id);
          return;
        }
        if (callbacks.has(key)) record('duplicate-attach', id);
        callbacks.set(key, instance);
        record('attach', idOf(instance));
        return () => {
          callbacks.delete(key);
          record('detach', idOf(instance));
        };
      };
      if (kind === 'object') objects.set(key, ref);
      // Cache the element, so a dependency-only update does not clone the
      // host instance in persistence mode.
      children.set(key, react.createElement('effects-refs-child', { key, id, ref }));
    }
    return children.get(key);
  }

  function Owner({ id, kind, dep }) {
    react.useLayoutEffect(() => {
      record('layout-setup', dep);
      return () => record('layout-clean', dep);
    }, [dep]);
    react.useEffect(() => {
      record('passive-setup', dep);
      return () => record('passive-clean', dep);
    }, [dep]);
    return child(id, kind);
  }

  host.setCommitObserver(op => record(op, 0));
  return {
    step(input) {
      log = [];
      reconciler.flushSyncFromReconciler(() => reconciler.updateContainer(
        input.id === 'clear' ? null : react.createElement(Owner, input), root, null, null));
      flushWithMicrotasks(host, scheduler);
      record('end', 0);
      emit('effects-refs', { payload: JSON.stringify(log) });
    },
  };
}
