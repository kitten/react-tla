import { flushWithMicrotasks } from '../../../harness/adapter/drive.mjs';
export const fixtures = Object.entries({
  'insert-at-each-position': ['b', 'ab', 'acb', 'acbd'],
  'rotate-and-reverse': ['abcd', 'bcda', 'adcb', 'bcda'],
  'delete-and-reintroduce': ['abcd', 'bd', 'b', 'abcd', '', 'db'],
  'replace-kind-under-same-key': ['abc', 'aBc', 'cAb', 'cab'],
  'mixed-edit': ['abcd', 'dcxe', 'edCx', 'edCx'],
}).map(([id, lists]) => ({
  id, steps: lists.map(list => ({
    requested: [...list].map(key => [key.toLowerCase(), key === key.toLowerCase() ? 'A' : 'B']),
  })),
}));

export function makeChildReconcileFixture({ react, scheduler, reconciler }, host, root, emit) {
  let step = 0;
  let nextLifetime = 0;
  const log = (op, value) => emit('child-reconcile', { step, op, payload: JSON.stringify(value) });
  const snapshot = () => host.container.children.map(({ props }) => [props.description, props.lifetime]);

  function useChild({ description }) {
    const [lifetime] = react.useState(() => ++nextLifetime);
    react.useLayoutEffect(() => {
      log('start', lifetime);
      return () => log('end', lifetime);
    }, [lifetime]);
    return react.createElement('item', { description, lifetime });
  }
  function Child(props) { return useChild(props); }
  function Other(props) { return useChild(props); }
  function List({ requested }) {
    return requested.map(description => react.createElement(
      description[1] === 'A' ? Child : Other,
      { key: description[0], description, rtlaChild: true },
    ));
  }
  host.setCommitObserver(phase => {
    if (phase === 'publish') log('publish', snapshot());
  });
  return {
    step({ requested }) {
      log('before', snapshot());
      reconciler.flushSyncFromReconciler(() =>
        reconciler.updateContainer(react.createElement(List, { requested }), root, null, null));
      flushWithMicrotasks(host, scheduler);
      log('settled', snapshot());
      step++;
    },
  };
}
