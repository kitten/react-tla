import { existsSync as hasSource } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { compile } from '../../src/models/run/generate.mjs';
import { makeTraceChecker } from '../../tree/l0/update-queue/checks.mjs';
import contractMutants from '../../tree/l0/update-queue/updateQueueContract.mutants.mjs';
import modelMutants from '../../tree/l0/update-queue/updateQueue.mutants.mjs';
import { bound, positionsFor, replay, sequences } from '../replay/explore.mjs';
if (!hasSource(new URL('../../mutants/react/make.mjs', import.meta.url))) {
  throw new Error('Mutation drivers require the source checkout and prepared React builds.');
}
const { makeMutants } = await import('../../mutants/react/make.mjs');
import { fixtures } from '../../tree/l0/update-queue/drive.mjs';
import { evaluateGate } from '../reporting/allowed.mjs';
import { gradeFixture } from '../reporting/report.mjs';

function unpublishedCalculationMutant(mutants) {
  const matches = mutants.filter(({ name, file }) =>
    name === 'forget an unpublished calculation' && file.endsWith('UpdateQueueContract.tla'));
  if (matches.length !== 1) throw new Error('Expected one unpublished-calculation mutant');
  return matches[0];
}

const calculationMutant = unpublishedCalculationMutant(contractMutants);
if (calculationMutant !== unpublishedCalculationMutant(contractMutants.toReversed())) {
  throw new Error('Unpublished-calculation selection depends on manifest order');
}
const contractFile = new URL('../../public/contracts/UpdateQueueContract.tla', import.meta.url);
const contract = revised(readFileSync(contractFile, 'utf8'), calculationMutant.find, calculationMutant.replace);

await import('../../harness/trace/generate-trace-types.mjs');
const fixture = fixtures.find(({ id }) => id === 'rebase');
const bundles = makeMutants();
for (const { mode, bundle, sha } of bundles) {
  const variant = { source: 'main', mode, hostMode: 'mutation', mutatedBundle: bundle };
  const checks = await gradeFixture(variant, fixture);
  const { unexpected } = await evaluateGate(checks);
  const [check] = checks;
  if (unexpected.length !== 1 || check.finding !== 'No matching update-queue behavior' ||
      check.publications?.join('/') !== '/13/124') {
    throw new Error(`Expected a behavioral rejection of ${mode}: ${JSON.stringify(check)}`);
  }
  console.log(`PASS ${sha} ${mode}: drop-replay-copy rejected by strict gate (${check.publications.join(' → ')})`);
}

const file = new URL('../../tree/l0/update-queue/updateQueue.ts', import.meta.url);
const original = readFileSync(file, 'utf8');
const check = makeTraceChecker();
// The generated trace checker decides reachability of runtime observations.
// These faults instead violate the configured model's drained-order invariant.
const invariantMutants = modelMutants.filter(({ selfTest }) => selfTest === 'invariant');
const modelRunner = fileURLToPath(new URL('../../src/cli/model-check.mjs', import.meta.url));
if (invariantMutants.length > 0) {
  execFileSync(process.execPath, [modelRunner, '--timings',
    ...invariantMutants.flatMap(({ name }) => ['--only', name])], { stdio: 'inherit' });
}
const pending = new Map(modelMutants.filter(({ selfTest }) => selfTest !== 'invariant').map(({ name, find, replace }) => {
  if (original.split(find).length !== 2) throw new Error(`Expected one mutation site for ${name}`);
  const { source } = compile(original.replace(find, () => replace), fileURLToPath(file));
  return [name, makeTraceChecker({ model: source })];
}));
const variant = { source: 'main', mode: 'production', hostMode: 'mutation' };
const priority = (sequence) => sequence.length < bound ? 0 :
  sequence.includes('adjust') && sequence.includes('yield') ? 1 : 2;
const inputs = [...sequences()].sort((a, b) => priority(a) - priority(b));
for await (const { sequence, events } of replay(variant, inputs.map((word) => positionsFor(word).next().value))) {
  const baseline = await check(events, variant);
  if (!baseline.accepted) throw new Error(`Baseline rejected generated input: ${JSON.stringify({ sequence, baseline })}`);
  for (const [name, mutant] of pending) {
    const result = await mutant(events, variant);
    if (result.finding) throw new Error(`Mutant checker error for ${name}: ${result.finding}`);
    if (!result.accepted) {
      pending.delete(name);
      console.log(`PASS generated model mutant ${name}: ${sequence.join(' → ')}`);
    }
  }
  if (pending.size === 0) break;
}
if (pending.size > 0) throw new Error(`Generated model mutants survived: ${[...pending.keys()].join(', ')}`);

const small = [...sequences(2)];
for (const { mode, bundle } of bundles) {
  const build = { ...variant, mode, mutatedBundle: bundle };
  let rejected = false;
  for await (const { sequence, position, events } of replay(build, small.map((word) => positionsFor(word).next().value))) {
    const result = await check(events, build);
    if (result.finding) throw new Error(`Generated mutated-build checker error: ${result.finding}`);
    if (!result.accepted) {
      const [control] = await Array.fromAsync(replay({ ...build, mutatedBundle: undefined }, [{ sequence, position }]));
      if (!(await check(control.events, build)).accepted) throw new Error('Generated mutation also rejects the pinned build');
      console.log(`PASS generated drop-replay-copy ${mode}: ${sequence.join(' → ')}`);
      rejected = true;
      break;
    }
  }
  if (!rejected) throw new Error(`Generated replay accepted every mutated ${mode} trace`);
}

