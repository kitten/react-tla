import { expect, test } from 'vitest';
import { passiveMismatch } from './conformance.mjs';

const publish = (...screen) => ({ type: 'publish', screen });
const clean = node => ({ type: 'passive-clean', node, value: 0 });
const setup = (node, value = 0) => ({ type: 'passive-setup', node, value });
const mount = { log: [publish(0, 0), setup(2), setup(1)] };

test('reports the disputed passive sequence including across a paint', () => {
  const paint = { log: [publish(1, 1)] };
  const updates = [setup(2, 1), setup(1, 1)];
  const cleans = [clean(2), clean(1)];
  expect(passiveMismatch([mount, paint, { log: [...cleans, ...updates] }])).toBeUndefined();
  expect(passiveMismatch([mount, paint, { log: [...updates, ...cleans] }]))
    .toMatch(/0040#b4 .*Expected passive-clean\(2, 0\).*Observed passive-setup\(2, 1\)/);
  expect(passiveMismatch([mount, { log: [publish(), clean(1), clean(2)] }])).toBeUndefined();
  expect(passiveMismatch([mount, { log: [publish(), ...cleans] }]))
    .toContain('Expected passive-clean(1, 0) → passive-clean(2, 0)');
});
