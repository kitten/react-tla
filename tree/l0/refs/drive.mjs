import { readFileSync } from 'node:fs';

export const fixtures = JSON.parse(readFileSync(new URL('./fixtures.json', import.meta.url)));

export async function drive(exchange, fixture) {
  await exchange({ op: 'mount', fixture: fixture.id }, 'mounted');
  for (const step of fixture.steps) await exchange(step, 'stepped');
}

export function makeRefsFixture({ react, scheduler, reconciler }, host, root, emit) {
  let show = false;
  let attached = false;
  let kind = 'none';
  let handle = 'h1';
  let objectRef = react.createRef();
  let callbackRef = null;
  let current = null;
  let currentHandle = null;
  let registered = 0;
  let ran = 0;

  const imperativeRef = (value) => {
    if (value == null) {
      ran += 1;
      currentHandle = null;
      return undefined;
    }
    registered += 1;
    currentHandle = value;
    return () => {
      ran += 1;
      currentHandle = null;
    };
  };

  function RefHost(props) {
    react.useImperativeHandle(
      props.kind === 'imperative' ? props.imperativeRef : null,
      () => props.handle,
      [props.kind, props.handle],
    );
    const hostRef = props.kind === 'object' ? props.objectRef
      : props.kind === 'callback' ? props.callbackRef
      : null;
    return react.createElement('ref-host', { ref: hostRef });
  }

  const makeCallback = () => (instance) => {
    if (currentHandle != null || current != null) throw new Error('Callback attached before previous cleanup');
    registered += 1;
    current = instance;
    return () => {
      ran += 1;
      current = null;
    };
  };

  const flush = () => {
    host.drainMicrotasks();
    scheduler.unstable_flushAllWithoutAsserting();
    host.drainMicrotasks();
  };

  const render = () => {
    const element = show
      ? react.createElement(RefHost, { kind, handle, objectRef, callbackRef, imperativeRef })
      : null;
    reconciler.updateContainer(element, root, null, null);
    flush();
  };

  const heldNow = () => {
    if (!attached || kind === 'none') return 'clear';
    if (kind === 'imperative') return currentHandle ?? 'clear';
    const value = kind === 'object' ? objectRef.current : current;
    return value ? 'instance' : 'clear';
  };

  const snapshot = (step) => {
    const saw = {
      attached,
      kind,
      held: heldNow(),
      cleanup: registered !== ran,
      registered,
      ran,
    };
    emit('ref-commit', saw);
    for (const name of ['attached', 'kind', 'held', 'cleanup', 'registered', 'ran']) {
      if (step[name] !== undefined && step[name] !== saw[name]) {
        throw new Error(`${step.op} ${name}: saw ${saw[name]}`);
      }
    }
  };

  return {
    step(step) {
      if (step.op === 'mount') {
        if (attached) throw new Error('Mount while the instance is attached');
        kind = step.kind;
        handle = 'h1';
        if (kind === 'object') objectRef = react.createRef();
        if (kind === 'callback') callbackRef = makeCallback();
        show = true;
        attached = true;
        render();
        snapshot(step);
        return;
      }
      if (step.op === 'unmount') {
        show = false;
        render();
        attached = false;
        if (objectRef.current != null || current != null || currentHandle != null) throw new Error('Ref points at a detached instance');
        kind = 'none';
        snapshot(step);
        return;
      }
      if (step.op === 'retarget') {
        if (!attached || step.kind === 'imperative') throw new Error('Retarget requires an attached instance and a host mode');
        const oldKind = kind;
        const oldObjectRef = objectRef;
        kind = step.kind;
        if (kind === 'object') objectRef = react.createRef();
        if (kind === 'callback') callbackRef = makeCallback();
        render();
        if ((oldKind === 'object' && oldObjectRef.current != null) ||
            (oldKind === 'imperative' && currentHandle != null) ||
            (oldKind === 'callback' && kind !== 'callback' && current != null)) {
          throw new Error('Retarget left the previous ref set');
        }
        snapshot(step);
        return;
      }
      if (step.op === 'replaceHandle') {
        if (!attached) throw new Error('Handle update requires an attached instance');
        handle = step.handle;
        render();
        snapshot(step);
        return;
      }
      throw new Error(`Unknown refs fixture step: ${step.op}`);
    },
  };
}
