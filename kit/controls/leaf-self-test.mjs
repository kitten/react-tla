import { existsSync as hasSource } from 'node:fs';
import { gradeChildReconcile } from '../../tree/l0/child-reconcile/conformance.mjs';
import { fixtures as childReconcileFixtures } from '../../tree/l0/child-reconcile/drive.mjs';
import { gradeStrictMode } from '../../tree/l0/strict-mode/conformance.mjs';
import { fixtures as strictModeFixtures } from '../../tree/l0/strict-mode/drive.mjs';
import { gradeErrorBoundaries } from '../../tree/l0/error-boundaries/conformance.mjs';
import { fixtures as errorBoundaryFixtures } from '../../tree/l0/error-boundaries/drive.mjs';
import { gradeActivity } from '../../tree/l0/activity/conformance.mjs';
import { fixtures as activityFixtures } from '../../tree/l0/activity/drive.mjs';
import { gradeTransitions } from '../../tree/l0/transitions/conformance.mjs';
import { fixtures as transitionsFixtures } from '../../tree/l0/transitions/drive.mjs';
import { gradeSuspense } from '../../tree/l0/suspense/conformance.mjs';
import { fixtures as suspenseFixtures } from '../../tree/l0/suspense/drive.mjs';
import { gradeExternalStore } from '../../tree/l0/external-store/conformance.mjs';
import { fixtures as storeFixtures } from '../../tree/l0/external-store/drive.mjs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
if (!hasSource(new URL('../../mutants/react/leaves.mjs', import.meta.url))) {
  throw new Error('Mutation drivers require the source checkout and prepared React builds.');
}
const { makeLeafMutants } = await import('../../mutants/react/leaves.mjs');
import { gradeCommitGenerator, gradeEffectGenerator, gradeSchedulerGenerator } from '../replay/leaves.mjs';
import { run } from '../replay/run.mjs';
import { fixtures as contextFixtures } from '../../tree/l0/context/drive.mjs';
import { fixtures as effectFixtures } from '../../tree/l0/effects/drive.mjs';
import { fixtures as laneFixtures } from '../../tree/l0/lanes/drive.mjs';
import { checkTrace, project, projectionAgrees } from '../../tree/l0/lanes/checks.mjs';
import { claimedOrdinaryFixtures, fixtures as scheduleFixtures, observeGesture } from '../../tree/l0/root-schedule/drive.mjs';
import { checkScheduleTrace } from '../../tree/l0/root-schedule/host-trace.mjs';
import { fixtures as schedulerFixtures, replay } from '../../tree/l0/scheduler/drive.mjs';
import { checkRenderTrace, renderScript, renderViews } from '../../tree/l0/render-phase/host-trace.mjs';
import { checkCommitScript } from '../../tree/l0/commit-phase/host-trace.mjs';
import { fixtures as refFixtures } from '../../tree/l0/refs/drive.mjs';

const require = createRequire(fileURLToPath(new URL('../../harness/package.json', import.meta.url)));
const planted = makeLeafMutants();
const lane = laneFixtures.find(({ id }) => id === 'independent-deferred-stays-pending');
const schedule = scheduleFixtures.find(({ id }) => id === 'sync-leaves-no-task');
const task = schedulerFixtures.find(({ id }) => id === 'expired-ignores-yield');

function requireObservation(error, expected) {
  if (!error.message.split('\n').includes(`Error: ${expected}`)) throw error;
}

for (const { mode, bundle } of planted.lanes) {
  const variant = { source: 'main', mode, hostMode: 'mutation', leaf: 'lanes', fixture: lane };
  const control = await run(variant);
  assert.equal(projectionAgrees(control.trace, lane.trace), true);
  assert.equal((await checkTrace(project(control.trace))).accepted, true);
  const broken = await run({ ...variant, mutatedBundle: bundle });
  const claims = broken.trace.filter(({ event, kind }) => event === 'host:lane-claim' && kind === 'transition');
  assert.equal(claims.length, 2);
  assert.equal(claims[1].lane, 0);
  assert.equal((await checkTrace(project(broken.trace))).accepted, false);
  console.log(`PASS lanes ${mode}: the second observed transition claimed no new lane`);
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
    if (error.message !== `${task.id} yield-now: saw `) throw error;
    saw = error.message;
  }
  if (!rejected) throw new Error(`Scheduler mutant was accepted in ${mode}`);
  const pin = fileURLToPath(new URL(
    `../../.react/source/build/node_modules/scheduler/cjs/scheduler-unstable_mock.${mode}.js`,
    import.meta.url,
  ));
  const control = replay(task, require(pin));
  if (control.join() !== task.expected.join()) throw new Error(`Scheduler control failed in ${mode}`);
  console.log(`PASS scheduler ${mode}: an expired task yielded, and the pin does not (${saw})`);
}

