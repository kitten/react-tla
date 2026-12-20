import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { checkModule } from '../../../src/checker/checker.mjs';
import { fixtures, replay } from './drive.mjs';

const dir = fileURLToPath(new URL('./', import.meta.url));
const trace = readFileSync(new URL('./TraceScheduler.tla', import.meta.url), 'utf8');
const declared = [...trace.matchAll(/name \|-> "([^"]+)",\n\s*expected \|-> <<([^>\n]*)>>/g)];
if (declared.length !== fixtures.length) throw new Error('Fixture count does not match TraceScheduler');
for (const [index, fixture] of fixtures.entries()) {
  const [, name, expected] = declared[index];
  const modelExpected = expected.split(',').map((id) => id.trim().replaceAll('"', '')).filter(Boolean);
  if (name !== fixture.id || modelExpected.join() !== fixture.expected.join()) {
    throw new Error(`TraceScheduler fixture ${name} does not match ${fixture.id}`);
  }
  const log = replay(fixture);
  if (log.join() !== fixture.expected.join()) throw new Error(`${fixture.id}: mock log ${log.join(',')}`);
  console.log(`PASS ${fixture.id}`);
}

const configs = [
  ['Scheduler.tla', 'Scheduler.cfg'],
  ['SchedulerRefinement.tla', 'SchedulerRefinement.cfg'],
  ['SchedulerContractRefinement.tla', 'SchedulerContractRefinement.cfg'],
  ['SchedulerContractChecked.tla', 'SchedulerContractChecked.cfg'],
  ['SchedulerContractChecked.tla', 'SchedulerContractChecked.alt.cfg'],
  ['SchedulerGeneratedCases.tla', 'SchedulerGeneratedCases.cfg'],
  ['GeneratedSchedulerInput.tla', 'GeneratedSchedulerInput.cfg'],
  ['SchedulerContractAt1.tla', 'SchedulerContractAt1.cfg'],
  ['TraceScheduler.tla', 'TraceScheduler.cfg'],
  ['SchedulerLibrary.tla', 'SchedulerLibrary.cfg'],
  ['ScheduleBoundary.tla', 'ScheduleBoundary.cfg'],
];
for (const [tla, cfg] of configs) {
  const result = checkModule(tla, cfg, dir, 4);
  if (result.status !== 0 || !result.output.includes('No error has been found')) {
    throw new Error(`${tla}\n${result.output}`);
  }
  const distinct = [...result.output.matchAll(/(\d+) distinct states found/g)].at(-1);
  console.log(`PASS ${tla}${distinct ? ` ${distinct[1]} distinct states` : ''}`);
}
