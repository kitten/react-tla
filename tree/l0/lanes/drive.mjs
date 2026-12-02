import { readFileSync } from 'node:fs';

export const fixtures = JSON.parse(readFileSync(new URL('./fixtures.json', import.meta.url)));

const TRANSITION_POSITIONS = 10;
const TRANSITION_SHIFT = 8;
const EXPIRATION_MS = 5000;

// React's transition counter is process-global and survives each new root.
let transitionCursor = 0;

export async function drive(exchange, fixture) {
  await exchange({ op: 'mount', fixture: fixture.id }, 'mounted');
  await exchange({ op: 'drain' }, 'stepped');
  for (const step of fixture.steps) await exchange(step, 'stepped');
}

export function makeLaneFixture({ react, scheduler, reconciler, constants }, host, root, emit) {
  let setValue;
  let suspender = null;
  let resolveSuspender = () => {};
  const raise = () => {};

  function LaneApp() {
    const [value, set] = react.useState(0);
    setValue = set;
    react.useLayoutEffect(() => { scheduler.log('lane'); });
    if (suspender) throw suspender;
    return react.createElement('lane-value', { value: String(value) });
  }

  const render = () => reconciler.updateContainer(react.createElement(LaneApp), root, null, null);
  render();

  const snapshot = () => ({
    pending: root.pendingLanes,
    suspended: root.suspendedLanes,
    pinged: root.pingedLanes,
    expired: root.expiredLanes,
    entangled: root.entangledLanes,
  });
  const claimedLane = (before) => root.pendingLanes & ~before;
  const sync = (operation) => {
    const previous = host.config.getCurrentUpdatePriority();
    host.config.setCurrentUpdatePriority(constants.DiscreteEventPriority);
    try {
      operation();
    } finally {
      host.config.setCurrentUpdatePriority(previous);
    }
  };
  const transitionPosition = (lane) => {
    const position = Math.log2(lane) - TRANSITION_SHIFT;
    if (!Number.isInteger(position) || position < 0 || position >= TRANSITION_POSITIONS) {
      throw new Error(`Unexpected transition counter lane: ${lane}`);
    }
    return position;
  };
  const noteTransition = (lane) => {
    transitionCursor = (transitionPosition(lane) + 1) % TRANSITION_POSITIONS;
  };
  const transition = () => {
    const before = root.pendingLanes;
    react.startTransition(() => setValue((value) => value + 1));
    const lane = claimedLane(before);
    if (lane) noteTransition(lane & -lane);
    return lane;
  };

  function seek(position) {
    if (!Number.isInteger(position) || position < 0 || position >= TRANSITION_POSITIONS) {
      throw new Error(`Unexpected transition counter position: ${position}`);
    }
    // Already the next claim: claiming again would leave the following lane.
    if (transitionCursor === position) return;
    const side = reconciler.createContainer(
      { children: [] }, constants.ConcurrentRoot, null, false, null, '', raise, raise, raise, () => {}, null,
    );
    const advance = () => {
      let lane;
      react.startTransition(() => { lane = reconciler.updateContainer(null, side, null, null); });
      host.drainMicrotasks();
      noteTransition(lane);
    };
    for (let guard = 0; transitionCursor !== position; guard += 1) {
      if (guard >= TRANSITION_POSITIONS) throw new Error('Transition counter did not reach the requested position');
      advance();
    }
    const probe = globalThis.__rtlaProbe;
    globalThis.__rtlaProbe = undefined;
    try {
      scheduler.unstable_flushAllWithoutAsserting();
      host.drainMicrotasks();
    } finally {
      globalThis.__rtlaProbe = probe;
    }
  }

  return {
    async step({ op, position }) {
      switch (op) {
        case 'seek':
          emit('lane-seek', { position });
          seek(position);
          break;
        case 'transition': {
          const lane = transition();
          host.drainMicrotasks();
          emit('lane-claim', { lane, kind: 'transition', ...snapshot() });
          break;
        }
        case 'sync': {
          const before = root.pendingLanes;
          sync(() => setValue((value) => value + 1));
          emit('lane-claim', { lane: claimedLane(before), kind: 'sync', ...snapshot() });
          break;
        }
        case 'suspend': {
          suspender = new Promise((resolve) => { resolveSuspender = resolve; });
          const lane = transition();
          host.drainMicrotasks();
          scheduler.unstable_flushUntilNextPaint();
          emit('lane-claim', { lane, kind: 'transition', ...snapshot() });
          emit('lane-suspended', snapshot());
          break;
        }
        case 'ping':
          resolveSuspender();
          suspender = null;
          await Promise.resolve();
          await Promise.resolve();
          host.drainMicrotasks();
          emit('lane-pinged', snapshot());
          break;
        case 'arm-expiration':
          host.drainMicrotasks();
          scheduler.unstable_advanceTime(EXPIRATION_MS);
          emit('lane-clock', { advanced: EXPIRATION_MS, ...snapshot() });
          break;
        case 'render': {
          const before = snapshot();
          scheduler.unstable_flushAllWithoutAsserting();
          host.drainMicrotasks();
          emit('lane-render', { before: before.pending, ...snapshot() });
          break;
        }
        case 'render-one': {
          const before = snapshot();
          scheduler.unstable_clearLog();
          host.drainMicrotasks();
          scheduler.unstable_flushNumberOfYields(1);
          host.drainMicrotasks();
          emit('lane-render', { before: before.pending, ...snapshot() });
          break;
        }
        case 'drain':
          host.drainMicrotasks();
          scheduler.unstable_flushAllWithoutAsserting();
          host.drainMicrotasks();
          emit('lane-drain', snapshot());
          break;
        default:
          throw new Error(`Unknown lane fixture step: ${op}`);
      }
    },
  };
}
