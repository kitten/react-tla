import { makeReconcilerFixture } from '../tree/l2/reconciler/drive.mjs';
import { makeChildReconcileFixture } from '../tree/l0/child-reconcile/drive.mjs';
import { makeStarvationFixture } from '../tree/l1/lanes-scheduler-work-loop/drive.mjs';
import { makeContextPropagationFixture } from '../tree/l1/context-propagation/drive.mjs';
import { makeSuspenseTransitionsFixture } from '../tree/l1/suspense-transitions/drive.mjs';
import { makeEffectsRefsFixture } from '../tree/l1/effects-refs/drive.mjs';
import { createInterface } from 'node:readline';
import { flushEventLogger } from '2g';
import { loadReact } from './adapter/load-react.mjs';
import { makeHost } from './adapter/host.mjs';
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
import { makeTransitionCounter, transitionPositions } from './adapter/transition-counter.mjs';
import { makeCycleFixture } from '../tree/l1/render-commit/drive.mjs';
import { makeConcurrentFixture } from '../tree/l1/concurrent-updates/drive.mjs';
import { observe } from './adapter/observation.mjs';

const [source, mode, hostMode] = process.argv.slice(2);
if (!['main', 'release'].includes(source) ||
    !['development', 'production'].includes(mode) ||
    !['mutation', 'persistence'].includes(hostMode) || process.env.NODE_ENV !== mode) {
  throw new Error('Invalid adapter build or host mode');
}
const emit = observe(source);
const reply = (message) => process.stdout.write(JSON.stringify(message) + '\n');
const raise = (error) => { throw error; };
let host, build, keyedLeaf, queue, leaf, leafFixture;
let phase = 'hello';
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
const keyed = new Set(['child-reconcile', 'reconciler']);
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const only = (value, ...keys) => Object.keys(value).every(key => key === 'op' || keys.includes(key));
const batch = (cases, name) => Array.isArray(cases) && cases.every(item =>
  record(item) && Array.isArray(item.steps) && item.steps.every(step => validStep(step, name)));

function validStep(step, name) {
  if (!record(step)) return false;
  if (name !== 'root-schedule') return true;
  return [undefined, 'r1', 'r2'].includes(step.root) &&
    (step.op === 'update'
      ? only(step, 'root', 'lane') && [undefined, 'sync', 'concurrent', 'blocking', 'default'].includes(step.lane)
      : only(step, 'root') && ['drain', 'microtask', 'yield', 'resume', 'preempt'].includes(step.op));
}

function canStart(leaf) {
  return phase === 'ready' && typeof leaf === 'string' && Object.hasOwn(leafMakers, leaf) &&
    (keyed.has(leaf) ? leaf : undefined) === keyedLeaf;
}

function queueStep(step) {
  const { op, id, priority, kind, group, unless, optional } = step;
  const label = Number.isSafeInteger(id);
  const lane = priority === 'sync' || priority === 'transition';
  if (op === 'update' && only(step, 'id', 'priority', 'kind', 'group') && label && lane &&
      [undefined, 'append', 'identity', 'value'].includes(kind) &&
      [undefined, 'transition-a', 'transition-b'].includes(group)) return;
  if (op === 'adjust' && only(step, 'id', 'priority', 'unless') && label && (lane || priority === undefined) &&
      (unless === undefined || typeof unless === 'string')) return;
  if (op === 'yield' && only(step, 'optional') && (optional === undefined || typeof optional === 'boolean')) return;
  if (['drain', 'clear-adjustment', 'commit'].includes(op) && only(step)) return;
  throw new Error('Invalid queue step');
}

