import { verifyDisabledWords } from './word-guards.mjs';
import { gestureEntry, gestureSkipReason } from './capabilities.mjs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { sequences, shrinkSequence } from './explore.mjs';
import { run } from './run.mjs';
import { fixtures as laneFixtures } from '../tree/l0/lanes/drive.mjs';
import { checkTrace, deferredClassCount, observeLanes, project } from '../tree/l0/lanes/checks.mjs';
import { fixtures as scheduleFixtures, observeGesture } from '../tree/l0/root-schedule/drive.mjs';
import { project as projectSchedule } from '../tree/l0/root-schedule/checks.mjs';
import { checkScheduleTrace } from '../tree/l0/root-schedule/host-trace.mjs';
import { fixtures as contextFixtures } from '../tree/l0/context/drive.mjs';
import { fixtures as schedulerFixtures, replay as replayScheduler } from '../tree/l0/scheduler/drive.mjs';
import { checkRenderTrace, renderViews } from '../tree/l0/render-phase/host-trace.mjs';
import { checkCommitTrace, commitPhases } from '../tree/l0/commit-phase/host-trace.mjs';
import { fixtures as effectFixtures } from '../tree/l0/effects/drive.mjs';
import { checkFixture as checkEffects } from '../tree/l0/effects/checks.mjs';
import { checkFixture as checkContext } from '../tree/l0/context/checks.mjs';
import { fixtures as refFixtures } from '../tree/l0/refs/drive.mjs';
import { checkFixture as checkRefs } from '../tree/l0/refs/checks.mjs';

const require = createRequire(fileURLToPath(new URL('../harness/package.json', import.meta.url)));
const laneAlphabet = ['mark', 'ping', 'suspend', 'expire', 'select'];
const schedulerAlphabet = ['schedule', 'advance', 'yield', 'cancel'];
// `transition` names the second update so one word can schedule sync and a
// transition on one root. `schedule` stays the sync update. Length stays 4.
const scheduleAlphabet = ['schedule', 'transition', 'flush', 'continue'];
export const laneBound = 4;
export const schedulerBound = 4;
export const scheduleBound = 4;

function pinnedScheduler(mode) {
  const file = fileURLToPath(new URL(
    `../.react/source/build/node_modules/scheduler/cjs/scheduler-unstable_mock.${mode}.js`,
    import.meta.url,
  ));
  return require(file);
}

function releaseScheduler(mode) {
  return require(require.resolve(`scheduler/cjs/scheduler-unstable_mock.${mode}.js`));
}

function schedulerFor(variant) {
  return variant.source === 'main' ? pinnedScheduler(variant.mode) : releaseScheduler(variant.mode);
}

function check(id, variant, status, extra = {}) {
  return {
    id, sourceTag: 'DERIVED', level: 'MUST', ...variant, status, ...extra,
  };
}

export async function gradeLeaves(variant, leaves = null) {
  const want = (name) => !leaves || leaves.has(name);
  const checks = [];
  if (variant.source === 'main' && want('lanes')) {
    for (const fixture of laneFixtures) {
      checks.push(await gradeLane(variant, fixture));
    }
    checks.push(await gradeLaneGenerator(variant));
  }
  if (want('scheduler')) {
    for (const fixture of schedulerFixtures) checks.push(gradeScheduler(variant, fixture));
    checks.push(gradeSchedulerGenerator(variant));
  }
  if (want('root-schedule')) {
    for (const fixture of scheduleFixtures) checks.push(await gradeSchedule(variant, fixture));
    checks.push(await gradeScheduleGenerator(variant));
  }
  if (want('context')) {
    for (const fixture of contextFixtures) checks.push(await gradeContext(variant, fixture));
  }
  if (want('render-phase')) {
    for (const fixture of renderFixtures) checks.push(await gradeHost(variant, 'render-phase', fixture));
    checks.push(await gradeWordGenerator(variant, 'render-phase', renderAlphabet, 4, renderWord));
  }
  if (want('commit-phase')) {
    for (const fixture of commitFixtures) checks.push(await gradeHost(variant, 'commit-phase', fixture));
    checks.push(await gradeWordGenerator(variant, 'commit-phase', commitAlphabet, 4, commitWord));
  }
  if (want('effects')) {
    for (const fixture of effectFixtures) checks.push(await gradeHost(variant, 'effects', fixture));
    checks.push(await gradeEffectGenerator(variant));
  }
  if (want('refs')) {
    for (const fixture of refFixtures) checks.push(await gradeHost(variant, 'refs', fixture));
    checks.push(await gradeRefGenerator(variant));
  }
  return checks;
}

