import { checkTraceCursor, validLaneMask } from '../../../kit/replay-validation.mjs';
import { isEntry } from '../../../kit/entry.mjs';
import { readFileSync } from 'node:fs';
import { hostTraceAccepted } from '../../../kit/host-replay.mjs';
import { check } from '../../../src/models/engine/model-check.mjs';
import { fixtures } from './drive.mjs';

const assets = new URL('./', import.meta.url);
const lanesModel = readFileSync(new URL('Lanes.tla', assets), 'utf8');
const traceLanes = readFileSync(new URL('TraceLanes.tla', assets), 'utf8');
const traceConfig = readFileSync(new URL('TraceLanes.trace.cfg', assets), 'utf8');
const selectionConfig = readFileSync(new URL('LaneSelection.cfg', assets), 'utf8');
export const deferredClassCount = Number(selectionConfig.match(/\bDeferredClassCount\s*=\s*(\d+)/)?.[1]);
if (!Number.isSafeInteger(deferredClassCount) || deferredClassCount < 1) {
  throw new Error('LaneSelection.cfg must supply a positive DeferredClassCount');
}

class DeferredClassOverflow extends Error {}

const SYNC_LANE = 0b10;
const TRANSITION_SHIFT = 8;
const TRANSITION_POSITIONS = 10;

function transitionBit(bit) {
  if (bit === SYNC_LANE) return false;
  const position = Math.log2(bit) - TRANSITION_SHIFT;
  return Number.isInteger(position) && position >= 0 && position < TRANSITION_POSITIONS;
}

const LANE_FIELDS = ['lane', 'pending', 'suspended', 'pinged', 'expired', 'before'];

function checkClaim({ kind, lane, pending }) {
  const matches = kind === 'sync' ? lane === SYNC_LANE : kind === 'transition' && (lane === 0 || transitionBit(lane));
  if (!validLaneMask(lane) || !matches) {
    throw new Error(`Unexpected lane for ${kind} claim: ${lane}`);
  }
  if (!validLaneMask(pending)) throw new Error('Invalid lane mask');
  if ((pending & lane) !== lane) throw new Error('Claimed lane is not pending');
}

export function checkLaneInputs(steps, trace) {
  const observations = trace.filter(({ event }) => event.startsWith('host:lane-'));
  let cursor = 0;
  let position;
  const take = name => {
    const view = observations[cursor++];
    if (view?.event !== `host:lane-${name}`) throw new Error(`Expected lane ${name} at observation ${cursor}`);
    if (name !== 'seek' && ![view.pending, view.suspended, view.pinged, view.expired, view.entangled].every(validLaneMask)) {
      throw new Error(`Invalid lane snapshot at observation ${cursor}`);
    }
    return view;
  };
  take('drain');
  for (const step of steps) {
    switch (step.op) {
      case 'seek':
        position = step.position;
        if (take('seek').position !== position) throw new Error('Wrong lane seek position');
        break;
      case 'sync':
      case 'transition':
      case 'suspend': {
        const claim = take('claim');
        const kind = step.op === 'sync' ? 'sync' : 'transition';
        if (claim.kind !== kind || claim.lane === 0) throw new Error('Invalid lane claim');
        checkClaim(claim);
        if (kind === 'transition' && position !== undefined) {
          if (claim.lane !== 2 ** (TRANSITION_SHIFT + position)) throw new Error('Claim differs from lane seek');
          position = undefined;
        }
        if (step.op === 'suspend') {
          const snapshot = take('suspended');
          if (!(snapshot.suspended & snapshot.pending & claim.lane)) throw new Error('Claimed lane did not suspend');
        }
        break;
      }
      case 'ping': take('pinged'); break;
      case 'arm-expiration':
        if (take('clock').advanced !== 5000) throw new Error('Wrong lane clock advance');
        break;
      case 'render':
      case 'render-one': {
        const { before, entanglements } = take('render');
        if (!validLaneMask(before) || !Array.isArray(entanglements) || entanglements.length !== 31 ||
            !Array.from(entanglements).every(validLaneMask)) throw new Error('Invalid pre-render lane snapshot');
        break;
      }
      default: throw new Error(`Unexpected lane input: ${step.op}`);
    }
  }
  if (cursor !== observations.length) throw new Error('Extra lane observation');
}

