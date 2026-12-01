import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { checkPairing } from './pairing.mjs';
import { readConfig } from './specs.mjs';

let root;
const write = (name, value) => writeFileSync(join(root, name), value);
const doc = (rule, invariants = '') => write('llp/0010-example.explainer.md', `
# Example

**Type:** Explainer
**Status:** Draft

## Behaviour

### B1: Example rule

${rule}

## Invariants

${invariants}
`);
const moduleFile = (comment) => write('tree/Example.tla', `
---- MODULE Example ----
${comment}
SomeProperty == TRUE
====
`);
const target = 'TLA tree/Example.tla#SomeProperty';

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'react-tla-pairing-'));
  mkdirSync(join(root, 'tree'));
  mkdirSync(join(root, 'llp'));
  write('tree/Example.cfg', 'INVARIANT SomeProperty\n');
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

test('checks named properties and the LLP backlink for an applicable invariant', () => {
  doc(target, `INV-ATOMIC ${target}`);
  moduleFile('(* @ref LLP 0010#b1 @invariant INV-ATOMIC *)');
  expect(checkPairing(root)).toEqual({ errors: [], propertyCount: 1, llpCount: 1 });

  moduleFile('(* @ref LLP 0010#b1 *)');
  expect(checkPairing(root).errors).toContain('LLP 0010: INV-ATOMIC has no matching check');
});

test('rejects an unpaired rule and an unannotated property', () => {
  doc('A rule without a target');
  moduleFile('');
  expect(checkPairing(root).errors).toEqual([
    'tree/Example.tla#SomeProperty: missing LLP rule reference',
    'LLP 0010#b1: unpaired rule',
  ]);
});

test('reads plural configuration sections, uppercase properties and trailing directives', () => {
  expect(readConfig('SPECIFICATION Spec\nINVARIANTS\n TYPE_OK\nPROPERTIES Live\nCHECK_DEADLOCK FALSE\n'))
    .toEqual({
      properties: new Map([['TYPE_OK', 'INVARIANT'], ['Live', 'PROPERTY']]),
      rest: ['SPECIFICATION Spec', 'CHECK_DEADLOCK FALSE'],
    });
});
