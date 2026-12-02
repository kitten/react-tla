import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkModule } from '../../../scripts/checker.mjs';

const folder = dirname(fileURLToPath(import.meta.url));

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
    ...(typeof event.task1 === 'boolean' ? { task1: event.task1, task2: event.task2 } : {}),
    ...(event.walks ? { walks: event.walks } : {}),
    ...(Number.isInteger(event.lanes1) ? { lanes1: event.lanes1, lanes2: event.lanes2 } : {}),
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