const renderYield = { id: 'yield', steps: [{ op: 'yield' }] };
const commitSync = { id: 'sync', steps: [{ op: 'begin', lane: 'sync' }] };
const sameDeps = effectFixtures.find(({ id }) => id === 'same-deps');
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
  if ((await checkCommitScript(commitSync.steps, broken.trace)).accepted) throw new Error(`Commit mutant was accepted in ${mode}`);
  const control = await run({ ...variant, leaf: 'commit-phase', fixture: commitSync });
  if (!(await checkCommitScript(commitSync.steps, control.trace)).accepted) {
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
    requireObservation(error, 'Effect list 1,4,0,0,0,0 did not match the fixture');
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
    requireObservation(error, 'Ref points at a detached instance');
    rejected = true;
  }
  if (!rejected) throw new Error(`Refs mutant was accepted in ${mode}`);
  await run({ ...variant, leaf: 'refs', fixture: detach });
  console.log(`PASS refs ${mode}: detach left the instance, and the pin still clears it`);
}

for (const { mode, bundle } of planted['render-restarts']) {
  const variant = { source: 'main', mode, hostMode: 'mutation', leaf: 'render-phase' };
  const fixture = { id: 'yield-leaves-work', steps: [{ op: 'yield' }, { op: 'complete' }] };
  const assess = async (mutatedBundle) => {
    const { trace } = await run({ ...variant, fixture, mutatedBundle });
    return checkRenderTrace(renderViews(trace));
  };
  assert.equal((await assess()).accepted, true);
  const mutant = await assess(bundle);
  assert.equal(mutant.outside ?? false, false);
  assert.equal(mutant.accepted, false);
  console.log(`PASS render restart mutant ${mode}: continuation reentered the outer component`);
}

for (const { mode, bundle } of planted['lanes-drop-deferred']) {
  const variant = { source: 'main', mode, hostMode: 'mutation', leaf: 'lanes' };
  const fixture = laneFixtures.find(({ id }) => id === 'sync-ahead-of-older-transition');
  const assess = async (mutatedBundle) => (await checkTrace(
    project((await run({ ...variant, fixture, mutatedBundle })).trace),
  )).accepted;
  assert.equal(await assess(), true);
  assert.equal(await assess(bundle), false);
  console.log(`PASS lost deferred lane mutant ${mode}: a sync commit dropped pending work`);
}

for (const { mode, bundle } of planted['context-no-pop']) {
  const variant = { source: 'main', mode, hostMode: 'mutation', leaf: 'context' };
  const fixture = contextFixtures.find(({ id }) => id === 'restore-outer-provider');
  await run({ ...variant, fixture });
  await assert.rejects(run({ ...variant, fixture, mutatedBundle: bundle }), (error) => {
    requireObservation(error, 'Context readings 0,0,2 did not match the fixture');
    return true;
  });
  console.log(`PASS context pop mutant ${mode}: the sibling read the inner provider`);
}

for (const { mode, bundle } of planted['gesture-flush']) {
  const hostMode = 'mutation';
  const fixture = scheduleFixtures.find(({ id }) => id === 'gesture-same-event-discrete');
  const control = await observeGesture(mode, hostMode, fixture);
  assert.equal((await checkScheduleTrace(fixture, control)).accepted, true);
  let broken;
  const old = process.env.RTLA_MUTATED_BUNDLE;
  try {
    process.env.RTLA_MUTATED_BUNDLE = bundle;
    broken = await observeGesture(mode, hostMode, fixture);
  } finally {
    if (old === undefined) delete process.env.RTLA_MUTATED_BUNDLE;
    else process.env.RTLA_MUTATED_BUNDLE = old;
  }
  assert.equal((await checkScheduleTrace(fixture, broken)).accepted, false);
  console.log(`PASS gesture flush mutant ${mode}: the follow-up walk failed to render the gesture`);
}