const renderFixtures = [
  { id: 'chain-begins-outer-first', steps: [{ op: 'begin' }] },
  { id: 'yield-leaves-work', steps: [{ op: 'yield' }, { op: 'complete' }] },
  { id: 'unwind-drops-the-commit', steps: [{ op: 'unwind' }] },
];
const renderAlphabet = ['begin', 'complete', 'yield', 'unwind', 'restart'];
const commitFixtures = [
  { id: 'sync-layout-before-passive', steps: [{ op: 'begin', lane: 'sync' }] },
  { id: 'transition-then-passive', steps: [{ op: 'begin', lane: 'concurrent' }, { op: 'flush' }] },
  { id: 'next-commit-follows', steps: [{ op: 'again' }] },
  { id: 'passive-before-next-commit', steps: [{ op: 'begin', lane: 'concurrent' }, { op: 'pause' }, { op: 'again' }] },
  { id: 'passive-owed-before-next-commit', steps: [{ op: 'begin', lane: 'concurrent' }, { op: 'pause' }, { op: 'discrete' }] },
];
const commitAlphabet = ['begin', 'layout', 'flush', 'again'];

function renderWord(word) {
  return { steps: word.map((op) => ({ op })) };
}

function commitWord(word) {
  return {
    steps: word.map((symbol) => symbol === 'begin'
      ? { op: 'begin', lane: 'concurrent' }
      : { op: symbol === 'again' ? 'again' : symbol }),
  };
}

