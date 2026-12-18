import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect } from 'vitest';
import { tlaTraceValue, withScratch } from '../../kit/host-replay.mjs';
import { checkModule } from '../checker.mjs';
import { moduleIndex, moduleLibraries } from '../specs.mjs';

const tree = fileURLToPath(new URL('../../tree', import.meta.url));
const index = moduleIndex(tree);

export function traceVerifier(model, probe, constants) {
  const modelFile = join(tree, 'l2', model + '.tla');
  const libraries = [dirname(modelFile), ...moduleLibraries(tree, index, modelFile)];
  const module = probe + '.tla';
  const source = readFileSync(new URL(module, import.meta.url), 'utf8');
  return (rows, inspect, invariant = 'WitnessAbsent') => withScratch('joint-runtime-', dir => {
    const config = 'Trace.cfg';
    writeFileSync(join(dir, module), source.replace(
      'CONSTANTS Observations, Inspect',
      `Observations == ${tlaTraceValue(rows)}\nInspect == ${inspect ? 'TRUE' : 'FALSE'}`,
    ));
    writeFileSync(join(dir, config), `INIT TraceInit
NEXT TraceNext
${constants}
CHECK_DEADLOCK FALSE
INVARIANT ${invariant}
`);
    return checkModule(module, config, dir, 1, libraries);
  });
}

export function expectWitness(run, invariant = 'WitnessAbsent') {
  expect(run.status, run.output).toBe(12);
  expect(run.output).toContain(`Invariant ${invariant} is violated`);
}

export function expectAbsent(run) {
  expect(run.status, run.output).toBe(0);
  expect(run.output).toContain('No error has been found');
  expect(run.output).toContain('0 states left on queue');
}