for (const { mode, bundle } of planted.scheduler) {
  const variant = { source: 'main', mode, hostMode: 'mutation' };
  const witness = ['schedule', 'advance', 'yield-now'];
  const pin = fileURLToPath(new URL(
    `../../.react/source/build/node_modules/scheduler/cjs/scheduler-unstable_mock.${mode}.js`,
    import.meta.url,
  ));
  assert.equal((await gradeSchedulerGenerator(variant, require(pin), [witness])).status, 'PASS');
  delete require.cache[require.resolve(bundle)];
  const broken = await gradeSchedulerGenerator(variant, require(bundle), [witness]);
  assert.equal(broken.status, 'FAIL');
  const [failure] = broken.counterexamples;
  assert.deepEqual(failure.sequence, witness);
  assert.deepEqual(failure.expected, [[], [], ['t2'], []]);
  assert.deepEqual(failure.observed, [[], [], [], ['t2']]);
  console.log(`PASS scheduler generator ${mode}: the expired callback ran only during the final flush`);
}

for (const { mode, bundle } of planted['commit-passive']) {
  const variant = { source: 'main', mode, hostMode: 'mutation', leaf: 'commit-phase' };
  const fixture = { id: 'transition-then-passive', steps: [{ op: 'begin', lane: 'concurrent' }, { op: 'flush' }] };
  const assess = async (mutatedBundle) => {
    const { trace } = await run({ ...variant, fixture, mutatedBundle });
    return checkCommitScript(fixture.steps, trace);
  };
  assert.equal((await assess()).accepted, true);
  assert.equal((await assess(bundle)).accepted, false);
  console.log(`PASS commit completion mutant ${mode}: the passive effect did not run`);
}

for (const mutant of ['effects', 'effects-no-rerun']) {
  for (const { mode, bundle } of planted[mutant]) {
    const variant = { source: 'main', mode, hostMode: 'mutation' };
    const words = [['mount', 'update']];
    assert.equal((await gradeEffectGenerator(variant, { words })).status, 'PASS');
    const broken = await gradeEffectGenerator(variant, { words, mutatedBundle: bundle });
    assert.equal(broken.status, 'FAIL');
    assert.equal(broken.counterexamples[0].finding, 'Effect lists do not match the model for this input');
    console.log(`PASS ${mutant} generator ${mode}: the update produced the wrong effect list`);
  }
}

for (const { mode, bundle } of planted['render-leaf-ignores-yield']) {
  const variant = { source: 'main', mode, hostMode: 'mutation', leaf: 'render-phase' };
  const fixture = { steps: ['yield', 'yield', 'yield', 'complete'].map(op => ({ op })) };
  const assess = async (mutatedBundle) => {
    const { trace } = await run({ ...variant, fixture, mutatedBundle });
    const views = renderViews(trace);
    if (mutatedBundle) {
      const script = renderScript(views);
      assert.equal(script.rejected, undefined);
      assert.ok(script.steps.some(({ op, input, logCount }) =>
        op === 'complete-deferred' && input === 'slice' && logCount === 1));
    }
    return checkRenderTrace(views);
  };
  assert.equal((await assess()).accepted, true);
  const mutant = await assess(bundle);
  assert.equal(mutant.accepted, false);
  assert.equal(mutant.outside ?? false, false);
  assert.equal(mutant.unwindSuffix ?? false, false);
  console.log(`PASS final render slice ${mode}: ignoring the host leaf yield published too early`);
}

for (const { mode, bundle } of planted['context-no-bailout-propagation']) {
  const variant = { source: 'main', mode, hostMode: 'mutation', leaf: 'context' };
  const fixture = contextFixtures.find(({ id }) => id === 'bailout-propagation');
  await run({ ...variant, fixture });
  await assert.rejects(run({ ...variant, fixture, mutatedBundle: bundle }), error => {
    requireObservation(error, 'Context readings 0,0,1 did not match the fixture');
    return true;
  });
  console.log(`PASS context bailout ${mode}: stale context after an outer provider update`);
}

