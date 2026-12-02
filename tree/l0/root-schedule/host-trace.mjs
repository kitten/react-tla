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
  pending: false, rendered1: false, rendered2: false, saw: true,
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

function rendered(log, root) {
  return log.split('|').some((entry) => entry.startsWith(`${root}:`) && !entry.endsWith(':'));
}

export function scheduleScript(fixture, trace) {
  const views = trace.filter((event) => event.event === 'host:schedule-view');
  let view = 0;
  const steps = [];
  for (const step of fixture.steps) {
    if (step.op === 'update') {
      const lane = ['blocking', 'default'].includes(step.lane) ? 'concurrent' : step.lane;
      const claimsTransition = step.lane === 'gesture' || step.lane === 'concurrent';
      steps.push({ op: 'update', root: step.root ?? 'r1', lane, claimsTransition });
    } else if (step.op === 'microtask') {
      const seen = views[view++];
      if (!seen || seen.op !== 'microtask') return { steps: [], invalid: true };
      if (fixture.gesture && (!Array.isArray(seen.walks) || !seen.walks.length ||
          typeof seen.task1 !== 'boolean' || typeof seen.task2 !== 'boolean')) {
        return { steps: [], invalid: true };
      }
      const generated = fixture.id === 'generated';
      steps.push({
        op: 'microtask', pending: seen.pending === 1,
        rendered1: fixture.gesture ? seen.log.split('|').includes('r1:mounted:discrete')
          : !generated && rendered(seen.log ?? '', 'r1'),
        rendered2: generated ? false : rendered(seen.log ?? '', 'r2'),
        inspectGesture: Boolean(fixture.gesture),
        gestureWalk: fixture.gesture ? seen.walks.findIndex((walk) => walk.gesture) + 1 : 0,
        task1: seen.task1 ?? false,
        task2: seen.task2 ?? false,
      });
    } else if (step.op === 'yield') {
      const seen = views[view++];
      if (!seen || seen.op !== 'yield') return { steps: [], invalid: true };
      if (fixture.id === 'generated') {
        steps.push({ op: 'yield', pending: seen.pending === 1, saw: rendered(seen.log ?? '', 'r1') });
      } else if (rendered(seen.log ?? '', 'r1')) steps.push({ op: 'begin', root: 'r1' });
    } else if (step.op === 'resume') {
      const seen = views[view++] ?? { log: '' };
      const saw = rendered(seen.log ?? '', 'r1');
      if (steps.at(-1)?.op === 'begin') {
        steps.push({ op: 'finish', root: 'r1', outcome: 'same', saw });
        if (!steps.some((item) => item.op === 'expect')) steps.push({ op: 'expect', root: 'r1', saw: true });
      } else if (!saw) steps.push({ op: 'expect', root: 'r1', saw: false });
    } else if (step.op === 'preempt') {
      view += 1;
    }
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
