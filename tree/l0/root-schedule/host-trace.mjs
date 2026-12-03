import { readFileSync } from 'node:fs';
import { check } from 'tla-ts';

const assets = new URL('./', import.meta.url);
const scheduleContract = readFileSync(new URL('RootScheduleContract.tla', assets), 'utf8');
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
  claimsTransition: false, inspectGesture: false, gestureWalk: 0,
  inspectTasks: false, task1: false, task2: false, ordinary1: false, ordinary2: false,
  transition1: false, transition2: false, sync1: false, sync2: false, gesture1: false, gesture2: false,
  gestureStarted: false, schedulerGesture: false, drainSaw: false,
  gestureStarts: 0, schedulerStarts: 0, events: [], untilPaint: false, sameTask: false,
  ordered: false, selection: 'default', bail1: false, bail2: false, empty: false,
};

function record(step) {
  const value = { ...blank, ...step };
  const body = Object.entries(value).map(([name, entry]) => {
    const printed = Array.isArray(entry) ? `<<${entry.map((item) => JSON.stringify(item)).join(', ')}>>`
      : typeof entry === 'boolean' ? (entry ? 'TRUE' : 'FALSE') : JSON.stringify(entry);
    return `${name} |-> ${printed}`;
  }).join(', ');
  return `[${body}]`;
}

function validView(seen, op, root) {
  return seen?.op === op && seen.root === root &&
    (seen.pending === 0 || seen.pending === 1) && typeof seen.log === 'string';
}

function microtaskRenders(log, gesture, texts, committed, issued = new Map(), latest = new Map()) {
  const entries = log ? log.split('|') : [];
  const roots = new Set();
  // A flush of re-queued work has no update of its own. It renders the
  // committed value again: a pending transition is not part of it.
  const shown = (root) => committed.get(root) ?? latest.get(root);
  const again = new Set();
  const events = [];
  let gestureCount = 0;
  for (let i = 0; i < entries.length; i += 1) {
    const entry = entries[i];
    // A gesture render shows the committed value. A render in progress can
    // commit a transition with no log, so that value can be any transition
    // of the root.
    if (gesture && (entry === `r1:gesture:${roots.has('r1') ? texts.get('r1') ?? shown('r1') : committed.get('r1') ?? 'mounted'}` ||
        (!roots.has('r1') && entry.startsWith('r1:gesture:') && issued.get('r1')?.has(entry.slice(11))))) {
      gestureCount += 1;
      events.push('gesture');
      continue;
    }
    const root = entry.slice(0, 2);
    const text = texts.get(root) ?? (gesture ? shown(root) : undefined);
    // A flush that re-queues a dropped update renders its root once more.
    if (gesture && roots.has(root) && text !== undefined && !again.has(root) &&
        entry === (root === 'r1' ? `r1:mounted:${text}` : `r2:${text}`)) {
      again.add(root);
      events.push(root);
      continue;
    }
    if (text === undefined || roots.has(root)) return null;
    if (gesture) {
      if (entry !== (root === 'r1' ? `r1:mounted:${text}` : `r2:${text}`)) return null;
    } else {
      if (entry !== `${root}:parent` || entries[++i] !== `${root}:${text}`) return null;
    }
    roots.add(root);
    events.push(root);
  }
  return { rendered1: roots.has('r1'), rendered2: roots.has('r2'), gestureCount, events };
}

function schedulerRenders(log, texts, latest, committed, started = new Map(), issued = new Map()) {
  const events = [];
  const active = new Map(committed);
  const rendered = new Map();
  for (const entry of log ? log.split('|') : []) {
    if (entry === `r1:gesture:${active.get('r1') ?? 'mounted'}`) {
      events.push('gesture');
      continue;
    }
    // A started transition render can commit without logging again.
    if (started.has('r1') && !rendered.has('r1') && entry === `r1:gesture:${started.get('r1')}`) {
      active.set('r1', started.get('r1'));
      rendered.set('r1', started.get('r1'));
      events.push('gesture');
      continue;
    }
    if (!rendered.has('r1') && entry.startsWith('r1:gesture:') && issued.get('r1')?.has(entry.slice(11))) {
      // The render in progress committed this transition with no log.
      active.set('r1', entry.slice(11));
      events.push('gesture');
      continue;
    }
    const root = entry.slice(0, 2);
    if (!['r1', 'r2'].includes(root)) return null;
    const expected = !rendered.has(root) && texts.has(root) ? texts.get(root) : latest.get(root);
    const prefix = root === 'r1' ? 'r1:mounted:' : 'r2:';
    const text = entry.startsWith(prefix) ? entry.slice(prefix.length) : undefined;
    // A transition render in progress excludes later work on its root. It
    // logs the value of one of that root's transitions. A render of
    // re-queued work has no update of its own and shows the committed value.
    if (text === undefined ||
        (text !== expected && text !== active.get(root) && !issued.get(root)?.has(text))) return null;
    events.push(root);
    rendered.set(root, text);
    active.set(root, text);
  }
  return { events, rendered };
}