for (const { mode, bundle } of planted['schedule-sync-only-selection']) {
  const fixture = scheduleFixtures.find(({ id }) => id === 'same-root-default-and-discrete');
  const variant = { source: 'main', mode, hostMode: 'mutation', leaf: 'root-schedule', fixture };
  const control = await run(variant);
  const broken = await run({ ...variant, mutatedBundle: bundle });
  assert.equal((await checkScheduleTrace(fixture, control.trace)).accepted, true);
  assert.equal((await checkScheduleTrace(fixture, broken.trace)).accepted, false);
  console.log(`PASS combined same-root lanes ${mode}: selecting sync alone does not match the contract`);
}

async function observePlantedGesture(mode, hostMode, fixture, bundle) {
  const old = process.env.RTLA_MUTATED_BUNDLE;
  try {
    process.env.RTLA_MUTATED_BUNDLE = bundle;
    return await observeGesture(mode, hostMode, fixture);
  } finally {
    if (old === undefined) delete process.env.RTLA_MUTATED_BUNDLE;
    else process.env.RTLA_MUTATED_BUNDLE = old;
  }
}

for (const { mode, bundle } of planted['schedule-gesture-preempts-ordinary']) {
  const fixture = scheduleFixtures.find(({ id }) => id === 'gesture-same-root-default');
  const hostMode = 'mutation';
  const control = await observeGesture(mode, hostMode, fixture);
  const broken = await observePlantedGesture(mode, hostMode, fixture, bundle);
  assert.equal((await checkScheduleTrace(fixture, control)).accepted, true);
  assert.equal((await checkScheduleTrace(fixture, broken)).accepted, false);
  console.log(`PASS same-root gesture priority ${mode}: choosing gesture ahead of ordinary work does not match the contract`);
}

for (const [mutant, fixtureId] of [
  ['schedule-task-during-gesture-commit', 'gesture-suspends-transition-task'],
  ['schedule-ignore-gesture-restart', 'gesture-rerenders-after-same-root-update'],
  ['schedule-cancel-detached-task', 'gesture-ordinary-keeps-detached-transition-task'],
  ['schedule-cancel-detached-task', 'detached-default-before-gesture'],
  ['schedule-cancel-detached-task', 'detached-continuous-before-gesture'],
  ['schedule-cancel-detached-task', 'detached-gesture-default-before-transition'],
  ['schedule-cancel-detached-task', 'detached-gesture-continuous-before-transition'],
  ['schedule-cancel-detached-task', 'sweep-default-local-blocking-one'],
  ['schedule-cancel-detached-task', 'sweep-default-cross-blocking-one'],
  ['schedule-cancel-detached-task', 'sweep-default-transition-paint'],
  ['schedule-cancel-detached-task', 'sweep-default-count-2-queued'],
  ['schedule-drop-gesture-callback', 'gesture-renders-in-scheduler-task'],
  ['schedule-sync-gesture-cancels-task', 'rr8-m1-cross'],
  ['schedule-sync-gesture-cancels-task', 'rr8-m1-paint'],
  ['schedule-keep-idle-detached-callback', 'rr8-m2-paint'],
  ['schedule-keep-idle-detached-callback', 'rr8-m2-yield'],
  ['schedule-detached-continues-after-reschedule', 'rr8-m3-yield'],
  ['schedule-default-interrupts-transition', 'rr8-m1-wip-yield'],
  ['schedule-default-interrupts-transition', 'rr8-m1-wip-flush'],
  ['schedule-stale-task-exits', 'rr8-m2-control'],
  ['schedule-stale-task-exits', 'rr8-m3-control'],
  ['schedule-ignore-gesture-restart', 'rr9-m2-default-yield'],
  ['schedule-ignore-gesture-restart', 'rr9-m2-default-flush'],
  ['schedule-default-interrupts-transition', 'rr9-m4c-default-yield'],
  ['schedule-default-interrupts-transition', 'rr9-m4c-default-flush'],
  ['schedule-prepend-root', 'rr9-m4a-order-yield'],
  ['schedule-prepend-root', 'rr9-m4a-order-flush'],
]) {
  const fixture = scheduleFixtures.find(({ id }) => id === fixtureId);
  assert.ok(fixture, fixtureId);
  for (const { mode, bundle } of planted[mutant]) for (const hostMode of ['mutation', 'persistence']) {
    const control = await observeGesture(mode, hostMode, fixture);
    assert.deepEqual(await checkScheduleTrace(fixture, control), { accepted: true });
    const broken = await observePlantedGesture(mode, hostMode, fixture, bundle);
    // A projection failure is not evidence that the contract rejects the plant.
    assert.deepEqual(await checkScheduleTrace(fixture, broken), { accepted: false });
    if (fixtureId.startsWith('sweep-')) {
      // Test the final observed failure independently of any earlier
      // pending-bit or callback-identity difference in the planted trace.
      const finalOnly = [...control.slice(0, -1), broken.at(-1)];
      assert.deepEqual(await checkScheduleTrace(fixture, finalOnly), { accepted: false });
    }
    console.log(`PASS ${mutant} ${fixtureId} ${mode}/${hostMode}: HostSchedule rejected the observed behavior`);
  }
}