const traceFile = new URL('../../tree/l0/update-queue/TraceUpdateQueue.tla', import.meta.url);
const traceSource = readFileSync(traceFile, 'utf8');
function revised(source, find, replacement) {
  if (source.split(find).length !== 2) throw new Error(`Expected one trace mutation site for ${find}`);
  return source.replace(find, () => replacement);
}
function collapseDeferred(events) {
  const collapse = (mask) => (mask & ~0x3fff00) | ((mask & 0x3fff00) ? 256 : 0);
  return events.map((event) => {
    if (event.event === 'react:render-start' || event.event === 'react:commit') {
      return { ...event, lanes: collapse(event.lanes) };
    }
    if (event.event === 'react:queue-render') {
      const queued = JSON.parse(event.queued).map(([id, lane, ...rest]) => [id, collapse(lane), ...rest]);
      return { ...event, classes: collapse(event.classes), queued: JSON.stringify(queued) };
    }
    return event;
  });
}
function rootInsteadOfHook(events) {
  let root;
  return events.map((event) => {
    if (event.event === 'react:render-start') root = event.lanes;
    return event.event === 'react:queue-render' ? { ...event, classes: root } : event;
  });
}
const traceMutants = [
  {
    ruling: 'R-004', word: ['deferred-identity', 'urgent'],
    source: revised(traceSource, 'IF step.renderedHook', 'IF ~step.published THEN UNCHANGED vars ELSE IF step.renderedHook'),
  },
  {
    ruling: 'R-005', word: ['flush', 'urgent'],
    project: (events) => events.map((event) => event.event === 'host:queue-request' ?
      { ...event, id: event.label } : event),
    failure: 'Out-of-order queue call: 2',
  },
  {
    ruling: 'R-006', word: ['urgent-adjust', 'repeat-adjust', 'yield', 'urgent'],
    assertOpen: true,
    source: revised(traceSource, '~working /\\ nextId = step.id', '~working /\\ nextId = step.id /\\ rendering'),
    model: compile(revised(original, 'if (eager && (markedSkipped.size', 'if (eager && (rendering || markedSkipped.size'),
      fileURLToPath(file)).source,
  },
  { ruling: 'R-008', word: ['adjust', 'yield', 'urgent', 'transition-a'], project: collapseDeferred },
  {
    ruling: 'R-009', word: ['urgent', 'deferred-identity', 'yield'],
    source: revised(traceSource, 'step.op = "yield" -> UNCHANGED vars', 'step.op = "yield" -> rendering /\\ UNCHANGED vars'),
  },
  { ruling: 'R-010', word: ['transition-a', 'transition-b'], project: rootInsteadOfHook },
];
const generated = new Set(inputs.map((word) => word.join('/')));
for (const { ruling, word, model, source, project, failure, assertOpen } of traceMutants) {
  if (!generated.has(word.join('/'))) throw new Error(`Trace mutant ${ruling} requires an ungenerated word`);
  const [run] = await Array.fromAsync(replay(variant, [positionsFor(word).next().value]));
  if (assertOpen) {
    const request = run.events.findIndex(({ event }) => event === 'host:queue-request');
    const preceding = run.events.slice(0, request);
    const render = preceding.findLastIndex(({ event }) => event === 'react:queue-render');
    const commit = preceding.findLastIndex(({ event }) => event === 'react:root');
    if (request < 0 || render <= commit) throw new Error(`Expected an observed open hook attempt for ${ruling}`);
  }
  if (!(await makeTraceChecker({ source: assertOpen ? source : undefined })(run.events, variant)).accepted) {
    throw new Error(`Baseline rejected ${ruling} witness`);
  }
  const mutant = makeTraceChecker({ model, source });
  const result = await mutant(project ? project(run.events) : run.events, variant);
  if (result.accepted || result.finding !== failure) throw new Error(`Trace mutant ${ruling}: ${JSON.stringify(result)}`);
  console.log(`PASS generated trace mutant ${ruling}: ${word.join(' → ')}`);
}


const calculationWord = ['adjust', 'yield', 'urgent'];
if (!generated.has(calculationWord.join('/'))) throw new Error('Calculation witness is not generated');
const [calculationRun] = await Array.fromAsync(replay(variant, [positionsFor(calculationWord).next().value]));
const control = await check(calculationRun.events, variant);
const omitted = await makeTraceChecker({ contract })(calculationRun.events, variant);
if (!control.accepted || !control.observedCalculations || omitted.accepted || omitted.finding) {
  throw new Error(`Generated calculation mutant was not rejected: ${JSON.stringify({ control, omitted })}`);
}
console.log(`PASS generated contract mutant ${calculationMutant.name}: ${calculationWord.join(' → ')}`);
