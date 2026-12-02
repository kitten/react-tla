import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { makeLeafMutants } from '../mutants/react/leaves.mjs';
import { run } from './run.mjs';
import { fixtures as laneFixtures } from '../tree/l0/lanes/drive.mjs';
import { checkTrace, project } from '../tree/l0/lanes/checks.mjs';
import { fixtures as scheduleFixtures } from '../tree/l0/root-schedule/drive.mjs';
import { checkSchedule } from '../tree/l0/root-schedule/checks.mjs';
import { fixtures as schedulerFixtures, replay } from '../tree/l0/scheduler/drive.mjs';

const require = createRequire(fileURLToPath(new URL('../harness/package.json', import.meta.url)));
const planted = makeLeafMutants();
const lane = laneFixtures.find(({ id }) => id === 'wrap-ten-lane-counter');
const schedule = scheduleFixtures.find(({ id }) => id === 'sync-leaves-no-task');
const task = schedulerFixtures.find(({ id }) => id === 'expired-ignores-yield');

for (const { mode, bundle } of planted.lanes) {
  const variant = { source: 'main', mode, hostMode: 'mutation' };
  let rejected = false;
  try {
    const broken = await run({ ...variant, leaf: 'lanes', fixture: lane, mutatedBundle: bundle });
    rejected = !checkTrace(project(broken.trace)).accepted;
  } catch {
    rejected = true;
  }
  if (!rejected) throw new Error(`Lane mutant was accepted in ${mode}`);
  const control = await run({ ...variant, leaf: 'lanes', fixture: lane });
  if (!checkTrace(project(control.trace)).accepted) throw new Error(`Lane control failed in ${mode}`);
  console.log(`PASS lanes ${mode}: the transition counter no longer advances, and the pin still does`);
}

for (const { mode, bundle } of planted['root-schedule']) {
  const variant = { source: 'main', mode, hostMode: 'mutation' };
  const broken = await run({ ...variant, leaf: 'root-schedule', fixture: schedule, mutatedBundle: bundle });
  if (checkSchedule(broken.trace, schedule).accepted) {
    throw new Error(`Root-schedule mutant was accepted in ${mode}`);
  }
  const control = await run({ ...variant, leaf: 'root-schedule', fixture: schedule });
  if (!checkSchedule(control.trace, schedule).accepted) throw new Error(`Schedule control failed in ${mode}`);
  console.log(`PASS root-schedule ${mode}: sync work kept a task, and the pin does not`);
}

for (const { mode, bundle } of planted.scheduler) {
  const scheduler = require(bundle);
  let rejected = false;
  let saw = '';
  try {
    const log = replay(task, scheduler);
    saw = log.join(',');
    rejected = saw !== task.expected.join();
  } catch (error) {
    rejected = true;
    saw = error.message;
  }
  if (!rejected) throw new Error(`Scheduler mutant was accepted in ${mode}`);
  const pin = fileURLToPath(new URL(
    `../.react/source/build/node_modules/scheduler/cjs/scheduler-unstable_mock.${mode}.js`,
    import.meta.url,
  ));
  const control = replay(task, require(pin));
  if (control.join() !== task.expected.join()) throw new Error(`Scheduler control failed in ${mode}`);
  console.log(`PASS scheduler ${mode}: an expired task yielded, and the pin does not (${saw})`);
}
