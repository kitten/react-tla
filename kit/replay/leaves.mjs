import { gradeCoreApi } from './core-api.mjs';
import { gradeClassComponents } from '../../tree/l2/class-reconciler/conformance.mjs';
import { gradePairing } from '../../tree/l4/fizz-hydration/conformance.mjs';
import { gradeFizz } from '../../tree/l4/fizz/conformance.mjs';
import { gradeHydration } from '../../tree/l3/dom/hydration-conformance.mjs';
import { gradeDOMSingletons } from '../../tree/l3/dom/singletons-conformance.mjs';
import { gradeDOMResources } from '../../tree/l3/dom/resources-conformance.mjs';
import { gradeDOMEvents } from '../../tree/l3/dom/events/conformance.mjs';
import { gradeDOMHost } from '../../tree/l3/dom/conformance.mjs';
import { gradeTestHost } from '../../tree/l3/test/conformance.mjs';
import { gradeNoop } from '../../tree/l3/noop/conformance.mjs';
import { gradeReconciler } from '../../tree/l2/reconciler/conformance.mjs';
import { gradeChildReconcileFixtures } from '../../tree/l0/child-reconcile/conformance.mjs';
import { gradeStarvation } from '../../tree/l1/lanes-scheduler-work-loop/conformance.mjs';
import { gradeContextPropagation } from '../../tree/l1/context-propagation/conformance.mjs';
import { gradeSuspenseTransitions } from '../../tree/l1/suspense-transitions/conformance.mjs';
import { gradeStoreWork } from '../../tree/l1/external-stores/conformance.mjs';

import { gradeEffectsRefs } from '../../tree/l1/effects-refs/conformance.mjs';
import { gradeStrictModeFixtures } from '../../tree/l0/strict-mode/conformance.mjs';
import { gradeErrorBoundariesFixtures } from '../../tree/l0/error-boundaries/conformance.mjs';
import { gradeActivityFixtures } from '../../tree/l0/activity/conformance.mjs';
import { gradeTransitionsFixtures } from '../../tree/l0/transitions/conformance.mjs';
import { gradeSuspenseFixtures } from '../../tree/l0/suspense/conformance.mjs';
import { gradeExternalStores } from '../../tree/l0/external-store/conformance.mjs';
import { gradeConcurrentUpdates } from '../../tree/l1/concurrent-updates/conformance.mjs';
import { gradeCycle } from '../../tree/l1/render-commit/conformance.mjs';
import { verifyDisabledWords } from './word-guards.mjs';
import { gestureEntry, gestureSkipReason, hasGestureEntry, requiresGesture } from './capabilities.mjs';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { compileFunction } from 'node:vm';
import { fileURLToPath } from 'node:url';
import { sequences, shrinkSequence } from './explore.mjs';
import { run } from './run.mjs';
import { fixtures as laneFixtures } from '../../tree/l0/lanes/drive.mjs';
import { checkLaneInputs, checkTrace, deferredClassCount, observeLanes, project, projectionAgrees } from '../../tree/l0/lanes/checks.mjs';
import { claimedOrdinaryFixtures, fixtures as scheduleFixtures, observeGesture } from '../../tree/l0/root-schedule/drive.mjs';
import { project as projectSchedule } from '../../tree/l0/root-schedule/checks.mjs';
import { checkScheduleTrace, onGestureHost } from '../../tree/l0/root-schedule/host-trace.mjs';
import { fixtures as contextFixtures } from '../../tree/l0/context/drive.mjs';
import { fixtures as schedulerFixtures, replay as replayScheduler } from '../../tree/l0/scheduler/drive.mjs';
import { gradeSchedulerWords, schedulerGrammar, schedulerAlphabet, schedulerBound } from '../../tree/l0/scheduler/generated.mjs';
import { checkRenderScript, renderOutsideBound } from '../../tree/l0/render-phase/host-trace.mjs';
import { commitAlphabet, commitWord, commitWordBound } from '../../tree/l0/commit-phase/generated.mjs';
import { checkCommitScript, commitOutsideBound, expectedCommits } from '../../tree/l0/commit-phase/host-trace.mjs';
import { fixtures as effectFixtures } from '../../tree/l0/effects/drive.mjs';
import { effectsAlphabet, matchesEffectFixture, prepareEffectsReplay, checkEffectsReplay } from '../../tree/l0/effects/generated.mjs';
import { checkFixture as checkEffects } from '../../tree/l0/effects/checks.mjs';
import { checkFixture as checkContext, matchesContextFixture } from '../../tree/l0/context/checks.mjs';
import { fixtures as refFixtures } from '../../tree/l0/refs/drive.mjs';
import { observesFourthRegistration, refAlphabet, refObservations, refRegistrationBound, refWordBound, refWordCase } from '../../tree/l0/refs/generated.mjs';
import { checkFixture as checkRefs } from '../../tree/l0/refs/checks.mjs';