for (const { mode, bundle } of planted['claimed-sync-only']) {
  const hostMode = 'mutation';
  const fixture = scheduleFixtures.find(({ id }) => id === 'gesture-claimed-default-followup');
  const control = await observeGesture(mode, hostMode, fixture);
  assert.equal((await checkScheduleTrace(fixture, control)).accepted, true);
  const broken = await observePlantedGesture(mode, hostMode, fixture, bundle);
  assert.equal((await checkScheduleTrace(fixture, broken)).accepted, false);
  for (const ordinary of claimedOrdinaryFixtures) {
    const variant = { source: 'main', mode, hostMode, leaf: 'root-schedule', fixture: ordinary };
    const pin = (await run(variant)).trace;
    const plant = (await run({ ...variant, mutatedBundle: bundle })).trace;
    assert.equal((await checkScheduleTrace(ordinary, pin, 'main')).accepted, true);
    assert.equal((await checkScheduleTrace(ordinary, plant, 'main')).accepted, false);
  }
  for (const fixture of claimedOrdinaryFixtures) {
    const variant = { source: 'release', mode, hostMode, leaf: 'root-schedule', fixture };
    const stable = (await run(variant)).trace;
    assert.equal((await checkScheduleTrace(fixture, stable, 'release')).accepted, true);
    assert.equal((await checkScheduleTrace(fixture, stable, 'main')).accepted, false);
  }
  console.log(`PASS claimed default cutoff ${mode}: the narrowed walk left default work deferred`);
}

for (const { mode, bundle } of planted['commit-eager-passive']) {
  const variant = { source: 'main', mode, hostMode: 'mutation' };
  const words = [['begin', 'layout']];
  assert.equal((await gradeCommitGenerator(variant, { words })).status, 'PASS');
  const broken = await gradeCommitGenerator(variant, { words, mutatedBundle: bundle });
  assert.equal(broken.status, 'FAIL');
  assert.deepEqual(broken.counterexamples, [{ sequence: words[0] }]);
  console.log(`PASS eager passive ${mode}: passive ran inside the generated layout window`);
}

for (const { mode, bundle } of planted['external-store-skip-review']) {
  for (const hostMode of ['mutation', 'persistence']) {
    const variant = { source: 'main', mode, hostMode };
    const fixture = storeFixtures.find(({ id }) => id === 'validate-new-readers');
    assert.equal((await gradeExternalStore(variant, fixture)).status, 'PASS');
    const broken = await gradeExternalStore(variant, fixture, bundle);
    assert.equal(broken.status, 'FAIL');
    assert.match(broken.finding, /Consistency review failed to discard the stale first attempt/);
    console.log(`PASS external-store-skip-review ${mode}/${hostMode}: mixed first mount did not pass`);
  }
}


