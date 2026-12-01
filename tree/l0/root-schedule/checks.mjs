import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkModule } from '../../../scripts/checker.mjs';

const folder = dirname(fileURLToPath(import.meta.url));
const fixtures = JSON.parse(readFileSync(join(folder, 'fixtures.json'), 'utf8'));
const required = [
  'sync-leaves-no-task',
  'concurrent-schedules-one-task',
  'two-roots-one-microtask',
  'continuation-same-node',
];

function summary(output) {
  const states = output.match(/(\d+) states generated/)?.[1] ??
    output.match(/(\d+) distinct states/)?.[1] ?? '';
  return { states, output };
}

export function checkScheduleModel() {
  const result = checkModule('TraceRootSchedule.tla', 'TraceRootSchedule.cfg', folder);
  const accepted = result.status === 0 && result.output.includes('No error has been found');
  return { accepted, ...summary(result.output) };
}

function observation(event) {
  return {
    op: event.op,
    root: event.root,
    pending: event.pending === 1,
    log: typeof event.log === 'string' ? event.log.split('|').filter(Boolean) : [],
  };
}

export function project(trace) {
  const views = [];
  for (const event of trace) {
    if (event.event === 'host:schedule-view') views.push(observation(event));
    else if (event.event?.startsWith('host:schedule-')) {
      throw new Error(`Unexpected schedule event: ${event.event}`);
    }
  }
  return views;
}

function seen(log, root) {
  return log.some((entry) => entry.startsWith(`${root}:`) && !entry.endsWith(':'));
}

export function checkSchedule(trace, fixture) {
  const spec = fixtures.find(({ id }) => id === fixture?.id) ?? fixture;
  if (!spec) return { accepted: false, finding: 'Missing schedule fixture' };
  try {
    const views = project(trace);
    const micro = views.filter(({ op }) => op === 'microtask');
    const yields = views.filter(({ op }) => op === 'yield');
    const resumes = views.filter(({ op }) => op === 'resume');
    const preempts = views.filter(({ op }) => op === 'preempt');
    if (spec.id === 'sync-leaves-no-task') {
      const last = micro.at(-1);
      return { accepted: !!last && !last.pending && seen(last.log, 'r1'), views };
    }
    if (spec.id === 'concurrent-schedules-one-task') {
      const last = micro.at(-1);
      return { accepted: !!last && last.pending && !seen(last.log, 'r1'), views };
    }
    if (spec.id === 'two-roots-one-microtask') {
      const last = micro.at(-1);
      return { accepted: !!last && micro.length === 1 && !last.pending &&
        seen(last.log, 'r1') && seen(last.log, 'r2'), views };
    }
    if (spec.id === 'continuation-same-node') {
      const continued = yields[0]?.pending === true && resumes[0] &&
        resumes[0].log.some((entry) => entry.startsWith('r1:') && !entry.includes('parent'));
      const preempted = preempts[0]?.pending === true && resumes[1] &&
        resumes[1].log.some((entry) => entry.includes('preempt'));
      return { accepted: continued && preempted, views };
    }
    return { accepted: false, finding: `Unknown schedule fixture: ${spec.id}` };
  } catch (error) {
    return { accepted: false, finding: error.message };
  }
}

export function fixtureIds() {
  const ids = fixtures.map(({ id }) => id);
  const missing = required.filter((id) => !ids.includes(id));
  if (missing.length) throw new Error(`Missing schedule fixtures: ${missing.join(', ')}`);
  return ids;
}