const require = createRequire(fileURLToPath(new URL('../../harness/package.json', import.meta.url)));
const requireRoot = createRequire(fileURLToPath(new URL('../../package.json', import.meta.url)));
const laneAlphabet = ['mark', 'ping', 'suspend', 'expire', 'select'];
// `transition` names the second update so one word can schedule sync and a
// transition on one root. `schedule` stays the sync update. Length stays 4.
const scheduleAlphabet = ['schedule', 'transition', 'flush', 'continue'];
export const laneBound = 4;
export { schedulerBound };
export const scheduleBound = 4;
export const adapterLeaves = Object.freeze([
  'root-schedule', 'context', 'render-phase', 'commit-phase', 'effects', 'refs',
  'concurrent-updates', 'effects-refs', 'render-commit', 'suspense',
  'suspense-transitions', 'lanes-scheduler-work-loop', 'context-propagation',
  'transitions', 'activity', 'child-reconcile', 'reconciler', 'strict-mode',
  'error-boundaries', 'external-store', 'external-stores',
]);
export const checkoutInputs = Object.freeze({
  lanes: 'stamped React build with lane instrumentation',
  noop: 'stamped React build with the no-op host',
  'test-renderer': 'prepared checkout with react-test-renderer',
});
export const allLeaves = Object.freeze([
  'lanes', 'scheduler', ...adapterLeaves,
  'noop', 'test-renderer', 'fizz-hydration', 'fizz', 'hydration',
  'dom-singletons', 'dom-resources', 'dom-host', 'class-components', 'core-api',
]);

function adapterTarget(options) {
  if (!options) return {};
  return options instanceof URL ? { adapter: options } : options;
}

function versionField({ expectedVersion }) {
  return expectedVersion !== undefined ? { expectedVersion } : {};
}

function pinnedScheduler(mode) {
  return fileURLToPath(new URL(
    `../../.react/source/build/node_modules/scheduler/cjs/scheduler-unstable_mock.${mode}.js`,
    import.meta.url,
  ));
}

function releaseScheduler(mode) {
  const id = `scheduler/cjs/scheduler-unstable_mock.${mode}.js`;
  try {
    return require.resolve(id);
  } catch (error) {
    if (error?.code !== 'MODULE_NOT_FOUND') throw error;
    return requireRoot.resolve(id);
  }
}

// @ref LLP 0487#b2
export function schedulerFor({ source, mode }, bundle) {
  const filename = bundle ?? (source === 'main' ? pinnedScheduler(mode) : releaseScheduler(mode));
  const scheduler = {};
  const load = compileFunction(readFileSync(filename, 'utf8'), ['exports', 'process'], { filename });
  load(scheduler, { env: { NODE_ENV: mode } });
  return scheduler;
}

function check(id, variant, status, extra = {}) {
  return {
    id, sourceTag: 'DERIVED', level: 'MUST', ...variant, status, ...extra,
  };
}

const commentedFixtures = {
  scheduler: new Set(['higher-priority-first', 'delayed-waits', 'expired-ignores-yield',
    'continuation-keeps-expiration', 'cancel', 'yield-then-higher-priority-continuation',
    'earlier-expiration-beats-higher-priority', 'same-priority-scheduling-order',
    'schedule-during-callback']),
  'root-schedule': new Set(['sync-leaves-no-task', 'concurrent-schedules-one-task',
    'two-roots-one-microtask', 'continuation-same-node']),
  'render-phase': new Set(['chain-begins-outer-first', 'yield-leaves-work',
    'unwind-drops-the-commit', 'restart-after-yield']),
  'commit-phase': new Set(['sync-layout-before-passive', 'transition-then-passive',
    'next-commit-follows', 'passive-before-next-commit', 'passive-owed-before-next-commit']),
};

function fixtureSourceTag(leaf, fixture) {
  if (commentedFixtures[leaf]?.has(fixture.id)) return 'COMMENTED';
  return fixture.sourceTag ?? 'OBSERVED';
}

