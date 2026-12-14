import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { proofLookup } from './explain.mjs';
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

test('explain joins exact keys without merging owners, profiles or evidence runs', async () => {
  const lookup = await proofLookup();
  const store = lookup('0329#b1');
  expect(store).toEqual(lookup('SelectorStore#FreshSelection'));
  expect(store).toEqual(lookup('tree/l5/library-contracts/SelectorStore.tla#FreshSelection'));
  expect(store.join('\n')).toMatch(/R-163[\s\S]+SelectorStore\.alt\.cfg[\s\S]+SelectorStore\.cfg[\s\S]+Mutant/);
  expect(lookup('tree/l0/root-schedule/ScheduleBoundary.tla#SyncBlocksStart'))
    .toEqual(lookup('ScheduleBoundary#SyncBlocksStart'));
  const queue = lookup('UpdateQueue#screenMatchesReference').join('\n');
  expect(queue).toMatch(/0010#b1[\s\S]+0010#b2[\s\S]+plan-12-bound-evidence[\s\S]+plan-14c-bound-evidence/);
  expect(lookup('0162#b1')).toContain('Prose-only: no configured property');
  expect(lookup('FlightEntryTransportLive#NoPressureHandoffWithUnreadPrefix').join('\n'))
    .toMatch(/Unbound[\s\S]+Manual.*handoff.cfg[\s\S]+expected-violation NoPressureHandoffWithUnreadPrefix exit 12/);
  expect(lookup('DevToolsHookTrace#Replay').join('\n')).toContain('Trace template');
  expect(lookup('action-result').join('\n')).toContain('Historical script  llp/0300-');
  expect(lookup('warning-replay')).toContain('Unbound: no direct LLP recipe');
  for (const key of ['0329#b0', 'SelectorStore#Fresh', 'action-result-extra']) expect(lookup(key)).toBeUndefined();
});

test('explain accepts one exact key and rejects unknown keys and extra options', () => {
  const run = (...args) => spawnSync(process.execPath, ['scripts/check-suite.mjs', 'explain', ...args], { encoding: 'utf8' });
  expect(run('pin-refresh')).toMatchObject({ status: 0, stdout: expect.stringContaining('llp/0327-'), stderr: '' });
  expect(run('unknown')).toMatchObject({ status: 1, stdout: '', stderr: 'Unknown proof: unknown\n' });
  for (const args of [[], ['0329#b1', '--list']]) {
    expect(run(...args)).toMatchObject({ status: 1, stdout: '', stderr: 'explain takes exactly one proof key.\n' });
  }
});
