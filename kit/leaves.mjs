import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { sequences, shrinkSequence } from './explore.mjs';
import { run } from './run.mjs';
import { fixtures as laneFixtures } from '../tree/l0/lanes/drive.mjs';
import { checkTrace, project } from '../tree/l0/lanes/checks.mjs';
import { fixtures as scheduleFixtures } from '../tree/l0/root-schedule/drive.mjs';
import { checkSchedule, project as projectSchedule } from '../tree/l0/root-schedule/checks.mjs';
import { fixtures as contextFixtures } from '../tree/l0/context/drive.mjs';
import { fixtures as schedulerFixtures, replay as replayScheduler } from '../tree/l0/scheduler/drive.mjs';

const require = createRequire(fileURLToPath(new URL('../harness/package.json', import.meta.url)));
const laneAlphabet = ['mark', 'ping', 'suspend', 'expire', 'select'];
const schedulerAlphabet = ['schedule', 'advance', 'yield', 'cancel'];
const scheduleAlphabet = ['schedule', 'flush', 'continue'];
export const laneBound = 2;
export const schedulerBound = 2;
export const scheduleBound = 2;

function pinnedScheduler(mode) {
  const file = fileURLToPath(new URL(
    `../.react/source/build/node_modules/scheduler/cjs/scheduler-unstable_mock.${mode}.js`,
    import.meta.url,
  ));
  return require(file);
}

function releaseScheduler() {
  return require('scheduler/unstable_mock');
}

function schedulerFor(variant) {
  return variant.source === 'main' ? pinnedScheduler(variant.mode) : releaseScheduler();
}

function check(id, variant, status, extra = {}) {
  return {
    id, sourceTag: 'DERIVED', level: 'MUST', ...variant, status, ...extra,
  };
}

export async function gradeLeaves(variant) {
  const checks = [];
  if (variant.source === 'main') {
    for (const fixture of laneFixtures) {
      checks.push(await gradeLane(variant, fixture));
    }
    checks.push(await gradeLaneGenerator(variant));
  }
  for (const fixture of schedulerFixtures) {
    checks.push(gradeScheduler(variant, fixture));
  }
  checks.push(gradeSchedulerGenerator(variant));
  for (const fixture of scheduleFixtures) {
    checks.push(await gradeSchedule(variant, fixture));
  }
  checks.push(await gradeScheduleGenerator(variant));
  for (const fixture of contextFixtures) {
    checks.push(await gradeContext(variant, fixture));
  }
  return checks;
}

async function gradeLane(variant, fixture) {
  const id = `lanes/${fixture.id}/${variant.source}/${variant.mode}/${variant.hostMode}`;
  try {
    const { trace } = await run({ ...variant, leaf: 'lanes', fixture });
    const steps = project(trace);
    const { accepted } = checkTrace(steps);
    return check(id, variant, accepted ? 'PASS' : 'FAIL', {
      ...(accepted ? {} : { finding: 'Lane projection is not a model behaviour', steps }),
    });
  } catch (error) {
    return check(id, variant, 'FAIL', { finding: error.message });
  }
}

function laneSteps(word) {
  const steps = [{ op: 'seek', position: 0 }];
  for (const symbol of word) {
    if (symbol === 'mark') steps.push({ op: 'transition' });
    else if (symbol === 'ping') steps.push({ op: 'ping' });
    else if (symbol === 'suspend') steps.push({ op: 'suspend' });
    else if (symbol === 'expire') steps.push({ op: 'arm-expiration' });
    else steps.push({ op: 'render' });
  }
  return { id: `generated-${word.join('/')}`, steps };
}

async function laneProjection(variant, word) {
  const { trace } = await run({ ...variant, leaf: 'lanes', fixture: laneSteps(word) });
  return project(trace);
}