export async function gradeLeaves(variant, leaves = null, options) {
  const target = adapterTarget(options);
  const want = (name) => !leaves || leaves.has(name);
  const checks = [];
  if (variant.source === 'main' && want('lanes')) {
    for (const fixture of laneFixtures) {
      checks.push(await gradeLane(variant, fixture));
    }
    checks.push(await gradeLaneGenerator(variant));
  }
  if (want('scheduler')) {
    const scheduler = schedulerFor(variant);
    for (const fixture of schedulerFixtures) checks.push(gradeScheduler(variant, fixture, scheduler));
    checks.push(await gradeSchedulerGenerator(variant, scheduler));
  }
  if (want('root-schedule')) {
    for (const fixture of scheduleFixtures) {
      if (target.adapter && onGestureHost(fixture)) continue;
      checks.push(await gradeSchedule(variant, fixture, false, target));
    }
    for (const fixture of claimedOrdinaryFixtures) {
      if (target.adapter && onGestureHost(fixture)) continue;
      checks.push(await gradeSchedule(variant, fixture, true, target));
    }
    checks.push(await gradeScheduleGenerator(variant, target));
  }
  if (want('context')) {
    for (const fixture of contextFixtures) checks.push(await gradeContext(variant, fixture, target));
  }
  if (want('render-phase')) {
    for (const fixture of renderFixtures) checks.push(await gradeHost(variant, 'render-phase', fixture, target));
    checks.push(await gradeWordGenerator(variant, 'render-phase', renderAlphabet, renderBound, renderWord, target));
  }
  if (want('commit-phase')) {
    for (const fixture of commitFixtures) checks.push(await gradeHost(variant, 'commit-phase', fixture, target));
    checks.push(await gradeCommitGenerator(variant, target));
  }
  if (want('effects')) {
    for (const fixture of effectFixtures) checks.push(await gradeHost(variant, 'effects', fixture, target));
    checks.push(await gradeEffectGenerator(variant, target));
  }
  if (want('concurrent-updates')) checks.push(...await gradeConcurrentUpdates(variant, target));
  if (want('effects-refs')) checks.push(...await gradeEffectsRefs(variant, target));
  if (want('render-commit')) checks.push(...await gradeCycle(variant, target));
  if (want('suspense')) checks.push(...await gradeSuspenseFixtures(variant, target));
  if (want('suspense-transitions')) checks.push(...await gradeSuspenseTransitions(variant, target));
  if (want('lanes-scheduler-work-loop')) checks.push(...await gradeStarvation(variant, target));
  if (want('context-propagation')) checks.push(...await gradeContextPropagation(variant, target));
  if (want('transitions')) checks.push(...await gradeTransitionsFixtures(variant, target));
  if (want('activity')) checks.push(...await gradeActivityFixtures(variant, target));
  if (want('child-reconcile')) checks.push(...await gradeChildReconcileFixtures(variant, target));
  if (want('reconciler')) checks.push(...await gradeReconciler(variant, target));
  if (want('noop')) checks.push(...await gradeNoop(variant));
  if (want('test-renderer')) checks.push(...await gradeTestHost(variant));
  if (want('fizz-hydration')) checks.push(...await gradePairing(variant));
  if (want('fizz')) checks.push(...await gradeFizz(variant));
  if (want('hydration')) checks.push(...await gradeHydration(variant));
  if (want('dom-singletons')) checks.push(...await gradeDOMSingletons(variant));
  if (want('dom-resources')) checks.push(...await gradeDOMResources(variant));
  if (want('dom-host')) {
    checks.push(...await gradeDOMHost(variant));
    checks.push(...await gradeDOMEvents(variant));
  }
  if (want('strict-mode')) checks.push(...await gradeStrictModeFixtures(variant, target));
  if (want('error-boundaries')) checks.push(...await gradeErrorBoundariesFixtures(variant, target));
  if (want('external-store')) checks.push(...await gradeExternalStores(variant, target));
  if (want('external-stores')) checks.push(...await gradeStoreWork(variant, target));

  if (want('class-components')) checks.push(...await gradeClassComponents(variant));
  if (want('core-api')) checks.push(...await gradeCoreApi(variant));

  if (want('refs')) {
    for (const fixture of refFixtures) checks.push(await gradeHost(variant, 'refs', fixture, target));
    checks.push(await gradeRefGenerator(variant, target));
  }
  return checks;
}

export const renderFixtures = [
  { id: 'chain-begins-outer-first', steps: [{ op: 'begin' }] },
  { id: 'yield-leaves-work', steps: [{ op: 'yield' }, { op: 'complete' }] },
  { id: 'restart-after-yield', steps: [{ op: 'yield' }, { op: 'restart' }] },
  { id: 'pause-after-last-component', steps: [{ op: 'yield' }, { op: 'yield' }, { op: 'yield' }, { op: 'complete' }] },
  { id: 'unwind-drops-the-commit', steps: [{ op: 'unwind' }] },
];
const renderBound = 4;
const renderAlphabet = ['begin', 'complete', 'yield', 'unwind', 'restart'];
export const commitFixtures = [
  { id: 'sync-layout-before-passive', steps: [{ op: 'begin', lane: 'sync' }] },
  { id: 'transition-then-passive', steps: [{ op: 'begin', lane: 'concurrent' }, { op: 'flush' }] },
  { id: 'next-commit-follows', steps: [{ op: 'again' }] },
  { id: 'passive-before-next-commit', steps: [{ op: 'begin', lane: 'concurrent' }, { op: 'pause' }, { op: 'again' }] },
  { id: 'passive-owed-before-next-commit', steps: [{ op: 'begin', lane: 'concurrent' }, { op: 'pause' }, { op: 'discrete' }] },
];

function renderWord(word) {
  return { steps: word.map((op) => ({ op })) };
}