for (const { mode, bundle } of planted['suspense-drop-boundary-listener']) {
  for (const hostMode of ['mutation', 'persistence']) {
    const variant = { source: 'main', mode, hostMode };
    const fixture = suspenseFixtures.find(({ id }) => id === 'first-mount');
    assert.equal((await gradeSuspense(variant, fixture)).status, 'PASS');
    const broken = await gradeSuspense(variant, fixture, bundle);
    assert.equal(broken.status, 'FAIL');
    assert.match(broken.finding, /^Missing or early boundary retry for a$/);
    console.log(`PASS suspense-drop-boundary-listener ${mode}/${hostMode}: missing retry was rejected`);
  }
}


for (const { mode, bundle } of planted['transitions-settle-before-group-drains']) {
  for (const hostMode of ['mutation', 'persistence']) {
    const variant = { source: 'main', mode, hostMode };
    const fixture = transitionsFixtures.find(({ id }) => id === 'entanglement');
    assert.equal((await gradeTransitions(variant, fixture)).status, 'PASS');
    const broken = await gradeTransitions(variant, fixture, bundle);
    assert.equal(broken.status, 'FAIL');
    assert.match(broken.finding, /Overlapping completion did not use one counted scope/);
    console.log(`PASS transitions-settle-before-group-drains ${mode}/${hostMode}`);
  }
}

for (const { mode, bundle } of planted['activity-render-hidden-in-foreground']) {
  for (const hostMode of ['mutation', 'persistence']) {
    const variant = { source: 'main', mode, hostMode };
    const fixture = activityFixtures.find(({ id }) => id === 'prerender');
    assert.equal((await gradeActivity(variant, fixture)).status, 'PASS');
    const broken = await gradeActivity(variant, fixture, bundle);
    assert.equal(broken.status, 'FAIL');
    assert.match(broken.finding, /^Hidden mount rendered in the foreground turn/);
    console.log(`PASS activity-render-hidden-in-foreground ${mode}/${hostMode}`);
  }
}

for (const { mode, bundle } of planted['error-boundaries-skip-class-capture']) {
  for (const hostMode of ['mutation', 'persistence']) {
    const variant = { source: 'main', mode, hostMode };
    const full = errorBoundaryFixtures.find(({ id }) => id === 'nearest-and-reset');
    const fixture = { ...full, steps: full.steps.slice(0, 3) };
    assert.equal((await gradeErrorBoundaries(variant, fixture)).status, 'PASS');
    const broken = await gradeErrorBoundaries(variant, fixture, bundle);
    assert.equal(broken.status, 'FAIL');
    assert.match(broken.finding, /Error-boundaries contract replay failed:[\s\S]*(?:Invariant Agrees is violated|invariant of Agrees is equal to FALSE)/);
    console.log('PASS error-boundaries-skip-class-capture ' + mode + '/' + hostMode);
  }
}

for (const name of ['strict-mode-skip-second-call', 'strict-mode-skip-passive-cleanup']) {
  for (const { mode, bundle } of planted[name]) {
    for (const hostMode of ['mutation', 'persistence']) {
      const variant = { source: 'main', mode, hostMode };
      const fixture = strictModeFixtures.find(({ id }) => id === 'strict-both');
      assert.equal((await gradeStrictMode(variant, fixture)).status, 'PASS');
      const broken = await gradeStrictMode(variant, fixture, bundle);
      assert.equal(broken.status, 'FAIL');
      assert.match(broken.finding, /Strict Mode contract replay failed:[\s\S]*(?:Invariant EachOffered is violated|invariant of EachOffered is equal to FALSE)/);
      console.log('PASS ' + name + ' ' + mode + '/' + hostMode);
    }
  }
}

for (const { mode, bundle } of planted['child-reconcile-skip-moves']) {
  const variant = { source: 'main', mode, hostMode: 'mutation' };
  const fixture = childReconcileFixtures.find(({ id }) => id === 'rotate-and-reverse');
  assert.equal((await gradeChildReconcile(variant, fixture)).status, 'PASS');
  const broken = await gradeChildReconcile(variant, fixture, bundle);
  assert.equal(broken.status, 'FAIL');
  assert.match(broken.finding, /Child-reconcile replay failed:[\s\S]*(?:Invariant CallerCanOffer is violated|invariant of CallerCanOffer is equal to FALSE)/);
  console.log('PASS child-reconcile-skip-moves ' + mode + ': public replay rejected the stale order');
}