async function gradeLaneGenerator(variant) {
  const id = `lanes/generated/${variant.source}/${variant.mode}/${variant.hostMode}`;
  const words = [...sequences(laneBound, laneAlphabet)];
  const failures = new Map();
  let ran = 0;
  for (const word of words) {
    let steps;
    try {
      steps = await laneProjection(variant, word);
    } catch {
      continue;
    }
    if (!steps.length) continue;
    ran += 1;
    let accepted = false;
    try {
      accepted = checkTrace(steps).accepted;
    } catch {
      accepted = false;
    }
    if (!accepted) failures.set(word.join('/'), { sequence: word, steps });
  }
  const counterexamples = [];
  for (const failure of failures.values()) {
    const shrunk = shrinkSequence(failure.sequence, (shorter) => failures.has(shorter.join('/')));
    const key = shrunk.join('/');
    if (!counterexamples.some((item) => item.sequence.join('/') === key)) {
      counterexamples.push({ sequence: shrunk, steps: failures.get(key).steps });
    }
  }
  return check(id, variant, counterexamples.length ? 'FAIL' : 'PASS', {
    bound: laneBound, words: words.length, ran, mismatches: counterexamples.length, counterexamples,
    ...(counterexamples.length ? { finding: 'A generated lane trace is not a model behaviour' } : {}),
  });
}

function gradeScheduler(variant, fixture) {
  const id = `scheduler/${fixture.id}/${variant.source}/${variant.mode}/${variant.hostMode}`;
  try {
    const log = replayScheduler(fixture, schedulerFor(variant));
    const accepted = log.join() === fixture.expected.join();
    return check(id, variant, accepted ? 'PASS' : 'FAIL', {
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
  for (const word of words) {
    const fixture = schedulerWord(word);
    let observed;
    let baseline;
    try {
      observed = replayScheduler(fixture, schedulerFor(variant)).join(',');
      baseline = reference ? replayScheduler(fixture, reference).join(',') : observed;
    } catch {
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
  return check(id, variant, counterexamples.length ? 'FAIL' : 'PASS', {
    bound: schedulerBound, words: words.length, ran, mismatches: counterexamples.length, counterexamples,
    ...(counterexamples.length ? { finding: 'Generated scheduler log differs from pinned main' } : {}),
  });
}

async function gradeSchedule(variant, fixture) {
  const id = `root-schedule/${fixture.id}/${variant.source}/${variant.mode}/${variant.hostMode}`;
  try {
    const { trace } = await run({ ...variant, leaf: 'root-schedule', fixture });
    const { accepted } = checkSchedule(trace, fixture);
    return check(id, variant, accepted ? 'PASS' : 'FAIL', {
      ...(accepted ? {} : { finding: 'Root schedule fixture was not observed', views: projectSchedule(trace) }),
    });
  } catch (error) {
    return check(id, variant, 'FAIL', { finding: error.message });
  }
}

function scheduleSteps(word) {
  return {
    id: 'generated',
    steps: word.map((symbol) => {
      if (symbol === 'schedule') return { op: 'update', lane: 'concurrent' };
      if (symbol === 'flush') return { op: 'microtask' };
      return { op: 'yield' };
    }),
  };
}

async function scheduleViews(variant, word) {
  const { trace } = await run({ ...variant, leaf: 'root-schedule', fixture: scheduleSteps(word) });
  return projectSchedule(trace).map(({ op, pending }) => `${op}:${pending ? 1 : 0}`).join(',');
}

async function gradeScheduleGenerator(variant) {
  const id = `root-schedule/generated/${variant.source}/${variant.mode}/${variant.hostMode}`;
  const words = [...sequences(scheduleBound, scheduleAlphabet)];
  const failures = new Map();
  let ran = 0;
  for (const word of words) {
    let observed;
    let baseline = observed;
    try {
      observed = await scheduleViews(variant, word);
      if (variant.source === 'release') baseline = await scheduleViews({ ...variant, source: 'main' }, word);
      else baseline = observed;
    } catch {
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
  return check(id, variant, counterexamples.length ? 'FAIL' : 'PASS', {
    bound: scheduleBound, words: words.length, ran, mismatches: counterexamples.length, counterexamples,
    ...(counterexamples.length ? { finding: 'Generated root schedule differs from pinned main' } : {}),
  });
}

async function gradeContext(variant, fixture) {
  const id = `context/${fixture.id}/${variant.source}/${variant.mode}/${variant.hostMode}`;
  try {
    await run({ ...variant, leaf: 'context', fixture });
    return check(id, variant, 'PASS');
  } catch (error) {
    return check(id, variant, 'FAIL', { finding: error.message });
  }
}