async function gradeLane(variant, fixture) {
  const id = `lanes/${fixture.id}/${variant.source}/${variant.mode}/${variant.hostMode}`;
  try {
    const { trace } = await run({ ...variant, leaf: 'lanes', fixture });
    checkLaneInputs(fixture.steps, trace);
    const steps = project(trace);
    const { accepted } = await checkTrace(steps);
    const agrees = projectionAgrees(trace, fixture.trace);
    return check(id, variant, accepted && agrees ? 'PASS' : 'FAIL', {
      sourceTag: fixture.sourceTag ?? 'DERIVED',
      ...(accepted && agrees ? {} : {
        finding: agrees ? 'Lane projection is not a model behaviour' : 'Lane projection differs from fixture.trace',
        steps, expected: fixture.trace,
      }),
    });
  } catch (error) {
    return check(id, variant, 'FAIL', { finding: error.message });
  }
}

function laneSteps(word, index) {
  const steps = [{ op: 'seek', position: (index * 3) % 10 }];
  let marked = false;
  let suspended = false;
  for (const symbol of word) {
    if (symbol === 'mark') {
      steps.push({ op: 'transition' });
      marked = true;
    } else if (symbol === 'ping') steps.push({ op: 'ping' });
    else if (symbol === 'suspend') {
      steps.push({ op: 'suspend' });
      suspended = true;
    } else if (symbol === 'expire') steps.push({ op: 'arm-expiration' });
    else if (symbol === 'select' && marked && !suspended) {
      steps.push({ op: 'sync' });
      steps.push({ op: 'render-one' });
      steps.push({ op: 'render' });
      marked = false;
    } else steps.push({ op: 'render' });
  }
  return { id: `generated-${word.join('/')}`, steps };
}

const laneCache = new Map();

async function laneAccepted(steps) {
  const key = JSON.stringify(steps);
  if (!laneCache.has(key)) {
    try { laneCache.set(key, (await checkTrace(steps)).accepted); }
    catch { laneCache.set(key, false); }
  }
  return laneCache.get(key);
}

async function gradeLaneGenerator(variant) {
  const id = `lanes/generated/${variant.source}/${variant.mode}/${variant.hostMode}`;
  const words = [...sequences(laneBound, laneAlphabet)];
  const fixtures = words.map(laneSteps);
  const traces = await leafTraces(variant, 'lanes', fixtures);
  const failures = new Map();
  let ran = 0;
  let outside = 0;
  let stutter = 0;
  for (let index = 0; index < words.length; index += 1) {
    const word = words[index];
    const trace = traces[index];
    if (!caseOk(trace)) {
      failures.set(word.join('/'), { sequence: word, finding: 'The lane driver rejected the word' });
      continue;
    }
    let observed;
    try {
      checkLaneInputs(fixtures[index].steps, trace);
      observed = observeLanes(trace);
    } catch (error) {
      failures.set(word.join('/'), { sequence: word, finding: error.message });
      continue;
    }
    if (observed.outside) { outside += 1; continue; }
    if (observed.stutter) stutter += 1;
    else ran += 1;
    if (!(await laneAccepted(observed.steps))) failures.set(word.join('/'), { sequence: word, steps: observed.steps });
  }
  return generatedCheck(id, variant, laneBound, words, ran, failures, 'A generated lane trace is not a model behaviour', {
    outside, stutter, invalidChecked: 0, outsideBound: { constant: 'DeferredClassCount', value: deferredClassCount },
  });
}

function gradeScheduler(variant, fixture, scheduler) {
  const id = `scheduler/${fixture.id}/${variant.source}/${variant.mode}/${variant.hostMode}`;
  try {
    const log = replayScheduler(fixture, scheduler);
    const accepted = log.join() === fixture.expected.join();
    return check(id, variant, accepted ? 'PASS' : 'FAIL', {
      sourceTag: fixtureSourceTag('scheduler', fixture),
      ...(accepted ? { log } : { finding: 'Scheduler log differs from the fixture', log, expected: fixture.expected }),
    });
  } catch (error) {
    return check(id, variant, 'FAIL', { sourceTag: fixtureSourceTag('scheduler', fixture), finding: error.message });
  }
}

export async function gradeSchedulerGenerator(variant, scheduler = schedulerFor(variant), words = [...sequences(schedulerBound, schedulerAlphabet)]) {
  const id = `scheduler/generated/${variant.source}/${variant.mode}/${variant.hostMode}`;
  const { ran, invalid, invalidChecked, failures } = await gradeSchedulerWords(words, scheduler);
  return generatedCheck(id, variant, schedulerBound, words, ran, failures,
    'Generated scheduler log differs from the model', { invalid, invalidChecked });
}

