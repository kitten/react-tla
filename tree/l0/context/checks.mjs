import { isEntry } from '../../../kit/entry.mjs';
import * as checker from '../../../src/checker/checker.mjs';
import { fixtures } from './drive.mjs';
import { fixtureTraceChecks, runFixtureChecks } from '../../../kit/host-replay.mjs';

const blank = {
  op: 'commit', p1: 0, p2: 0, r0: 'plain', r1: 'plain', r2: 'plain', c0: 'a', c1: 'a', c2: 'a',
  fiber: 0, value: 0, read0: 0, read1: 0, read2: 0, rev0: false, rev1: false, rev2: false,
};

export const { normalize, observation, checkFixture } =
  fixtureTraceChecks(import.meta.url, 'Context', blank, checker);

export function matchesContextFixture(steps, trace) {
  const observed = trace.filter(({ event }) => event.startsWith('host:context-'));
  return observed.length === steps.length && steps.every((step, index) => {
    const view = observed[index];
    if (view.event !== `host:context-${step.op}`) return false;
    switch (step.op) {
      case 'arrange': return view.p1 === step.p1 && view.p2 === step.p2;
      case 'offer': return view.fiber === step.fiber && view.value === step.value;
      case 'commit': return Array.isArray(view.readings) && view.readings.length === 3 &&
        [step.read0, step.read1, step.read2].every((reading, i) => view.readings[i] === reading);
      default: return false;
    }
  });
}

const main = isEntry(import.meta.url);
if (main) runFixtureChecks(fixtures, checkFixture);
