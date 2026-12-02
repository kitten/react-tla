import { readFileSync } from 'node:fs';
import { check } from 'tla-ts';

const assets = new URL('./', import.meta.url);
const scheduleModel = readFileSync(new URL('RootSchedule.tla', assets), 'utf8');
const hostSchedule = readFileSync(new URL('HostSchedule.tla', assets), 'utf8');
const hostConfig = [
  'INIT HostInit',
  'NEXT HostNext',
  'CHECK_DEADLOCK FALSE',
  'INVARIANTS WellTyped NeverAccepted',
  '',
].join('\n');
const blank = {
  op: 'update', root: 'r1', lane: 'none', outcome: 'same',
  pending: false, eagerBailout: false, resumed: false, rendered1: false, rendered2: false, saw: true,
  claimsTransition: false, inspectGesture: false, gestureWalk: 0, task1: false, task2: false,
};

function record(step) {
  const value = { ...blank, ...step };
  const body = Object.entries(value).map(([name, entry]) => {
    const printed = typeof entry === 'boolean' ? (entry ? 'TRUE' : 'FALSE') : JSON.stringify(entry);
    return `${name} |-> ${printed}`;
  }).join(', ');
  return `[${body}]`;
}

function validView(seen, op, root) {
  return seen?.op === op && seen.root === root &&
    (seen.pending === 0 || seen.pending === 1) && typeof seen.log === 'string';
}

function microtaskRenders(log, gesture, texts) {
  const entries = log ? log.split('|') : [];
  const roots = new Set();
  let gestureCount = 0;
  for (let i = 0; i < entries.length; i += 1) {
    const entry = entries[i];
    if (gesture && /^r1:gesture:(mounted|discrete)$/.test(entry)) {
      gestureCount += 1;
      continue;
    }
    const root = entry.slice(0, 2);
    const text = texts.get(root);
    if (text === undefined || roots.has(root)) return null;
    if (gesture) {
      if (entry !== (root === 'r1' ? `r1:mounted:${text}` : `r2:${text}`)) return null;
    } else {
      if (entry !== `${root}:parent` || entries[++i] !== `${root}:${text}`) return null;
    }
    roots.add(root);
  }
  return { rendered1: roots.has('r1'), rendered2: roots.has('r2'), gestureCount };
}