function scheduleEndpointMatches(fixture, trace) {
  const expected = fixture.expect;
  if (!expected || expected.rendered === undefined) return true;
  const last = trace.findLast(({ event, op }) => event === 'host:schedule-view' && op === 'microtask');
  if (!last || (last.log !== '') !== expected.rendered || Boolean(last.pending) !== expected.pending) return false;
  if (expected.gesture !== undefined && Boolean(last.gesture) !== expected.gesture) return false;
  return !expected.roots || expected.roots.every((root) =>
    last.log.split('|').some((entry) => entry.startsWith(`${root}:`)));
}

async function gradeSchedule(variant, fixture, claimedOrdinary = false, target = {}) {
  const id = `root-schedule/${fixture.id}/${variant.source}/${variant.mode}/${variant.hostMode}`;
  const sourceTag = fixtureSourceTag('root-schedule', fixture);
  const gestureHost = onGestureHost(fixture);
  if (requiresGesture(fixture) && variant.source === 'release' && !hasGestureEntry(variant)) {
    return check(id, variant, 'SKIP', {
      sourceTag,
      capability: gestureEntry, reason: gestureSkipReason,
    });
  }
  try {
    const trace = gestureHost
      ? await observeGesture(variant.mode, variant.hostMode, fixture, variant.source)
      : (await run({ ...variant, leaf: 'root-schedule', fixture, ...versionField(target) }, target.adapter)).trace;
    const { accepted: modelAccepted } = await checkScheduleTrace(fixture, trace, variant.source);
    const accepted = modelAccepted && scheduleEndpointMatches(fixture, trace);
    return check(id, variant, accepted ? 'PASS' : 'FAIL', {
      sourceTag,
      ...((claimedOrdinary || fixture.observeTasks) && accepted ? {
        observed: viewsOf(trace, 'host:schedule-view'),
      } : {}),
      ...(gestureHost && accepted ? {
        walks: viewsOf(trace, 'host:schedule-view').filter(({ op }) => op === 'microtask').map(({ walks }) => walks),
      } : {}),
      ...(gestureHost && accepted && fixture.steps.some(({ op }) => op === 'flush') ? {
        flushes: viewsOf(trace, 'host:schedule-view').filter(({ op }) => op === 'flush'),
      } : {}),
      ...(gestureHost && accepted && fixture.steps.some(({ op }) => op === 'slice') ? {
        slices: viewsOf(trace, 'host:schedule-view').filter(({ op }) => op === 'slice'),
      } : {}),
      ...(accepted ? {} : { finding: 'Root schedule fixture was not observed', views: projectSchedule(trace) }),
    });
  } catch (error) {
    return check(id, variant, 'FAIL', { sourceTag, finding: error.message });
  }
}

function scheduleGrammar(word) {
  if (!word.length) return false;
  let lane = 'none';
  let waiting = false;
  let task = false;
  let yielded = false;
  let flushed = false;
  for (const symbol of word) {
    if (symbol === 'schedule' || symbol === 'transition') {
      const next = symbol === 'schedule' ? 'sync' : 'concurrent';
      if (lane === 'none' || lane === next) lane = next;
      else if (lane === 'sync' || lane === 'concurrent' || lane === 'both') lane = 'both';
      waiting = true;
      yielded = false;
    } else if (symbol === 'flush') {
      if (!waiting && yielded) continue;
      if (!waiting) return false;
      if (lane === 'sync') {
        lane = 'none';
        task = false;
      } else if (lane === 'both' || lane === 'concurrent') {
        lane = 'concurrent';
        task = true;
      } else return false;
      waiting = false;
      flushed = true;
    } else if (symbol === 'continue') {
      if (!flushed || waiting) return false;
      if (task) yielded = true;
    } else return false;
  }
  return true;
}

function scheduleSteps(word) {
  return {
    id: 'generated',
    steps: word.map((symbol) => {
      if (symbol === 'schedule') return { op: 'update', lane: 'sync' };
      if (symbol === 'transition') return { op: 'update', lane: 'concurrent' };
      if (symbol === 'flush') return { op: 'microtask' };
      return { op: 'yield' };
    }),
  };
}

async function gradeScheduleGenerator(variant, target = {}) {
  const id = `root-schedule/generated/${variant.source}/${variant.mode}/${variant.hostMode}`;
  const words = [...sequences(scheduleBound, scheduleAlphabet)];
  const runnable = words.filter(scheduleGrammar);
  const rejected = words.filter((word) => !scheduleGrammar(word));
  const invalid = rejected.length;
  await verifyDisabledWords('root-schedule', 'RootSchedule', 'GeneratedScheduleInput', rejected);
  const fixtures = runnable.map(scheduleSteps);
  const observed = await leafTraces(variant, 'root-schedule', fixtures, undefined, target);
  const failures = new Map();
  let ran = 0;
  for (let index = 0; index < runnable.length; index += 1) {
    const word = runnable[index];
    const fixture = fixtures[index];
    if (!caseOk(observed[index])) {
      failures.set(word.join('/'), { sequence: word, finding: 'The schedule driver rejected the word' });
      continue;
    }
    ran += 1;
    if (!(await checkScheduleTrace(fixture, observed[index], variant.source)).accepted) {
      failures.set(word.join('/'), { sequence: word });
    }
  }
  return generatedCheck(id, variant, scheduleBound, words, ran, failures, 'A generated schedule trace is not a model behaviour', { invalid, invalidChecked: invalid });
}