function transitionBits(events) {
  const found = new Set();
  const claimOrder = [];
  let maxLive = 0;
  for (const event of events) {
    if (!event.event?.startsWith('host:lane')) continue;
    if (event.event === 'host:lane-claim') checkClaim(event);
    const live = new Set();
    for (const name of LANE_FIELDS) {
      for (const bit of bits(event[name] ?? 0)) {
        if (!transitionBit(bit)) continue;
        found.add(bit);
        live.add(bit);
      }
    }
    if (live.size > maxLive) maxLive = live.size;
    if (event.event === 'host:lane-claim') {
      for (const bit of bits(event.lane ?? 0)) {
        if (transitionBit(bit) && !claimOrder.includes(bit)) claimOrder.push(bit);
      }
    }
  }
  const ordered = [...found].sort((left, right) => left - right);
  if (maxLive > deferredClassCount) throw new DeferredClassOverflow(
    `Observed ${maxLive} live deferred classes, exceeding DeferredClassCount = ${deferredClassCount}`,
  );
  if (ordered.length > deferredClassCount) {
    const classes = reusedClasses(events, claimOrder, found);
    if (!classes) throw new Error('Cannot label an in-bound lane trace');
    return classes;
  }
  const classes = new Map();
  if (ordered.length === 1) {
    classes.set(ordered[0], Math.log2(ordered[0]) - TRANSITION_SHIFT === 0 ? 'd1' : 'd2');
  } else if (ordered.length === 2) {
    classes.set(ordered[0], 'd1');
    classes.set(ordered[1], 'd2');
  }
  return classes;
}

function reusedClasses(events, claimOrder, found) {
  if (claimOrder.length !== found.size) return null;
  for (const start of [0, 1]) {
    const classes = new Map();
    claimOrder.forEach((bit, index) => {
      classes.set(bit, (start + index) % 2 === 0 ? 'd1' : 'd2');
    });
    if (labelingOk(events, classes)) return classes;
  }
  return null;
}

function labelingOk(events, classes) {
  for (const event of events) {
    if (!event.event?.startsWith('host:lane')) continue;
    const live = [];
    for (const name of LANE_FIELDS) {
      for (const bit of bits(event[name] ?? 0)) {
        if (transitionBit(bit) && !live.includes(bit)) live.push(bit);
      }
    }
    const names = live.map((bit) => classes.get(bit));
    if (names.some((name) => !name) || new Set(names).size !== names.length) return false;
    if (live.length === 2) {
      const [low, high] = [...live].sort((left, right) => left - right);
      if (classes.get(low) !== 'd1' || classes.get(high) !== 'd2') return false;
    }
  }
  return true;
}

function renderLane(mask, classes) {
  if (!mask || mask === 32) return '';
  if (mask === SYNC_LANE) return 'sync';
  const name = classes.get(mask);
  if (name) return name;
  const parts = bits(mask);
  if (parts.length > 0 && parts.every((bit) => transitionBit(bit) && !classes.has(bit))) return '';
  throw new Error(`Unexpected lane: ${mask}`);
}

function laneClass(lane, classes) {
  if (lane === 0) return '';
  if (lane === SYNC_LANE) return 'sync';
  const name = classes.get(lane);
  if (!name) throw new Error(`Unexpected lane: ${lane}`);
  return name;
}

function bits(mask) {
  if (!validLaneMask(mask)) throw new Error('Invalid lane mask');
  const values = [];
  let rest = mask;
  while (rest) {
    const lane = rest & -rest;
    values.push(lane);
    rest ^= lane;
  }
  return values;
}

