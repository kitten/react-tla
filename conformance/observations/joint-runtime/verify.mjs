import { expect } from 'vitest';
import { modelVerdict, parseViolation } from '../../../src/checker/check-report.mjs';
export { traceVerifier } from '../../../src/models/replay/joint.mjs';

export function expectWitness({ run, witness }, invariant = 'WitnessAbsent') {
  expect(witness, run.output).toBe(true);
  expect(parseViolation(run)?.property).toBe(invariant);
}

export function expectAbsent({ run }) {
  expect(modelVerdict(run).pass, run.output).toBe(true);
}