function splitCases(trace) {
  const cases = [];
  let current = null;
  for (const event of trace) {
    if (event.event === 'host:leaf-case') {
      current = [];
      cases.push(current);
    } else if (current) current.push(event);
  }
  return cases;
}

function caseOk(trace) {
  return trace?.some((event) => event.event === 'host:leaf-case-status' && event.ok === 1);
}

async function leafTraces(variant, leaf, cases, mutatedBundle, target = {}) {
  const traces = [];
  for (let start = 0; start < cases.length; start += 80) {
    const group = cases.slice(start, start + 80);
    const { trace } = await run({
      ...variant, leaf, leafCases: group, mutatedBundle, ...versionField(target),
    }, target.adapter);
    const split = splitCases(trace);
    if (split.length !== group.length) throw new Error(`${leaf} explore returned ${split.length} of ${group.length}`);
    traces.push(...split);
  }
  return traces;
}

// Derive coverage from the input grammars, independently of the saved counters.
function renderCategory(word) {
  let attempts = 0;
  for (const [index, op] of word.entries()) {
    // Consecutive slices walk the three components and then the host leaf.
    if (op === 'complete' || (op === 'yield' && word[index - 1] === 'yield')) continue;
    if (++attempts > renderOutsideBound.value) return 'outside';
    if (op === 'unwind' && index + 1 < word.length) return 'unwindSuffix';
  }
  return 'ran';
}

function exceedsLaneBound(word) {
  let claims = 0, suspended = false;
  for (const op of word) {
    if (op === 'suspend') suspended = true;
    if (op === 'mark' || op === 'suspend') claims++;
    if (claims > deferredClassCount) return true;
    // Within four operations, a select separating three claims drains
    // the preceding claims unless a suspension keeps them pending.
    if (op === 'select' && !suspended) claims = 0;
  }
  return false;
}

const coverageByLeaf = new Map();
export function generatedCoverage(leaf) {
  if (coverageByLeaf.has(leaf)) return coverageByLeaf.get(leaf);
  const plan = new Map([
    ['lanes', [laneBound, laneAlphabet, true]],
    ['scheduler', [schedulerBound, schedulerAlphabet, true, schedulerGrammar]],
    ['root-schedule', [scheduleBound, scheduleAlphabet, true, scheduleGrammar]],
    ['render-phase', [renderBound, renderAlphabet]],
    ['commit-phase', [commitWordBound, commitAlphabet]],
    ['effects', [effectBound, effectsAlphabet]],
    ['refs', [refWordBound, refAlphabet]],
  ]).get(leaf);
  if (!plan) throw new Error(`Unknown generated leaf: ${leaf}`);
  const [bound, alphabet, empty, grammar] = plan;
  const words = [...sequences(bound, alphabet)].filter(word => empty || word.length);
  const coverage = { bound, words: words.length, invalid: 0, outside: 0 };
  if (grammar) coverage.invalid = words.filter(word => !grammar(word)).length;
  if (leaf === 'refs') {
    const states = words.map(word => refWordCase(word).status);
    coverage.invalid = states.filter(status => status === 'invalid').length;
    coverage.outside = states.filter(status => status === 'outside').length;
  }
  if (grammar || leaf === 'refs' || leaf === 'lanes') coverage.invalidChecked = coverage.invalid;
  if (leaf === 'effects') {
    coverage.stutter = words.filter(word => !word.includes('mount') && !word.includes('update')).length;
    coverage.inactiveChecked = coverage.stutter;
  }
  if (leaf === 'lanes') {
    coverage.stutter = words.filter(word => !word.includes('mark') && !word.includes('suspend')).length;
    coverage.outside = words.filter(exceedsLaneBound).length;
  }
  if (leaf === 'render-phase') {
    const categories = words.map(renderCategory);
    coverage.outside = categories.filter(category => category === 'outside').length;
    coverage.unwindSuffix = categories.filter(category => category === 'unwindSuffix').length;
  }
  if (leaf === 'commit-phase') {
    const commits = words.map(word => expectedCommits(commitWord(word).steps));
    coverage.stutter = commits.filter(n => n === 0).length;
    coverage.outside = commits.filter(n => n > commitOutsideBound.value).length;
  }
  coverage.outsideBound = {
    lanes: { constant: 'DeferredClassCount', value: deferredClassCount },
    refs: { constant: 'Limit', value: refRegistrationBound },
    'render-phase': renderOutsideBound,
    'commit-phase': commitOutsideBound,
  }[leaf];
  if (coverage.outsideBound) coverage.outsideBound = Object.freeze({ ...coverage.outsideBound });
  coverageByLeaf.set(leaf, Object.freeze(coverage));
  return coverage;
}