for await (const line of createInterface({ input: process.stdin, crlfDelay: Infinity })) {
  const request = JSON.parse(line);
  if (!record(request) || typeof request.op !== 'string') throw new Error('Invalid adapter request');
  switch (request.op) {
    case 'hello': {
      if (phase !== 'hello' || request.protocol !== 1 || !only(request, 'protocol', 'leaf') ||
          (request.leaf !== undefined && !keyed.has(request.leaf))) throw new Error('Invalid handshake');
      keyedLeaf = request.leaf;
      const keyedChildren = keyedLeaf !== undefined;
      build = loadReact(source, mode, (react, constants) => {
        host = makeHost(react, constants, emit, hostMode, { moveOnAppend: keyedChildren });
        return host.config;
      }, { keyedChildren });
      if (source === 'main') build.reconciler.injectIntoDevTools();
      phase = 'ready';
      reply({ op: 'ready', protocol: 1, source, mode, hostMode, version: build.react.version });
      break;
    }
    case 'mount': {
      if (phase !== 'ready' || keyedLeaf || !only(request, 'fixture') || (request.fixture !== 'empty' &&
          !fixtures.some(({ id }) => id === request.fixture))) throw new Error('Invalid mount');
      const { react, reconciler } = build;
      const root = createRoot();
      if (request.fixture === 'empty') {
        reconciler.updateContainer(react.createElement(react.Fragment), root, null, null);
      } else {
        queue = makeQueueFixture(build, host, root, emit);
      }
      phase = queue ? 'queue-drain' : 'empty';
      reply({ op: 'mounted' });
      break;
    }
    case 'explore': {
      if (phase !== 'ready' || keyedLeaf) throw new Error('Explore on a fresh adapter');
      if (!only(request, 'cases') || !batch(request.cases)) throw new Error('Invalid queue batch');
      phase = 'done';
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
        for (const step of steps) {
          queueStep(step);
          fixture.step(step);
        }
        fixture.step({ op: 'drain' });
      }
      await flushEventLogger();
      reply({ op: 'explored' });
      break;
    }
    case 'leaf-mount': {
      if (!only(request, 'leaf') || !canStart(request.leaf)) throw new Error('Invalid leaf mount');
      leaf = request.leaf;
      const maker = leafMakers[leaf];
      const error = channel => (value, info) => leafFixture.error(channel, value, info);
      const root = request.leaf === 'error-boundaries'
        ? createRoot(host.container, error('caught'), error('uncaught'), error('recoverable'))
        : createRoot(host.container, request.leaf === 'transitions' ? () => {} : raise);
      leafFixture = maker(build, host, root, emit);
      phase = drainsFirst.has(request.leaf) ? 'leaf-drain' : 'leaf';
      reply({ op: 'mounted' });
      break;
    }
    case 'leaf-step': {
      if (!leafFixture) throw new Error('Mount a leaf before stepping');
      if (!only(request, 'step') || !validStep(request.step, leaf)) throw new Error('Invalid leaf step');
      if (phase === 'leaf-drain' && request.step.op !== 'drain') throw new Error('Expected initial leaf drain');
      phase = 'leaf';
      await leafFixture.step(request.step);
      await flushEventLogger();
      reply({ op: 'stepped' });
      break;
    }
    case 'leaf-explore': {
      if (!only(request, 'leaf', 'cases') || !canStart(request.leaf) || !batch(request.cases, request.leaf)) {
        throw new Error('Invalid leaf explore');
      }
      const maker = leafMakers[request.leaf];
      phase = 'done';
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
      if (phase !== 'empty' || !only(request)) throw new Error('Mount before flushing');
      phase = 'done';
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
    case 'commit':
    case 'yield':
    case 'drain':
      if (!queue) throw new Error('Mount a queue fixture before stepping');
      if (phase === 'queue-drain' && request.op !== 'drain') throw new Error('Expected initial queue drain');
      queueStep(request);
      phase = 'queue';
      queue.step(request);
      await flushEventLogger();
      reply({ op: 'stepped' });
      break;
    default:
      throw new Error(`Unknown adapter operation: ${request.op}`);
  }
}
if (!['done', 'queue', 'leaf'].includes(phase)) throw new Error(`Incomplete adapter session: ${phase}`);

function createRoot(container = host.container, onCaughtError = raise, onUncaughtError = raise, onRecoverableError = raise) {
  const { reconciler, constants } = build;
  return reconciler.createContainer(
    container, constants.ConcurrentRoot, null, false, null, '', onUncaughtError, onCaughtError, onRecoverableError, () => {}, null,
  );
}