export function project(events) {
  const classes = transitionBits(events);
  const steps = [];
  let seenExpired = 0;
  const suspended = new Set();
  const wasPinged = new Set();
  const classify = (lane) => laneClass(lane, classes);
  const renders = [];
  const hasDrain = events.some((event) => event.event === 'host:lane-drain');
  let rootReady = !hasDrain;
  const pendingClasses = (mask) => bits(mask ?? 0).map(classify);
  const reconcileSuspension = (event) => {
    const hostSuspended = new Set(bits(event.suspended ?? 0).map(classify).filter((name) => name && name !== 'sync'));
    const hostPending = new Set(bits(event.pending ?? 0).map(classify).filter(Boolean));
    for (const lane of suspended) {
      if (hostSuspended.has(lane) || !hostPending.has(lane) || wasPinged.has(lane)) continue;
      steps.push({ op: 'ping', lane, stillPending: [...hostPending] });
      wasPinged.add(lane);
    }
  };
  for (const event of events) {
    if (event.event === 'host:lane-drain') rootReady = true;
    if (event.event === 'host:lane-claim') {
      const lane = classify(event.lane);
      const stillPending = pendingClasses(event.pending);
      if (lane === 'sync') steps.push({ op: 'request-sync', stillPending });
      else if (lane || event.kind === 'transition') {
        steps.push({ op: 'request-transition', lane, stillPending });
      }
      reconcileSuspension(event);
      for (const bit of bits(event.expired ?? 0)) {
        if ((seenExpired & bit) === 0 && classify(bit)) steps.push({ op: 'expire', lane: classify(bit), stillPending });
      }
      seenExpired |= event.expired ?? 0;
    } else if (event.event === 'host:lane-suspended') {
      reconcileSuspension(event);
      const now = bits(event.suspended).map(classify).filter((name) => name && name !== 'sync');
      const pending = bits(event.pending).map(classify).filter(Boolean);
      const pinged = new Set(bits(event.pinged).map(classify).filter(Boolean));
      for (const lane of pinged) wasPinged.add(lane);
      for (const lane of now) {
        if (!suspended.has(lane)) steps.push({ op: 'suspend', lane, stillPending: pending });
      }
      suspended.clear();
      for (const lane of now) suspended.add(lane);
      const open = pending.filter((name) => name !== 'sync' && (!suspended.has(name) || wasPinged.has(name)));
      if (now.length > 0 && open.length === 0) steps.push({ op: 'blocked', stillPending: pending });
    } else if (event.event === 'host:lane-pinged') {
      reconcileSuspension(event);
      const lane = bits(event.pinged).map(classify).find((name) => name && name !== 'sync');
      if (lane) {
        wasPinged.add(lane);
        steps.push({ op: 'ping', lane, stillPending: pendingClasses(event.pending) });
      }
    } else if (rootReady && event.event === 'react:render-start' && event.lanes && event.lanes !== 32) {
      const lane = renderLane(event.lanes, classes);
      if (lane && renders.at(-1)?.root !== lane) renders.push({ root: lane, bit: event.lanes });
    } else if (event.event === 'host:lane-render') {
      const hostPending = pendingClasses(event.pending);
      let pending = pendingClasses(event.before);
      const completed = renders.filter(({ bit }) => (event.before & bit) && !(event.pending & bit));
      // A full flush can batch choices. Its final pending set comes from the host,
      // while intermediate sets account for the earlier choices and their entanglements.
      completed.forEach(({ root, bit }, index) => {
        const entangled = (event.entanglements?.[Math.log2(bit)] ?? 0) & event.before;
        const extra = pendingClasses(entangled).filter((lane) => lane !== 'sync' && lane !== root && pending.includes(lane));
        const remaining = pending.filter((lane) => lane !== root && !extra.includes(lane));
        const stillPending = index === completed.length - 1 ? hostPending : remaining;
        steps.push({ op: 'choose', root, stillPending, ...(extra.length ? { extra } : {}) });
        for (const lane of [root, ...extra]) {
          wasPinged.delete(lane);
          suspended.delete(lane);
        }
        pending = remaining;
      });
      if (completed.length === 0 && event.before !== event.pending) {
        throw new Error('Pending lanes changed without a completed render');
      }
      renders.length = 0;
      for (const lane of [...suspended]) {
        if (!hostPending.includes(lane)) suspended.delete(lane);
      }
      reconcileSuspension(event);
    }
  }
  return steps;
}