function generatedCheck(id, variant, bound, words, ran, failures, finding, counts = {}) {
  const invalid = counts.invalid ?? 0;
  const outside = counts.outside ?? 0;
  const stutter = counts.stutter ?? 0;
  const unwindSuffix = counts.unwindSuffix ?? 0;
  const counterexamples = [];
  for (const failure of failures.values()) {
    const shrunk = shrinkSequence(failure.sequence, (shorter) => failures.has(shorter.join('/')));
    const key = shrunk.join('/');
    if (!counterexamples.some((item) => item.sequence.join('/') === key)) counterexamples.push(failures.get(key));
  }
  const complete = ran + invalid + outside + stutter + unwindSuffix === words.length;
  const status = counterexamples.length === 0 && complete ? 'PASS' : 'FAIL';
  return check(id, variant, status, {
    bound, words: words.length, ran, invalid, outside, mismatches: counterexamples.length, counterexamples,
    ...(counts.invalidChecked !== undefined ? { invalidChecked: counts.invalidChecked } : {}),
    ...(counts.stutter !== undefined ? { stutter } : {}),
    ...(counts.unwindSuffix !== undefined ? { unwindSuffix } : {}),
    ...(counts.inactiveChecked !== undefined ? { inactiveChecked: counts.inactiveChecked } : {}),
    ...(counts.outsideBound ? { outsideBound: counts.outsideBound } : {}),
    ...(status === 'FAIL' ? { finding: complete ? finding : 'Generated cases were dropped' } : {}),
  });
}

function viewsOf(trace, name) {
  return trace.filter((event) => event.event === name).map(({ event, seq, ...fields }) => fields);
}

async function hostModel(leaf, trace, fixture) {
  if (leaf === 'render-phase') return checkRenderScript(fixture.steps, trace);
  if (leaf === 'effects') return { accepted: matchesEffectFixture(fixture.steps, trace) };
  if (leaf === 'refs') refObservations(fixture.steps, trace);
  if (leaf === 'commit-phase') return checkCommitScript(fixture.steps, trace);
  return { accepted: true };
}

async function gradeHost(variant, leaf, fixture, target = {}) {
  const id = `${leaf}/${fixture.id}/${variant.source}/${variant.mode}/${variant.hostMode}`;
  const sourceTag = fixtureSourceTag(leaf, fixture);
  try {
    if (leaf === 'effects' && !checkEffects(fixture.steps).accepted) {
      return check(id, variant, 'FAIL', { sourceTag, finding: 'Effect fixture is not a model behaviour' });
    }
    if (leaf === 'refs' && !checkRefs(fixture.steps).accepted) {
      return check(id, variant, 'FAIL', { sourceTag, finding: 'Ref fixture is not a model behaviour' });
    }
    const { trace } = await run({ ...variant, leaf, fixture, ...versionField(target) }, target.adapter);
    const result = await hostModel(leaf, trace, fixture);
    if (result.outside || result.unwindSuffix) return check(id, variant, 'FAIL', { sourceTag, finding: `${leaf} fixture was not checked to completion` });
    if (!result.accepted) return check(id, variant, 'FAIL', { sourceTag, finding: `${leaf} trace is not a model behaviour` });
    return check(id, variant, 'PASS', { sourceTag });
  } catch (error) {
    return check(id, variant, 'FAIL', { sourceTag, finding: error.message });
  }
}

export function gradeCommitGenerator(variant, options) {
  return gradeWordGenerator(variant, 'commit-phase', commitAlphabet, commitWordBound, commitWord, options);
}

async function gradeWordGenerator(variant, leaf, alphabet, bound, toFixture, {
  words = [...sequences(bound, alphabet)].filter((word) => word.length > 0),
  mutatedBundle, adapter, expectedVersion,
} = {}) {
  const id = `${leaf}/generated/${variant.source}/${variant.mode}/${variant.hostMode}`;
  const failures = new Map();
  let ran = 0;
  let outside = 0;
  let outsideBound;
  let stutter = 0;
  let unwindSuffix = 0;
  const fixtures = words.map(toFixture);
  const traces = await leafTraces(variant, leaf, fixtures, mutatedBundle, { adapter, expectedVersion });
  for (let index = 0; index < words.length; index += 1) {
    const word = words[index];
    if (!caseOk(traces[index])) {
      failures.set(word.join('/'), { sequence: word, finding: `The ${leaf} driver rejected the word` });
      continue;
    }
    const result = await hostModel(leaf, traces[index], fixtures[index]);
    if (result.unwindSuffix) { unwindSuffix += 1; continue; }
    if (result.stutter) { stutter += 1; continue; }
    if (result.outside) {
      outside += 1;
      if (!result.outsideBound) throw new Error(`Missing outside bound for ${leaf}`);
      outsideBound = result.outsideBound;
      continue;
    }
    ran += 1;
    if (!result.accepted) failures.set(word.join('/'), { sequence: word });
  }
  return generatedCheck(id, variant, bound, words, ran, failures, `Generated ${leaf} trace is not a model behaviour`, { outside, outsideBound, ...(stutter ? { stutter } : {}), ...(leaf === 'render-phase' ? { unwindSuffix } : {}) });
}