function laneMask(lanes1, lanes2) {
  return {
    ordinary1: Boolean(lanes1 & 40), ordinary2: Boolean(lanes2 & 40),
    transition1: Boolean(lanes1 & ~106), transition2: Boolean(lanes2 & ~106),
    sync1: Boolean(lanes1 & 2), sync2: Boolean(lanes2 & 2),
    gesture1: Boolean(lanes1 & 64), gesture2: Boolean(lanes2 & 64),
  };
}

// A fixture on the gesture host may still contain no gesture update.
export const onGestureHost = (fixture) => Boolean(fixture.gestureHost ?? fixture.gesture);

export function scheduleScript(fixture, trace) {
  const views = trace.filter((event) => event.event === 'host:schedule-view');
  let view = 0;
  const steps = [];
  const texts = new Map();
  const latest = new Map();
  const invalid = { steps: [], invalid: true };
  const committed = new Map();
  const started = new Map();
  let eagerBailout = false;
  const generated = fixture.id === 'generated';
  const raw = onGestureHost(fixture);
  // The last non-gesture update on each root. A transition render repeats a
  // committed value when a later higher-priority update already committed it.
  const lastLane = new Map();
  const issued = new Map();
  // The position of an update in its event. The next view lists the
  // positions of the updates that React dropped as no-ops.
  let position = 0;
  for (const step of fixture.steps) {
    const root = step.root ?? 'r1';
    if (step.op === 'update') {
      const lane = ['blocking', 'default'].includes(step.lane) ? 'ordinary' : step.lane;
      const claimsTransition = lane === 'gesture' || lane === 'concurrent';
      const noted = views[view]?.dropped;
      if (noted !== undefined && (!raw || !Array.isArray(noted) || !noted.length ||
          noted.some((at, index) => !Number.isInteger(at) || at < 0 || (index > 0 && at <= noted[index - 1])))) {
        return invalid;
      }
      if (noted?.includes(position++)) {
        // A dropped transition still claims the event's transition lane.
        // No fixture has that case and the contract has no step for it.
        if (claimsTransition) return invalid;
        // The dropped update stays in the hook queue. The next commit on
        // its root re-queues its lane.
        steps.push({ op: 'drop', root, lane, ordered: true, selection: step.lane });
        continue;
      }
      // This fixture writes its root ID again, not a new state value.
      if (generated && lane === 'sync' && committed.get(root) === root) {
        eagerBailout = true;
        continue;
      }
      eagerBailout = false;
      if (lane !== 'gesture') lastLane.set(root, lane);
      if (lane === 'sync') texts.set(root, raw ? 'discrete' : root);
      if (lane === 'ordinary') texts.set(root, step.lane);
      if (raw && lane !== 'gesture') {
        latest.set(root, lane === 'concurrent' ? step.text ?? 'transition' : texts.get(root));
      }
      if (raw && lane === 'concurrent') {
        issued.set(root, (issued.get(root) ?? new Set()).add(step.text ?? 'transition'));
      }
      steps.push({ op: 'update', root, lane, claimsTransition, ordered: raw, selection: step.lane });
      continue;
    }

    const seen = views[view++];
    if (!validView(seen, step.op, root)) return invalid;
    if (seen.dropped?.some((at) => at >= position)) return invalid;
    position = 0;
    if (raw && step.op === 'microtask' && Array.isArray(seen.walks) && !seen.walks.length) {
      // React dropped every update of the event: no walk ran.
      if (seen.log !== '' || seen.gesture !== 0 || typeof seen.task1 !== 'boolean' ||
          typeof seen.task2 !== 'boolean' || ![seen.lanes1, seen.lanes2].every(Number.isInteger)) return invalid;
      steps.push({
        op: 'microtask', pending: seen.pending === 1, ordered: true, empty: true,
        task1: seen.task1, task2: seen.task2, ...laneMask(seen.lanes1, seen.lanes2),
      });
      continue;
    }
    if (step.op === 'microtask') {
      const renders = microtaskRenders(seen.log, raw, texts, committed, issued, latest);
      if (!renders) return invalid;
      let gestureWalk = 0;
      let lanes1 = seen.lanes1;
      let lanes2 = seen.lanes2;
      if (raw) {
        if (!Array.isArray(seen.walks) || !seen.walks.length ||
            typeof seen.task1 !== 'boolean' || typeof seen.task2 !== 'boolean' ||
            !seen.walks.every((walk) => typeof walk?.gesture === 'boolean' &&
              Array.isArray(walk.log) && walk.log.every((entry) => typeof entry === 'string')) ||
            seen.walks.flatMap((walk) => walk.log).join('|') !== seen.log ||
            seen.walks.filter((walk) => walk.gesture).length !== renders.gestureCount) return invalid;
        const last = seen.walks.at(-1);
        lanes1 = last.r1?.lanes;
        lanes2 = last.r2?.lanes;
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
      const inspectTasks = typeof seen.task1 === 'boolean' && typeof seen.task2 === 'boolean';
      const inspectOrdinary = Boolean(fixture.observeTasks || lanes1 !== undefined || lanes2 !== undefined);
      if (inspectOrdinary && (!inspectTasks ||
          !Number.isInteger(lanes1) || !Number.isInteger(lanes2))) return invalid;
      steps.push({
        op: 'microtask', eagerBailout, pending: seen.pending === 1, ordered: raw,
        rendered1: renders.rendered1, rendered2: renders.rendered2,
        inspectGesture: raw, gestureWalk, ...(raw ? { events: renders.events } : {}),
        inspectTasks, task1: seen.task1 ?? false, task2: seen.task2 ?? false,
        ...laneMask(lanes1, lanes2),
      });
      for (const id of ['r1', 'r2']) {
        if (renders[id === 'r1' ? 'rendered1' : 'rendered2']) {
          if (texts.has(id) || !raw) committed.set(id, texts.get(id));
          texts.delete(id);
        }
      }
      eagerBailout = false;
    } else if (raw && ['flush', 'slice'].includes(step.op)) {
      const { lanes1, lanes2, task1, task2, schedulerLog, drainLog, schedulerGesture } = seen;
      if (![lanes1, lanes2].every(Number.isInteger) ||
          typeof task1 !== 'boolean' || typeof task2 !== 'boolean' ||
          !Number.isInteger(seen.gesture) || seen.gesture < 0 ||
          !Number.isInteger(schedulerGesture) || schedulerGesture < 0 ||
          typeof schedulerLog !== 'string' || typeof drainLog !== 'string' ||
          [schedulerLog, drainLog].filter(Boolean).join('|') !== seen.log ||
          (step.op === 'slice' && typeof seen.sameTask !== 'boolean')) return invalid;
      const renders = schedulerRenders(seen.log, texts, latest, committed, started, issued);
      if (!renders) return invalid;
      steps.push({
        op: step.op, root, pending: seen.pending === 1, saw: seen.log !== '', task1, task2, ordered: true,
        gestureStarted: seen.gesture > 0, schedulerGesture: schedulerGesture > 0, drainSaw: drainLog !== '',
        gestureStarts: seen.gesture, schedulerStarts: schedulerGesture, events: renders.events,
        untilPaint: step.untilPaint === true, sameTask: seen.sameTask ?? false,
        bail1: (lastLane.get('r1') ?? 'concurrent') !== 'concurrent',
        bail2: (lastLane.get('r2') ?? 'concurrent') !== 'concurrent',
        ...laneMask(lanes1, lanes2),
      });
      const transitionLeft = { r1: Boolean(lanes1 & ~106), r2: Boolean(lanes2 & ~106) };
      const laneLeft = { r1: Boolean(lanes1 & 42), r2: Boolean(lanes2 & 42) };
      for (const [id, text] of renders.rendered) {
        // A render of the transition lanes alone leaves ordinary work pending.
        if (!(transitionLeft[id] || laneLeft[id]) || texts.get(id) === text) texts.delete(id);
        // A transition render that yielded has not committed its value.
        if (transitionLeft[id] && text.startsWith('transition')) started.set(id, text);
        else {
          committed.set(id, text);
          started.delete(id);
        }
      }
      // A started render can later commit without logging again.
      for (const id of ['r1', 'r2']) {
        if (started.has(id) && !transitionLeft[id]) {
          committed.set(id, started.get(id));
          started.delete(id);
        }
      }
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

export function checkScheduleTrace(fixture, trace, source = 'main') {
  return checkScheduleScript(scheduleScript(fixture, trace), source);
}

export async function checkScheduleScript(script, source, model = hostSchedule, contract = scheduleContract) {
  if (!['main', 'release'].includes(source)) throw new Error(`Unknown schedule source: ${source}`);
  if (script.invalid || !script.steps.length) return { accepted: false, invalid: true };
  const observation = [
    '---- MODULE ScheduleObservation ----',
    `Cutoff == ${source === 'main' ? 'TRUE' : 'FALSE'}`,
    `Steps == <<${script.steps.map(record).join(',\n  ')}>>`,
    '====',
    '',
  ].join('\n');
  const result = await check({
    source: model,
    config: hostConfig,
    workers: 1,
    loadModule: (name) => ({ RootScheduleContract: contract, ScheduleObservation: observation })[name],
  });
  const accepted = result.status === 'invariant-violation' && result.violation?.name === 'NeverAccepted';
  if (!accepted && result.status !== 'success') {
    throw new Error(`Schedule trace checker ${result.status}: ${result.failure?.message ?? result.violation?.name}`);
  }
  return { accepted };
}