async function gradeLane(variant, fixture) {
  const id = `lanes/${fixture.id}/${variant.source}/${variant.mode}/${variant.hostMode}`;
  try {
    const { trace } = await run({ ...variant, leaf: 'lanes', fixture });
    const steps = project(trace);
    const { accepted } = await checkTrace(steps);
    return check(id, variant, accepted ? 'PASS' : 'FAIL', {
      sourceTag: fixture.sourceTag ?? 'DERIVED',
      ...(accepted ? {} : { finding: 'Lane projection is not a model behaviour', steps }),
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
  const traces = await leafTraces(variant, 'lanes', words.map(laneSteps));
  const failures = new Map();
  let ran = 0;
  let outside = 0;
  for (let index = 0; index < words.length; index += 1) {
    const word = words[index];
    const trace = traces[index];
    if (!caseOk(trace)) {
      failures.set(word.join('/'), { sequence: word, finding: 'The lane driver rejected the word' });
      continue;
    }
    let observed;
    try { observed = observeLanes(trace); } catch (error) {
      failures.set(word.join('/'), { sequence: word, finding: error.message });
      continue;
    }
    if (observed.outside) { outside += 1; continue; }
    ran += 1;
    if (!(await laneAccepted(observed.steps))) failures.set(word.join('/'), { sequence: word, steps: observed.steps });
  }
  return generatedCheck(id, variant, laneBound, words, ran, failures, 'A generated lane trace is not a model behaviour', {
    outside, invalidChecked: 0, outsideBound: { constant: 'DeferredClassCount', value: deferredClassCount },
  });
}

function gradeScheduler(variant, fixture) {
  const id = `scheduler/${fixture.id}/${variant.source}/${variant.mode}/${variant.hostMode}`;
  try {
    const log = replayScheduler(fixture, schedulerFor(variant));
    const accepted = log.join() === fixture.expected.join();
    return check(id, variant, accepted ? 'PASS' : 'FAIL', {
      sourceTag: fixture.sourceTag ?? 'DERIVED',
      ...(accepted ? { log } : { finding: 'Scheduler log differs from the fixture', log, expected: fixture.expected }),
    });
  } catch (error) {
    return check(id, variant, 'FAIL', { finding: error.message });
  }
}

function schedulerWord(word) {
  let count = 0;
  const steps = word.map((symbol) => {
    if (symbol === 'schedule') {
      count += 1;
      return { op: 'schedule', id: `t${count}`, priority: count % 2 ? 'user-blocking' : 'normal', collect: true };
    }
    if (symbol === 'advance') return { op: 'advance', by: 5, collect: true };
    if (symbol === 'yield') return { op: 'yield', collect: true };
    return { op: 'cancel', id: `t${Math.max(count, 1)}`, collect: true };
  });
  steps.push({ op: 'flush', collect: true });
  return { id: 'generated', steps };
}

function gradeSchedulerGenerator(variant) {
  const id = `scheduler/generated/${variant.source}/${variant.mode}/${variant.hostMode}`;
  const reference = variant.source === 'main' ? null : pinnedScheduler(variant.mode);
  const words = [...sequences(schedulerBound, schedulerAlphabet)];
  const failures = new Map();
  let ran = 0;
  let invalid = 0;
  for (const word of words) {
    let seenSchedule = false;
    const grammar = word.every((symbol) => {
      if (symbol === 'cancel' && !seenSchedule) return false;
      if (symbol === 'schedule') seenSchedule = true;
      return true;
    });
    if (!grammar) { invalid += 1; continue; }
    const fixture = schedulerWord(word);
    let observed;
    let baseline;
    try {
      observed = replayScheduler(fixture, schedulerFor(variant)).join(',');
      baseline = reference ? replayScheduler(fixture, reference).join(',') : observed;
    } catch (error) {
      failures.set(word.join('/'), { sequence: word, finding: error.message });
      continue;
    }
    ran += 1;
    if (observed !== baseline) failures.set(word.join('/'), { sequence: word, observed, baseline });
  }
  const counterexamples = [];
  for (const failure of failures.values()) {
    const shrunk = shrinkSequence(failure.sequence, (shorter) => failures.has(shorter.join('/')));
    const key = shrunk.join('/');
    if (!counterexamples.some((item) => item.sequence.join('/') === key)) counterexamples.push(failures.get(key));
  }
  const complete = ran + invalid === words.length;
  return check(id, variant, counterexamples.length || !complete ? 'FAIL' : 'PASS', {
    bound: schedulerBound, words: words.length, ran, invalid, mismatches: counterexamples.length, counterexamples,
    ...(counterexamples.length || !complete ? { finding: complete ? 'Generated scheduler log differs from pinned main' : 'Generated cases were dropped' } : {}),
  });
}

async function gradeSchedule(variant, fixture) {
  const id = `root-schedule/${fixture.id}/${variant.source}/${variant.mode}/${variant.hostMode}`;
  const sourceTag = fixture.sourceTag ?? 'DERIVED';
  if (fixture.gesture && variant.source !== 'main') {
    return check(id, variant, 'SKIP', {
      sourceTag,
      capability: gestureEntry, reason: gestureSkipReason,
    });
  }
  try {
    const trace = fixture.gesture
      ? await observeGesture(variant.mode, variant.hostMode, fixture)
      : (await run({ ...variant, leaf: 'root-schedule', fixture })).trace;
    const { accepted } = await checkScheduleTrace(fixture, trace);
    return check(id, variant, accepted ? 'PASS' : 'FAIL', {
      sourceTag,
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
  let callback = false;
  let flushed = false;
  for (const symbol of word) {
    if (symbol === 'schedule' || symbol === 'transition') {
      if (callback) return false;
      const next = symbol === 'schedule' ? 'sync' : 'concurrent';
      if (lane === 'none' || lane === next) lane = next;
      else if (lane === 'sync' || lane === 'concurrent' || lane === 'both') lane = 'both';
      waiting = true;
    } else if (symbol === 'flush') {
      if (!waiting || callback) return false;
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
      if (!flushed || waiting || callback) return false;
      if (task) callback = true;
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

async function gradeScheduleGenerator(variant) {
  const id = `root-schedule/generated/${variant.source}/${variant.mode}/${variant.hostMode}`;
  const words = [...sequences(scheduleBound, scheduleAlphabet)];
  const runnable = words.filter(scheduleGrammar);
  const rejected = words.filter((word) => !scheduleGrammar(word));
  const invalid = rejected.length;
  await verifyDisabledWords('root-schedule', 'RootSchedule', 'GeneratedScheduleInput', rejected);
  const fixtures = runnable.map(scheduleSteps);
  const observed = await leafTraces(variant, 'root-schedule', fixtures);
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
    if (!(await checkScheduleTrace(fixture, observed[index])).accepted) {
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

async function leafTraces(variant, leaf, cases) {
  const traces = [];
  for (let start = 0; start < cases.length; start += 80) {
    const group = cases.slice(start, start + 80);
    const { trace } = await run({ ...variant, leaf, leafCases: group });
    const split = splitCases(trace);
    if (split.length !== group.length) throw new Error(`${leaf} explore returned ${split.length} of ${group.length}`);
    traces.push(...split);
  }
  return traces;
}

function generatedCheck(id, variant, bound, words, ran, failures, finding, counts = {}) {
  const invalid = counts.invalid ?? 0;
  const outside = counts.outside ?? 0;
  const counterexamples = [];
  for (const failure of failures.values()) {
    const shrunk = shrinkSequence(failure.sequence, (shorter) => failures.has(shorter.join('/')));
    const key = shrunk.join('/');
    if (!counterexamples.some((item) => item.sequence.join('/') === key)) counterexamples.push(failures.get(key));
  }
  const complete = ran + invalid + outside === words.length;
  const status = counterexamples.length === 0 && complete ? 'PASS' : 'FAIL';
  return check(id, variant, status, {
    bound, words: words.length, ran, invalid, outside, mismatches: counterexamples.length, counterexamples,
    ...(counts.invalidChecked !== undefined ? { invalidChecked: counts.invalidChecked } : {}),
    ...(counts.outsideBound ? { outsideBound: counts.outsideBound } : {}),
    ...(status === 'FAIL' ? { finding: complete ? finding : 'Generated cases were dropped' } : {}),
  });
}

function viewsOf(trace, name) {
  return trace.filter((event) => event.event === name).map(({ event, seq, ...fields }) => fields);
}

async function hostModel(leaf, trace) {
  if (leaf === 'render-phase') return checkRenderTrace(renderViews(trace));
  if (leaf === 'commit-phase') return checkCommitTrace(commitPhases(trace));
  return { accepted: true };
}

async function gradeHost(variant, leaf, fixture) {
  const id = `${leaf}/${fixture.id}/${variant.source}/${variant.mode}/${variant.hostMode}`;
  const sourceTag = fixture.sourceTag ?? 'DERIVED';
  try {
    if (leaf === 'effects' && !checkEffects(fixture.steps).accepted) {
      return check(id, variant, 'FAIL', { sourceTag, finding: 'Effect fixture is not a model behaviour' });
    }
    if (leaf === 'refs' && !checkRefs(fixture.steps).accepted) {
      return check(id, variant, 'FAIL', { sourceTag, finding: 'Ref fixture is not a model behaviour' });
    }
    const { trace } = await run({ ...variant, leaf, fixture });
    const result = await hostModel(leaf, trace);
    if (result.outside) return check(id, variant, 'FAIL', { sourceTag, finding: `${leaf} fixture is outside the model bound` });
    if (!result.accepted) return check(id, variant, 'FAIL', { sourceTag, finding: `${leaf} trace is not a model behaviour` });
    return check(id, variant, 'PASS', { sourceTag });
  } catch (error) {
    return check(id, variant, 'FAIL', { sourceTag, finding: error.message });
  }
}

async function gradeWordGenerator(variant, leaf, alphabet, bound, toFixture) {
  const id = `${leaf}/generated/${variant.source}/${variant.mode}/${variant.hostMode}`;
  const words = [...sequences(bound, alphabet)].filter((word) => word.length > 0);
  const traces = await leafTraces(variant, leaf, words.map(toFixture));
  const failures = new Map();
  let ran = 0;
  let outside = 0;
  for (let index = 0; index < words.length; index += 1) {
    const word = words[index];
    if (!caseOk(traces[index])) {
      failures.set(word.join('/'), { sequence: word, finding: `The ${leaf} driver rejected the word` });
      continue;
    }
    const result = await hostModel(leaf, traces[index]);
    if (result.outside) { outside += 1; continue; }
    ran += 1;
    if (!result.accepted) failures.set(word.join('/'), { sequence: word });
  }
  return generatedCheck(id, variant, bound, words, ran, failures, `Generated ${leaf} trace is not a model behaviour`, { outside });
}

const effectCache = new Map();

function effectSteps(word) {
  const steps = [{ op: 'arrange', k0: 'layout', k1: 'none', k2: 'none' }];
  for (const symbol of word) {
    if (symbol === 'mount' || symbol === 'update' || symbol === 'unmount') {
      if (symbol === 'mount') steps.push({ op: 'mount', d0: 1 });
      else if (symbol === 'update') steps.push({ op: 'update', d0: 2 });
      else steps.push({ op: 'unmount' });
      steps.push({ op: 'passive' });
    } else steps.push({ op: 'passive' });
  }
  return { steps };
}

function effectModel(steps, trace) {
  const lists = trace.filter((event) => event.event === 'host:effects-layout' || event.event === 'host:effects-passive');
  const model = [];
  let cursor = 0;
  for (const step of steps) {
    if (step.op === 'arrange') { model.push(step); continue; }
    const found = lists[cursor++];
    if (!found) return null;
    const [e0, e1, e2, e3, e4, e5] = found.codes;
    model.push({ ...step, e0, e1, e2, e3, e4, e5 });
  }
  return lists.length === cursor ? model : null;
}

async function gradeEffectGenerator(variant) {
  const id = `effects/generated/${variant.source}/${variant.mode}/${variant.hostMode}`;
  const alphabet = ['mount', 'update', 'unmount', 'flush'];
  const words = [...sequences(4, alphabet)].filter((word) => word.length > 0);
  const runnable = words.filter((word) => word.some((symbol) => symbol === 'mount' || symbol === 'update'));
  const invalid = words.length - runnable.length;
  const fixtures = runnable.map(effectSteps);
  const traces = await leafTraces(variant, 'effects', fixtures);
  const failures = new Map();
  let ran = 0;
  for (const [index, word] of runnable.entries()) {
    if (!caseOk(traces[index])) {
      failures.set(word.join('/'), { sequence: word, finding: 'The effect driver rejected the word' });
      continue;
    }
    const model = effectModel(fixtures[index].steps, traces[index]);
    if (!model) {
      failures.set(word.join('/'), { sequence: word, finding: 'The effect trace did not match the word' });
      continue;
    }
    let seenMount = false;
    const meaningful = [];
    for (const step of model) {
      if (step.op === 'arrange') { meaningful.push(step); continue; }
      const codes = [step.e0, step.e1, step.e2, step.e3, step.e4, step.e5];
      const empty = codes.every((code) => !code);
      if (step.op === 'passive') {
        if (empty && (!seenMount || meaningful.at(-1)?.op === 'passive')) continue;
        meaningful.push(step);
        continue;
      }
      if (empty) continue;
      let op = step.op;
      if (!seenMount) op = 'mount';
      else if (op === 'mount') op = 'update';
      seenMount = true;
      meaningful.push({ ...step, op });
    }
    if (!meaningful.some((step) => step.op === 'mount')) {
      failures.set(word.join('/'), { sequence: word, finding: 'The effect trace never mounted' });
      continue;
    }
    const end = meaningful.findIndex((step) => step.op === 'unmount');
    const traced = end === -1 ? meaningful : meaningful.slice(0, end + 1);
    ran += 1;
    const key = JSON.stringify(traced);
    if (!effectCache.has(key)) {
      try { effectCache.set(key, checkEffects(traced).accepted); }
      catch { effectCache.set(key, false); }
    }
    if (!effectCache.get(key)) failures.set(word.join('/'), { sequence: word });
  }
  return generatedCheck(id, variant, 4, words, ran, failures, 'A generated effect trace is not a model behaviour', { invalid });
}

function refSteps(word) {
  const imperative = word.includes('handle');
  return {
    steps: word.map((symbol) => {
      if (symbol === 'mount') return { op: 'mount', kind: imperative ? 'imperative' : 'object' };
      if (symbol === 'update') return { op: 'retarget', kind: 'callback' };
      if (symbol === 'unmount') return { op: 'unmount' };
      return { op: 'replaceHandle', handle: 'h2' };
    }),
  };
}

const refCache = new Map();

async function gradeRefGenerator(variant) {
  const id = `refs/generated/${variant.source}/${variant.mode}/${variant.hostMode}`;
  const alphabet = ['mount', 'update', 'unmount', 'handle'];
  const words = [...sequences(4, alphabet)].filter((word) => word.length > 0);
  const runnable = words.filter(refGrammar);
  const rejected = words.filter((word) => !refGrammar(word));
  const invalid = rejected.length;
  await verifyDisabledWords('refs', 'Refs', 'GeneratedRefsInput', rejected);
  const fixtures = runnable.map(refSteps);
  const traces = await leafTraces(variant, 'refs', fixtures);
  const failures = new Map();
  let ran = 0;
  for (const [index, word] of runnable.entries()) {
    if (!caseOk(traces[index])) {
      failures.set(word.join('/'), { sequence: word, finding: 'The ref driver rejected the word' });
      continue;
    }
    const commits = traces[index].filter((event) => event.event === 'host:ref-commit');
    if (commits.length !== fixtures[index].steps.length) {
      failures.set(word.join('/'), { sequence: word, finding: 'The ref trace length differs from the word' });
      continue;
    }
    const model = fixtures[index].steps.map((step, stepIndex) => ({ ...step, ...commits[stepIndex] }));
    ran += 1;
    const key = JSON.stringify(model.map(({ op, kind, handle, attached, held, cleanup, registered, ran: times }) =>
      ({ op, kind, handle, attached, held, cleanup, registered, ran: times })));
    const deduped = JSON.parse(key).filter((step, stepIndex, all) =>
      stepIndex === 0 || JSON.stringify(step) !== JSON.stringify(all[stepIndex - 1]));
    const dedupedKey = JSON.stringify(deduped);
    if (!refCache.has(dedupedKey)) {
      try { refCache.set(dedupedKey, checkRefs(deduped).accepted); }
      catch { refCache.set(dedupedKey, false); }
    }
    if (!refCache.get(dedupedKey)) failures.set(word.join('/'), { sequence: word });
  }
  return generatedCheck(id, variant, 4, words, ran, failures, 'A generated ref trace is not a model behaviour', { invalid, invalidChecked: invalid });
}

function refGrammar(word) {
  let mounted = false;
  const imperative = word.includes('handle');
  for (const symbol of word) {
    if (symbol === 'mount') {
      if (mounted) return false;
      mounted = true;
    } else if (symbol === 'update') {
      if (!mounted || imperative) return false;
    } else if (symbol === 'unmount') {
      if (!mounted) return false;
      mounted = false;
    } else if (!mounted) return false;
  }
  return word.includes('mount');
}

async function gradeContext(variant, fixture) {
  const id = `context/${fixture.id}/${variant.source}/${variant.mode}/${variant.hostMode}`;
  const sourceTag = fixture.sourceTag ?? 'DERIVED';
  try {
    if (!checkContext(fixture.steps).accepted) {
      return check(id, variant, 'FAIL', { sourceTag, finding: 'Context fixture is not a model behaviour' });
    }
    await run({ ...variant, leaf: 'context', fixture });
    return check(id, variant, 'PASS', { sourceTag });
  } catch (error) {
    return check(id, variant, 'FAIL', { sourceTag, finding: error.message });
  }
}
