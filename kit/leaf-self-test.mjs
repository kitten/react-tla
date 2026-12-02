import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { makeLeafMutants } from '../mutants/react/leaves.mjs';
import { run } from './run.mjs';
import { fixtures as laneFixtures } from '../tree/l0/lanes/drive.mjs';
import { checkTrace, project } from '../tree/l0/lanes/checks.mjs';
import { fixtures as scheduleFixtures } from '../tree/l0/root-schedule/drive.mjs';
import { checkScheduleTrace } from '../tree/l0/root-schedule/host-trace.mjs';
import { fixtures as schedulerFixtures, replay } from '../tree/l0/scheduler/drive.mjs';
import { checkRenderTrace, renderViews } from '../tree/l0/render-phase/host-trace.mjs';
import { checkCommitTrace, commitPhases } from '../tree/l0/commit-phase/host-trace.mjs';
import { fixtures as refFixtures } from '../tree/l0/refs/drive.mjs';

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
    rejected = !(await checkTrace(project(broken.trace))).accepted;
  } catch (error) {
    if (/Unknown /.test(String(error?.message))) throw error;
    rejected = true;
  }
  if (!rejected) throw new Error(`Lane mutant was accepted in ${mode}`);
  const control = await run({ ...variant, leaf: 'lanes', fixture: lane });
  if (!(await checkTrace(project(control.trace))).accepted) throw new Error(`Lane control failed in ${mode}`);
  console.log(`PASS lanes ${mode}: the transition counter no longer advances, and the pin still does`);
}

for (const { mode, bundle } of planted['root-schedule']) {
  const variant = { source: 'main', mode, hostMode: 'mutation' };
  const broken = await run({ ...variant, leaf: 'root-schedule', fixture: schedule, mutatedBundle: bundle });
  if ((await checkScheduleTrace(schedule, broken.trace)).accepted) {
    throw new Error(`Root-schedule mutant was accepted in ${mode}`);
  }
  const control = await run({ ...variant, leaf: 'root-schedule', fixture: schedule });
  if (!(await checkScheduleTrace(schedule, control.trace)).accepted) throw new Error(`Schedule control failed in ${mode}`);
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

const renderYield = { id: 'yield', steps: [{ op: 'yield' }] };
const commitSync = { id: 'sync', steps: [{ op: 'begin', lane: 'sync' }] };
const sameDeps = {
  id: 'same-deps-quiet',
  steps: [
    { op: 'arrange', k0: 'layout', k1: 'none', k2: 'none' },
    { op: 'mount', d0: 1, e0: 4 },
    { op: 'passive' },
    { op: 'update', d0: 1, e0: 0, e1: 0, e2: 0, e3: 0, e4: 0, e5: 0 },
    { op: 'passive' },
  ],
};
const detach = refFixtures.find(({ id }) => id === 'unmount-detaches');

for (const { mode, bundle } of planted['render-phase']) {
  const variant = { source: 'main', mode, hostMode: 'mutation' };
  const broken = await run({ ...variant, leaf: 'render-phase', fixture: renderYield, mutatedBundle: bundle });
  if ((await checkRenderTrace(renderViews(broken.trace))).accepted) throw new Error(`Render mutant was accepted in ${mode}`);
  const control = await run({ ...variant, leaf: 'render-phase', fixture: renderYield });
  if (!(await checkRenderTrace(renderViews(control.trace))).accepted) {
    throw new Error(`Render control failed in ${mode}`);
  }
  console.log(`PASS render-phase ${mode}: a yielded walk ran to the end, and the pin still pauses`);
}

for (const { mode, bundle } of planted['commit-phase']) {
  const variant = { source: 'main', mode, hostMode: 'mutation' };
  const broken = await run({ ...variant, leaf: 'commit-phase', fixture: commitSync, mutatedBundle: bundle });
  if ((await checkCommitTrace(commitPhases(broken.trace))).accepted) throw new Error(`Commit mutant was accepted in ${mode}`);
  const control = await run({ ...variant, leaf: 'commit-phase', fixture: commitSync });
  if (!(await checkCommitTrace(commitPhases(control.trace))).accepted) {
    throw new Error(`Commit control failed in ${mode}`);
  }
  console.log(`PASS commit-phase ${mode}: layout effects did not run, and the pin still runs them first`);
}

for (const { mode, bundle } of planted.effects) {
  const variant = { source: 'main', mode, hostMode: 'mutation' };
  let rejected = false;
  try {
    await run({ ...variant, leaf: 'effects', fixture: sameDeps, mutatedBundle: bundle });
  } catch (error) {
    if (/Unknown /.test(String(error?.message))) throw error;
    rejected = true;
  }
  if (!rejected) throw new Error(`Effects mutant was accepted in ${mode}`);
  await run({ ...variant, leaf: 'effects', fixture: sameDeps });
  console.log(`PASS effects ${mode}: equal deps ran again, and the pin still skips them`);
}

for (const { mode, bundle } of planted.refs) {
  const variant = { source: 'main', mode, hostMode: 'mutation' };
  let rejected = false;
  try {
    await run({ ...variant, leaf: 'refs', fixture: detach, mutatedBundle: bundle });
  } catch (error) {
    if (/Unknown /.test(String(error?.message))) throw error;
    rejected = true;
  }
  if (!rejected) throw new Error(`Refs mutant was accepted in ${mode}`);
  await run({ ...variant, leaf: 'refs', fixture: detach });
  console.log(`PASS refs ${mode}: detach left the instance, and the pin still clears it`);
}