export function observeLanes(events) {
  try {
    const steps = project(events);
    return { steps, outside: false, stutter: steps.length === 0 };
  } catch (error) {
    if (error instanceof DeferredClassOverflow) {
      return { steps: [], outside: true, stutter: false };
    }
    throw error;
  }
}

function tla(value) {
  if (Array.isArray(value)) return `{${value.map(tla).join(', ')}}`;
  if (typeof value === 'string') return JSON.stringify(value);
  throw new Error(`Unexpected trace value: ${value}`);
}

function stepRecord(step) {
  return `[op |-> ${tla(step.op)}, lane |-> ${tla(step.lane ?? '')}, root |-> ${tla(step.root ?? '')}, stillPending |-> ${tla(step.stillPending ?? [])}, extra |-> ${tla(step.extra ?? [])}]`;
}

export async function checkTrace(steps) {
  const observation = [
    '---- MODULE LaneObservation ----',
    `Steps == <<${steps.map(stepRecord).join(', ')}>>`,
    `Goal == ${steps.length}`,
    '====',
    '',
  ].join('\n');
  const result = await check({
    source: traceLanes,
    config: traceConfig,
    workers: 1,
    loadModule: (name) => ({ Lanes: lanesModel, LaneObservation: observation })[name],
  });
  const accepted = hostTraceAccepted(result, 'Lane trace');
  if (accepted) checkTraceCursor(result, { rows: steps.length, start: 0 });
  return { accepted };
}

export async function checkFixtures(list = fixtures) {
  const results = [];
  for (const fixture of list) results.push({ id: fixture.id, ...(await checkTrace(fixture.trace)) });
  return results;
}

function sameStep(left, right) {
  const classes = (step, key) => [...(step[key] ?? [])].sort().join(',');
  return left.op === right.op && (left.lane ?? '') === (right.lane ?? '') &&
    (left.root ?? '') === (right.root ?? '') && classes(left, 'stillPending') === classes(right, 'stillPending') &&
    classes(left, 'extra') === classes(right, 'extra');
}

export function projectionAgrees(events, trace) {
  const projected = project(events);
  return projected.length === trace.length && projected.every((step, index) => sameStep(step, trace[index]));
}

if (isEntry(import.meta.url)) {
  const bit = 1 << 8;
  const stalledCounter = project([
    { event: 'host:lane-claim', kind: 'transition', lane: bit, pending: bit },
    { event: 'host:lane-claim', kind: 'transition', lane: 0, pending: bit },
    { event: 'react:render-start', lanes: bit },
    { event: 'host:lane-render', before: bit, pending: 0 },
  ]);
  if (!(await checkTrace(stalledCounter.slice(0, 1))).accepted ||
      (await checkTrace(stalledCounter.slice(0, 2))).accepted ||
      (await checkTrace(stalledCounter)).accepted) {
    throw new Error('Lane trace did not reject the second transition without a fresh claim');
  }

  const earlier = 1 << 17;
  const wrapped = 1 << 8;
  const before = earlier | wrapped;
  const wrapEvents = [
    { event: 'host:lane-claim', kind: 'transition', lane: earlier, pending: earlier },
    { event: 'host:lane-claim', kind: 'transition', lane: wrapped, pending: before },
    { event: 'react:render-start', lanes: wrapped },
  ];
  const entanglements = [];
  entanglements[8] = before;
  const wrap = fixtures.find(({ id }) => id === 'wrap-ten-lane-counter');
  const finish = { event: 'host:lane-render', before, pending: 0 };
  if (!projectionAgrees([...wrapEvents, { ...finish, entanglements }], wrap.trace)) {
    throw new Error('Ten-lane wrap did not project onto the later deferred class and its entanglement');
  }
  if ((await checkTrace(project([...wrapEvents, finish]))).accepted) {
    throw new Error('Lane trace accepted the loss of an independent pending class');
  }

  const results = await checkFixtures();
  for (const result of results) {
    if (!result.accepted) throw new Error(`${result.id} was not accepted\n${result.output}`);
    console.log(`PASS ${result.id}`);
  }
}
