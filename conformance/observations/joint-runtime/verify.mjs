import { expect } from 'vitest';
export { traceVerifier } from '../../../src/models/replay/joint.mjs';

export function expectWitness(run, invariant = 'WitnessAbsent') {
  expect(run.status, run.output).toBe(12);
  expect(run.output).toContain(`Invariant ${invariant} is violated`);
}

export function expectAbsent(run) {
  expect(run.status, run.output).toBe(0);
  expect(run.output).toContain('No error has been found');
  expect(run.output).toContain('0 states left on queue');
}
