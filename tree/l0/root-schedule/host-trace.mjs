import { cpSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkModule } from '../../../scripts/checker.mjs';

const assets = new URL('./', import.meta.url);
const blank = {
  op: 'update', root: 'r1', lane: 'none', outcome: 'same',
  pending: false, rendered1: false, rendered2: false, saw: true,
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
      const lane = step.lane === 'blocking' ? 'concurrent' : step.lane;
      steps.push({ op: 'update', root: step.root ?? 'r1', lane });
    } else if (step.op === 'microtask') {
      const seen = views[view++] ?? { pending: 0, log: '' };
      const generated = fixture.id === 'generated';
      steps.push({
        op: 'microtask', pending: seen.pending === 1,
        rendered1: generated ? false : rendered(seen.log ?? '', 'r1'),
        rendered2: generated ? false : rendered(seen.log ?? '', 'r2'),
      });
    } else if (step.op === 'yield') {
      const seen = views[view++] ?? { log: '' };
      if (rendered(seen.log ?? '', 'r1')) steps.push({ op: 'begin', root: 'r1' });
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

export function checkScheduleTrace(fixture, trace) {
  const script = scheduleScript(fixture, trace);
  if (script.invalid || !script.steps.length) return { accepted: false, invalid: true };
  const scratch = mkdtempSync(join(tmpdir(), 'react-tla-schedule-'));
  try {
    cpSync(new URL('RootSchedule.tla', assets), join(scratch, 'RootSchedule.tla'));
    cpSync(new URL('HostSchedule.tla', assets), join(scratch, 'HostSchedule.tla'));
    writeFileSync(join(scratch, 'ScheduleObservation.tla'), [
      '---- MODULE ScheduleObservation ----',
      `Steps == <<${script.steps.map(record).join(',\n  ')}>>`,
      '====',
      '',
    ].join('\n'));
    writeFileSync(join(scratch, 'Host.cfg'), [
      'INIT HostInit',
      'NEXT HostNext',
      'CHECK_DEADLOCK FALSE',
      'INVARIANTS WellTyped NeverAccepted',
      '',
    ].join('\n'));
    const { status, output } = checkModule('HostSchedule.tla', 'Host.cfg', scratch);
    const accepted = status !== 0 && /Invariant NeverAccepted is violated/.test(output);
    return { accepted, output };
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}
