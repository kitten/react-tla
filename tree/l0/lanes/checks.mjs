import { cpSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkModule } from '../../../scripts/checker.mjs';
import { fixtures } from './drive.mjs';

const assets = new URL('./', import.meta.url);
const SYNC_LANE = 0b10;
const TRANSITION_SHIFT = 8;
const TRANSITION_POSITIONS = 10;

function laneClass(lane, ranks) {
  if (lane === SYNC_LANE) return 'sync';
  const position = Math.log2(lane) - TRANSITION_SHIFT;
  if (!Number.isInteger(position) || position < 0 || position >= TRANSITION_POSITIONS) {
    throw new Error(`Unexpected lane: ${lane}`);
  }
  ranks.set(lane, position);
  if (ranks.size > 2) throw new Error('The lane model has two deferred classes');
  const ordered = [...ranks.entries()].sort((left, right) => left[0] - right[0]);
  if (ordered.length === 1) return ordered[0][1] === 0 ? 'd1' : 'd2';
  return ordered[0][0] === lane ? 'd1' : 'd2';
}

function bits(mask) {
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
  const ranks = new Map();
  const steps = [];
  let seenExpired = 0;
  const suspended = new Set();
  const classify = (lane) => laneClass(lane, ranks);
  for (const event of events) {
    if (event.event === 'host:lane-claim') {
      const lane = classify(event.lane);
      steps.push(lane === 'sync' ? { op: 'request-sync' } : { op: 'request-transition', lane });
      for (const bit of bits(event.expired ?? 0)) {
        if ((seenExpired & bit) === 0) steps.push({ op: 'expire', lane: classify(bit) });
      }
      seenExpired |= event.expired ?? 0;
    } else if (event.event === 'host:lane-suspended') {
      const now = bits(event.suspended).map(classify).filter((name) => name !== 'sync');
      const pending = bits(event.pending).map(classify);
      for (const lane of now) {
        if (!suspended.has(lane)) steps.push({ op: 'suspend', lane });
      }
      suspended.clear();
      for (const lane of now) suspended.add(lane);
      const open = pending.filter((name) => name !== 'sync' && !suspended.has(name));
      if (now.length > 0 && open.length === 0) steps.push({ op: 'blocked', stillPending: pending });
    } else if (event.event === 'host:lane-pinged') {
      const lane = bits(event.pinged).map(classify).find((name) => name !== 'sync');
      if (lane) steps.push({ op: 'ping', lane });
    } else if (event.event === 'host:lane-render') {
      const rendered = bits(event.before & ~event.pending);
      if (rendered.length === 0) continue;
      const root = rendered.map(classify).sort((left, right) => rank(left) - rank(right))[0];
      steps.push({
        op: 'choose',
        root,
        stillPending: bits(event.pending).map(classify),
      });
    }
  }
  return steps;
}

function rank(lane) {
  return lane === 'sync' ? 0 : lane === 'd1' ? 1 : 2;
}

function tla(value) {
  if (Array.isArray(value)) return `{${value.map(tla).join(', ')}}`;
  if (typeof value === 'string') return JSON.stringify(value);
  throw new Error(`Unexpected trace value: ${value}`);
}

function stepRecord(step) {
  return `[op |-> ${tla(step.op)}, lane |-> ${tla(step.lane ?? '')}, root |-> ${tla(step.root ?? '')}, stillPending |-> ${tla(step.stillPending ?? [])}]`;
}

export function checkTrace(steps) {
  const scratch = mkdtempSync(join(tmpdir(), 'react-tla-lanes-'));
  try {
    for (const file of ['Lanes.tla', 'TraceLanes.tla']) cpSync(new URL(file, assets), join(scratch, file));
    writeFileSync(join(scratch, 'LaneObservation.tla'), [
      '---- MODULE LaneObservation ----',
      `Steps == <<${steps.map(stepRecord).join(', ')}>>`,
      `Goal == ${steps.length}`,
      '====',
      '',
    ].join('\n'));
    cpSync(new URL('TraceLanes.trace.cfg', assets), join(scratch, 'Trace.cfg'));
    const { status, output } = checkModule('TraceLanes.tla', 'Trace.cfg', scratch);
    if (status !== 0 && /Invariant NeverAccepted is violated/.test(output)) {
      return { accepted: true, output };
    }
    if (status === 0 && output.includes('No error has been found')) return { accepted: false, output };
    throw new Error(`Lane trace checker failed: ${output}`);
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

export function checkFixtures(list = fixtures) {
  return list.map((fixture) => ({ id: fixture.id, ...checkTrace(fixture.trace) }));
}

function sameStep(left, right) {
  const pending = (step) => [...(step.stillPending ?? [])].sort().join(',');
  return left.op === right.op && (left.lane ?? '') === (right.lane ?? '') &&
    (left.root ?? '') === (right.root ?? '') && pending(left) === pending(right);
}

export function projectionAgrees(events, trace) {
  const projected = project(events);
  return projected.length === trace.length && projected.every((step, index) => sameStep(step, trace[index]));
}

const wrap = fixtures.find(({ id }) => id === 'wrap-ten-lane-counter');
const wrapEvents = [
  { event: 'host:lane-claim', lane: 1 << 17, kind: 'transition' },
  { event: 'host:lane-claim', lane: 1 << 8, kind: 'transition' },
  { event: 'host:lane-render', before: (1 << 17) | (1 << 8), pending: 1 << 17 },
];

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').at(-1))) {
  if (!projectionAgrees(wrapEvents, wrap.trace)) {
    console.error(JSON.stringify(project(wrapEvents)));
    throw new Error('Ten-lane wrap did not project onto the later deferred class');
  }
  const results = checkFixtures();
  for (const result of results) {
    if (!result.accepted) throw new Error(`${result.id} was not accepted\n${result.output}`);
    console.log(`PASS ${result.id}`);
  }
}