export function scheduleScript(fixture, trace) {
  const views = trace.filter((event) => event.event === 'host:schedule-view');
  let view = 0;
  const steps = [];
  const texts = new Map();
  const invalid = { steps: [], invalid: true };
  const committed = new Map();
  let eagerBailout = false;
  const generated = fixture.id === 'generated';
  for (const step of fixture.steps) {
    const root = step.root ?? 'r1';
    if (step.op === 'update') {
      const lane = ['blocking', 'default'].includes(step.lane) ? 'ordinary' : step.lane;
      const claimsTransition = lane === 'gesture' || lane === 'concurrent';
      // This fixture writes its root ID again, not a new state value.
      if (generated && lane === 'sync' && committed.get(root) === root) {
        eagerBailout = true;
        continue;
      }
      eagerBailout = false;
      if (lane === 'sync') texts.set(root, fixture.gesture ? 'discrete' : root);
      if (lane === 'ordinary') texts.set(root, step.lane);
      steps.push({ op: 'update', root, lane, claimsTransition });
      continue;
    }

    const seen = views[view++];
    if (!validView(seen, step.op, root)) return invalid;
    if (step.op === 'microtask') {
      const renders = microtaskRenders(seen.log, fixture.gesture, texts);
      if (!renders) return invalid;
      let gestureWalk = 0;
      if (fixture.gesture) {
        if (!Array.isArray(seen.walks) || !seen.walks.length ||
            typeof seen.task1 !== 'boolean' || typeof seen.task2 !== 'boolean' ||
            !seen.walks.every((walk) => typeof walk?.gesture === 'boolean' &&
              Array.isArray(walk.log) && walk.log.every((entry) => typeof entry === 'string')) ||
            seen.walks.flatMap((walk) => walk.log).join('|') !== seen.log ||
            seen.walks.filter((walk) => walk.gesture).length !== renders.gestureCount) return invalid;
        const last = seen.walks.at(-1);
        if (last.r1?.task !== seen.task1 || last.r2?.task !== seen.task2 ||
            seen.walks.slice(1).some((walk) => walk.log.some((entry) => !entry.startsWith('r1:gesture:')))) {
          return invalid;
        }
        gestureWalk = seen.walks.findIndex((walk) => walk.gesture) + 1;
        if (renders.gestureCount > 1 || seen.gesture !== Number(gestureWalk !== 0) ||
            seen.walks.some((walk) => walk.gesture !== walk.log.some((entry) => entry.startsWith('r1:gesture:')))) {
          return invalid;
        }
      }
      steps.push({
        op: 'microtask', eagerBailout, pending: seen.pending === 1,
        rendered1: renders.rendered1, rendered2: renders.rendered2,
        inspectGesture: Boolean(fixture.gesture), gestureWalk,
        task1: seen.task1 ?? false, task2: seen.task2 ?? false,
      });
      for (const id of ['r1', 'r2']) {
        if (renders[id === 'r1' ? 'rendered1' : 'rendered2']) {
          committed.set(id, texts.get(id));
          texts.delete(id);
        }
      }
      eagerBailout = false;
    } else if (generated && step.op === 'yield') {
      if (!['', 'r1:parent', 'r1:r1'].includes(seen.log)) return invalid;
      steps.push({ op: 'yield', pending: seen.pending === 1, saw: seen.log !== '', resumed: seen.log === 'r1:r1' });
    } else if (fixture.id !== 'continuation-same-node') {
      return invalid;
    }
  }
  if (fixture.id === 'continuation-same-node') {
    const expected = [
      ['yield', 'r1:parent', 1], ['resume', 'r1:r1', 1], ['yield', '', 0],
      ['preempt', '', 1], ['resume', 'r1:parent|r1:preempt', 0],
    ];
    if (views.length !== expected.length + 1 || expected.some(([op, log, pending], index) => {
      const seen = views[index + 1];
      return seen.op !== op || seen.log !== log || seen.pending !== pending;
    })) return invalid;
    steps.push({ op: 'begin' }, { op: 'finish' }, { op: 'expect' });
  }
  if (view !== views.length) return { steps: [], invalid: true };
  return { steps, invalid: false };
}

export async function checkScheduleTrace(fixture, trace) {
  const script = scheduleScript(fixture, trace);
  if (script.invalid || !script.steps.length) return { accepted: false, invalid: true };
  const observation = [
    '---- MODULE ScheduleObservation ----',
    `Steps == <<${script.steps.map(record).join(',\n  ')}>>`,
    '====',
    '',
  ].join('\n');
  const result = await check({
    source: hostSchedule,
    config: hostConfig,
    workers: 1,
    loadModule: (name) => ({ RootSchedule: scheduleModel, ScheduleObservation: observation })[name],
  });
  const accepted = result.status === 'invariant-violation' && result.violation?.name === 'NeverAccepted';
  if (!accepted && result.status !== 'success') {
    throw new Error(`Schedule trace checker ${result.status}: ${result.failure?.message ?? result.violation?.name}`);
  }
  return { accepted };
}

// The release is an observed control, not another run of the experimental model.
export async function checkClaimedOrdinaryTrace(fixture, trace, source) {
  const views = trace.filter((event) => event.event === 'host:schedule-view');
  const lane = fixture.steps[0]?.lane;
  const ordinary = { default: 32, blocking: 8 }[lane];
  if (!ordinary || views.length !== 1 || !['main', 'release'].includes(source)) return { accepted: false };
  const seen = views[0];
  const experimental = source === 'main';
  if (!validView(seen, 'microtask', 'r1') || seen.pending !== 1 ||
      seen.log !== (experimental ? `r1:parent|r1:${lane}` : '') ||
      seen.task1 !== true || seen.task2 !== false || seen.lanes2 !== 0 ||
      seen.lanes1 !== (experimental ? 256 : 256 | ordinary)) return { accepted: false };
  return experimental ? checkScheduleTrace(fixture, trace) : { accepted: true };
}