const effectBound = 4;

export async function gradeEffectGenerator(variant, {
  mutatedBundle, adapter, expectedVersion,
  words = [...sequences(effectBound, effectsAlphabet)].filter((word) => word.length),
} = {}) {
  const id = `effects/generated/${variant.source}/${variant.mode}/${variant.hostMode}`;
  const inactive = words.filter((word) => !word.some((symbol) => symbol === 'mount' || symbol === 'update'));
  await verifyDisabledWords('effects', 'Effects', 'GeneratedEffectsInput', inactive);
  const fixtures = words.map(prepareEffectsReplay);
  const traces = await leafTraces(variant, 'effects', fixtures.map(({ steps }) => ({ steps })), mutatedBundle, { adapter, expectedVersion });
  const failures = new Map();
  let ran = 0;
  let stutter = 0;
  for (const [index, word] of words.entries()) {
    if (!caseOk(traces[index])) {
      failures.set(word.join('/'), { sequence: word, finding: 'The effect driver rejected the word' });
      continue;
    }
    const fixture = fixtures[index];
    if (fixture.windows.some(({ actions }) => actions)) ran += 1;
    else stutter += 1;
    const result = checkEffectsReplay(fixture, traces[index]);
    if (!result.accepted) failures.set(word.join('/'), { sequence: word, finding: result.finding });
  }
  return generatedCheck(id, variant, effectBound, words, ran, failures,
    'A generated effect trace is not a model behaviour', { stutter, inactiveChecked: inactive.length });
}

const refCache = new Map();

async function gradeRefGenerator(variant, target = {}) {
  const id = `refs/generated/${variant.source}/${variant.mode}/${variant.hostMode}`;
  const words = [...sequences(refWordBound, refAlphabet)].filter((word) => word.length);
  const cases = words.map((word) => ({ word, ...refWordCase(word) }));
  const playable = cases.filter(({ status }) => status !== 'invalid');
  const rejected = cases.filter(({ status }) => status === 'invalid').map(({ word }) => word);
  let outside = 0;
  await verifyDisabledWords('refs', 'Refs', 'GeneratedRefsInput', rejected);
  const traces = await leafTraces(variant, 'refs', playable.map(({ fixture }) => fixture), undefined, target);
  const failures = new Map();
  let ran = 0;
  for (const [index, { word, fixture, status }] of playable.entries()) {
    if (!caseOk(traces[index])) {
      failures.set(word.join('/'), { sequence: word, finding: 'The ref driver rejected the word' });
      continue;
    }
    let model;
    try { model = refObservations(fixture.steps, traces[index]); }
    catch (error) {
      failures.set(word.join('/'), { sequence: word, finding: error.message });
      continue;
    }
    if (status === 'outside') {
      outside += 1;
      if (!observesFourthRegistration(model)) {
        failures.set(word.join('/'), { sequence: word, finding: 'Outside refs input did not observe four consecutive registrations and three cleanups' });
      }
      continue;
    }
    ran += 1;
    const key = JSON.stringify(model);
    if (!refCache.has(key)) refCache.set(key, checkRefs(model).accepted);
    if (!refCache.get(key)) failures.set(word.join('/'), { sequence: word, model });
  }
  return generatedCheck(id, variant, refWordBound, words, ran, failures,
    'A generated ref trace is not a model behaviour', {
      invalid: rejected.length, invalidChecked: rejected.length, outside,
      outsideBound: { constant: 'Limit', value: refRegistrationBound },
    });
}

async function gradeContext(variant, fixture, target = {}) {
  const id = `context/${fixture.id}/${variant.source}/${variant.mode}/${variant.hostMode}`;
  const sourceTag = fixture.sourceTag ?? 'DERIVED';
  try {
    if (!checkContext(fixture.steps).accepted) {
      return check(id, variant, 'FAIL', { sourceTag, finding: 'Context fixture is not a model behaviour' });
    }
    const { trace } = await run({ ...variant, leaf: 'context', fixture, ...versionField(target) }, target.adapter);
    if (!matchesContextFixture(fixture.steps, trace)) {
      return check(id, variant, 'FAIL', { sourceTag, finding: 'Context observations differ from the fixture' });
    }
    return check(id, variant, 'PASS', { sourceTag });
  } catch (error) {
    return check(id, variant, 'FAIL', { sourceTag, finding: error.message });
  }
}
