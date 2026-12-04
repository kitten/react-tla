import { makeReconcilerFixture } from '../tree/l2/reconciler/drive.mjs';
import { makeChildReconcileFixture } from '../tree/l0/child-reconcile/drive.mjs';
import { makeStarvationFixture } from '../tree/l1/lanes-scheduler-work-loop/drive.mjs';
import { makeContextPropagationFixture } from '../tree/l1/context-propagation/drive.mjs';
import { makeSuspenseTransitionsFixture } from '../tree/l1/suspense-transitions/drive.mjs';
import { makeEffectsRefsFixture } from '../tree/l1/effects-refs/drive.mjs';
import { createInterface } from 'node:readline';
import { flushEventLogger } from '2g';
import { loadReact } from './load-react.mjs';
import { makeHost } from './host.mjs';
import { fixtures, makeQueueFixture } from '../tree/l0/update-queue/drive.mjs';
import { makeLaneFixture } from '../tree/l0/lanes/drive.mjs';
import { makeScheduleFixture } from '../tree/l0/root-schedule/drive.mjs';
import { makeContextFixture } from '../tree/l0/context/drive.mjs';
import { makeRenderFixture } from '../tree/l0/render-phase/drive.mjs';
import { makeCommitFixture } from '../tree/l0/commit-phase/drive.mjs';
import { makeEffectsFixture } from '../tree/l0/effects/drive.mjs';
import { makeSuspenseFixture } from '../tree/l0/suspense/drive.mjs';
import { makeTransitionsFixture } from '../tree/l0/transitions/drive.mjs';
import { makeStrictModeFixture } from '../tree/l0/strict-mode/drive.mjs';
import { makeErrorBoundariesFixture } from '../tree/l0/error-boundaries/drive.mjs';
import { makeActivityFixture } from '../tree/l0/activity/drive.mjs';
import { makeExternalStoreFixture } from '../tree/l0/external-store/drive.mjs';
import { makeRefsFixture } from '../tree/l0/refs/drive.mjs';
import { makeTransitionCounter, transitionPositions } from './transition-counter.mjs';
import { makeCycleFixture } from '../tree/l1/render-commit/drive.mjs';
import { makeConcurrentFixture } from '../tree/l1/concurrent-updates/drive.mjs';
import { observe } from './observation.mjs';

const [source, mode, hostMode] = process.argv.slice(2);
if (!['main', 'release'].includes(source) ||
    !['development', 'production'].includes(mode) ||
    !['mutation', 'persistence'].includes(hostMode) || process.env.NODE_ENV !== mode) {
  throw new Error('Invalid adapter build or host mode');
}
const emit = observe(source);
const reply = (message) => process.stdout.write(JSON.stringify(message) + '\n');
const raise = (error) => { throw error; };
let host, build, mounted, queue, leafFixture;
const leafMakers = {
  reconciler: makeReconcilerFixture,
  'lanes-scheduler-work-loop': (build, host, root, emit) => makeStarvationFixture(build, host, root, emit, source === 'main'),
  lanes: makeLaneFixture,
  'child-reconcile': makeChildReconcileFixture,
  'root-schedule': makeScheduleFixture,
  context: makeContextFixture,
  'context-propagation': makeContextPropagationFixture,
  'render-phase': makeRenderFixture,
  'render-commit': makeCycleFixture,
  'concurrent-updates': (build, host, root, emit) => makeConcurrentFixture(build, host, root, emit, source === 'main'),
  'commit-phase': makeCommitFixture,
  effects: makeEffectsFixture,
  'effects-refs': makeEffectsRefsFixture,
  refs: makeRefsFixture,
  'external-store': makeExternalStoreFixture,
  suspense: makeSuspenseFixture,
  'suspense-transitions': makeSuspenseTransitionsFixture,
  transitions: makeTransitionsFixture,
  activity: makeActivityFixture,
  'strict-mode': makeStrictModeFixture,
  'error-boundaries': makeErrorBoundariesFixture,
};
const drainsFirst = new Set(['lanes', 'root-schedule']);

