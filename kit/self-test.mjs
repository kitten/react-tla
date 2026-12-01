import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { tlaPackage } from '../scripts/specs.mjs';
import { makeTraceChecker } from '../tree/l0/update-queue/checks.mjs';
import modelMutants from '../tree/l0/update-queue/updateQueue.mutants.mjs';
import { bound, replay, sequences } from './explore.mjs';
import { makeMutants } from '../mutants/react/make.mjs';
import { fixtures } from '../tree/l0/update-queue/drive.mjs';
import { evaluateGate } from './allowed.mjs';
import { gradeFixture } from './report.mjs';

await import('../harness/generate-trace-types.mjs');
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

const { compile } = await import(pathToFileURL(join(tlaPackage, 'dist/compile.js')).href);
const file = new URL('../tree/l0/update-queue/updateQueue.ts', import.meta.url);
const original = readFileSync(file, 'utf8');
const check = makeTraceChecker();
const pending = new Map(modelMutants.map(({ name, find, replace }) => {
  if (original.split(find).length !== 2) throw new Error(`Expected one mutation site for ${name}`);
  const { source } = compile(original.replace(find, () => replace), fileURLToPath(file));
  return [name, makeTraceChecker({ model: source })];
}));
const variant = { source: 'main', mode: 'production', hostMode: 'mutation' };
const priority = (sequence) => sequence.length < bound ? 0 :
  sequence.includes('adjust') && sequence.includes('yield') ? 1 : 2;
const inputs = [...sequences()].sort((a, b) => priority(a) - priority(b));
for await (const { sequence, events } of replay(variant, inputs)) {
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
  for await (const { sequence, events } of replay(build, small)) {
    const result = await check(events, build);
    if (result.finding) throw new Error(`Generated mutated-build checker error: ${result.finding}`);
    if (!result.accepted) {
      const [control] = await Array.fromAsync(replay({ ...build, mutatedBundle: undefined }, [sequence]));
      if (!(await check(control.events, build)).accepted) throw new Error('Generated mutation also rejects the pinned build');
      console.log(`PASS generated drop-replay-copy ${mode}: ${sequence.join(' → ')}`);
      rejected = true;
      break;
    }
  }
  if (!rejected) throw new Error(`Generated replay accepted every mutated ${mode} trace`);
}
