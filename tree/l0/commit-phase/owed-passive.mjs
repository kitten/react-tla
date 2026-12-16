import { run } from '../../../kit/replay/run.mjs';
import { owedPassiveFixture } from './drive.mjs';
import { checkCommitScript, checkCommitTrace, commitPhases } from './host-trace.mjs';

const { trace } = await run({
  source: 'main',
  mode: 'development',
  hostMode: 'mutation',
  leaf: 'commit-phase',
  fixture: owedPassiveFixture,
});

const byStep = [];
let ready = false;
let buffered = [];
for (const event of trace) {
  if (event.event === 'host:commit-phase' && event.phase === 'ready') {
    ready = true;
    continue;
  }
  if (!ready) continue;
  if (event.event === 'host:commit-phase') buffered.push(event.phase);
  if (event.event === 'host:commit-view') {
    byStep.push({ op: event.op, pending: event.pending, phases: buffered });
    buffered = [];
  }
}

const phases = commitPhases(trace);
const accepted = (await checkCommitScript(owedPassiveFixture.steps, trace)).accepted;
const early = ['prepare', 'snapshot', 'mutation', 'reset', 'layout', 'prepare', 'snapshot', 'mutation', 'reset', 'layout'];
const earlyAccepted = (await checkCommitTrace(early, { endAt: 'layout' })).accepted;
const pause = byStep.find((step) => step.op === 'pause');
const discrete = byStep.find((step) => step.op === 'discrete');
const held = pause?.pending === 1 && pause.phases.join(',') === 'prepare,snapshot,mutation,reset,layout';
const flushedFirst = discrete?.phases[0] === 'passive' && discrete.phases[1] === 'prepare';

console.log(`phases ${phases.join(',')}`);
for (const step of byStep) {
  const pending = step.pending === undefined ? '' : ` pending=${step.pending}`;
  console.log(`${step.op}${pending} ${step.phases.join(',')}`);
}
console.log(`checkCommitTrace.accepted ${accepted}`);
console.log(`early prepare without passive ${early.join(',')} accepted ${earlyAccepted}`);

if (!held || !flushedFirst || accepted !== true || earlyAccepted !== false) {
  throw new Error('Owed passive trace was not accepted, or a second prepare was not rejected');
}