for await (const line of createInterface({ input: process.stdin, crlfDelay: Infinity })) {
  const request = JSON.parse(line);
  switch (request.op) {
    case 'hello': {
      if (build || request.protocol !== 1) throw new Error('Invalid handshake');
      const keyedChildren = ['child-reconcile', 'reconciler'].includes(request.leaf);
      build = loadReact(source, mode, (react, constants) => {
        host = makeHost(react, constants, emit, hostMode, { moveOnAppend: keyedChildren });
        return host.config;
      }, { keyedChildren });
      if (source === 'main') build.reconciler.injectIntoDevTools();
      reply({ op: 'ready', protocol: 1, source, mode, hostMode, version: build.react.version });
      break;
    }
    case 'mount': {
      if (!build || mounted || (request.fixture !== 'empty' &&
          !fixtures.some(({ id }) => id === request.fixture))) throw new Error('Invalid mount');
      const { react, reconciler } = build;
      const root = createRoot();
      if (request.fixture === 'empty') {
        reconciler.updateContainer(react.createElement(react.Fragment), root, null, null);
      } else {
        queue = makeQueueFixture(build, host, root, emit);
      }
      mounted = true;
      reply({ op: 'mounted' });
      break;
    }
    case 'explore': {
      if (!build || mounted) throw new Error('Explore on a fresh adapter');
      const counter = makeTransitionCounter(build, host, createRoot({ children: [] }), emit);
      let allocated = false;
      for (const [index, { steps, position }] of request.cases.entries()) {
        if (position !== null) {
          if (!Number.isInteger(position) || position < 0 || position >= transitionPositions) {
            throw new Error('Invalid requested transition counter position');
          }
          counter.seek(position, allocated);
          allocated = true;
        }
        emit('queue-case', { index });
        host.container.children = [];
        const fixture = makeQueueFixture(build, host, createRoot(), emit);
        fixture.step({ op: 'drain' });
        for (const step of steps) fixture.step(step);
        fixture.step({ op: 'drain' });
      }
      await flushEventLogger();
      reply({ op: 'explored' });
      break;
    }
    case 'leaf-mount': {
      const maker = leafMakers[request.leaf];
      if (!build || mounted || !maker) throw new Error('Invalid leaf mount');
      const error = channel => (value, info) => leafFixture.error(channel, value, info);
      const root = request.leaf === 'error-boundaries'
        ? createRoot(host.container, error('caught'), error('uncaught'), error('recoverable'))
        : createRoot(host.container, request.leaf === 'transitions' ? () => {} : raise);
      leafFixture = maker(build, host, root, emit);
      mounted = true;
      reply({ op: 'mounted' });
      break;
    }
    case 'leaf-step': {
      if (!leafFixture) throw new Error('Mount a leaf before stepping');
      await leafFixture.step(request.step);
      await flushEventLogger();
      reply({ op: 'stepped' });
      break;
    }
    case 'leaf-explore': {
      const maker = leafMakers[request.leaf];
      if (!build || mounted || !maker || !Array.isArray(request.cases)) throw new Error('Invalid leaf explore');
      mounted = true;
      for (const [index, fixture] of request.cases.entries()) {
        emit('leaf-case', { index });
        host.container.children = [];
        try { build.scheduler.unstable_flushAllWithoutAsserting(); } catch { /* nothing queued */ }
        try { build.scheduler.reset(); } catch { /* a flush still in progress has nothing to reset */ }
        try {
          const runner = maker(build, host, createRoot(), emit);
          if (drainsFirst.has(request.leaf)) await runner.step({ op: 'drain' });
          for (const step of fixture.steps) await runner.step(step);
          emit('leaf-case-status', { index, ok: 1 });
        } catch {
          emit('leaf-case-status', { index, ok: 0 });
        }
      }
      await flushEventLogger();
      reply({ op: 'explored' });
      break;
    }
    case 'flush': {
      if (!mounted) throw new Error('Mount before flushing');
      host.drainMicrotasks();
      build.scheduler.unstable_flushAllWithoutAsserting();
      host.drainMicrotasks();
      await flushEventLogger();
      reply({ op: 'idle', childCount: host.container.children.length });
      break;
    }
    case 'update':
    case 'adjust':
    case 'clear-adjustment':
    case 'yield':
    case 'drain':
      if (!queue) throw new Error('Mount a queue fixture before stepping');
      queue.step(request);
      await flushEventLogger();
      reply({ op: 'stepped' });
      break;
    default:
      throw new Error(`Unknown adapter operation: ${request.op}`);
  }
}


function createRoot(container = host.container, onCaughtError = raise, onUncaughtError = raise, onRecoverableError = raise) {
  const { reconciler, constants } = build;
  return reconciler.createContainer(
    container, constants.ConcurrentRoot, null, false, null, '', onUncaughtError, onCaughtError, onRecoverableError, () => {}, null,
  );
}
