import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {expect, test} from 'vitest';
import {
  checkModule, contracts, jointGroups, moduleIndex, moduleLibraries, stageProfile, tree, withScratch,
} from '@0no-co/react-tla';
import {configuredSpecs} from '../../src/checker/specs.mjs';
import {compositionInputs} from '../../src/reference/composition.mjs';
import delivery from '../../tree/l4/flight-wire/paired-delivery.mutants.mjs';
import streams from '../../tree/l4/flight-wire/paired-stream.mutants.mjs';
import ids from '../../tree/l4/use-id/useId.mutants.mjs';
import store from '../../tree/l0/external-store/external-store.mutants.mjs';
import publication from '../../tree/l0/external-store/store-publication.mutants.mjs';
import commits from '../../tree/l2/reconciler/commit-errors.mutants.mjs';
import lifetime from '../../tree/l2/reconciler/child-lifetime.mutants.mjs';
import state from '../../tree/l0/hook-dispatch/useStateBailout.mutants.mjs';

// The inputs to these checks already run in the focused model and capture suites.
const profiles = new Map(configuredSpecs(tree).map(p => [p.name, p]));
const controls = [...delivery, ...streams, ...ids, ...store, ...publication, ...commits, ...lifetime, ...state];
const {docs, register} = compositionInputs();
const limits = docs.get('0450').text.split('## Observation limits\n')[1].split('\n## ')[0];
const witnesses = new Map([
  ['FlightPairedDelivery', 'isolated byte ownership'],
  ['FlightPairedStream', 'independent enabled reads'],
  ['UseIdHydration', 'attributes diverge from hooks'],
  ['ExternalStore', 'missed write requests work'],
  ['StorePublication', 'both drained labels'],
  ['CommitErrors', 'cleanup continues after throw'],
  ['ChildLifetime', 'transfer resets state'],
  ['ChildLifetimeSuspense', 'stale wake ignored'],
  ['UseStateBailout', 'signed zeros differ'],
]);

function validate(text) {
  assert.match(text, /Each row is conditional on its premises/);
  const remaining = new Map(witnesses);
  for (const line of text.split('\n').filter(line => /^\| \w+#/.test(line))) {
    const [key, host, premise, service, witness, control] = line.slice(2, -2).split(' | ');
    const [name, property] = key.split('#');
    assert.ok(host?.trim() && premise?.trim() && service?.trim(), key);
    assert.equal(remaining.get(name), witness, key);
    assert.ok(remaining.delete(name), key);
    assert.ok(profiles.get(name).properties.has(property), key);
    assert.ok(!Object.hasOwn(contracts, name) && !Object.hasOwn(jointGroups, name), key);
    assert.ok(controls.some(row => row.property === property && row.name === control &&
      (row.config ?? (row.module ?? row.file).replace('.tla', '.cfg')) === name + '.cfg'), key);
  }
  assert.equal(remaining.size, 0);
}

test('bounded observations identify their own premises, properties and controls', () => {
  validate(limits);
  for (const [before, after] of [
    ['refresh after listening', ''], ['#RetainedIds', '#StableOnUpdate'],
    ['missed write requests work', 'first layout is always fresh'],
    ['Each row is conditional on its premises', 'Each row is an automatic group'],
  ]) expect(() => validate(limits.replace(before, after))).toThrow();
});

test('separate observations preserve registered composition and gate inputs', () => {
  const companions = new Set(Object.values(register.companions).flatMap(names => names.split(' ')));
  for (const key of ['CompositionIdentity#ChildrenRoot', 'CompositionCommit#RefProjection',
    'CompositionResource#ReadyView']) {
    expect(companions.has(key)).toBe(true);
    const [name, property] = key.split('#');
    for (const suffix of ['', '.alt']) expect(profiles.get(name + suffix).properties.has(property)).toBe(true);
  }
  expect(jointGroups.StoreAttempts.premises).toContain('selectorAdapter');
  expect(jointGroups.LifetimeHistory.premises).toContain('normalizedTopology');
  expect(contracts.ExternalStoreContract[1]).toContain('Offer');
  const read = path => readFileSync(new URL('../../kit/replay/' + path, import.meta.url), 'utf8');
  expect(read('core-api.mjs')).toContain("'use-id': ['l4/use-id', 'observeUseId', 'dom']");
  expect(read('leaves.mjs')).toContain('gradeCoreApi(variant)');
});

test('cleanup is eligible for commit recovery and a throwing event handler is outside the domain', () => {
  withScratch('rtla-eligibility-', dir => {
    const file = stageProfile(dir, 'Eligibility', `---- MODULE Eligibility ----
EXTENDS CommitErrors
Stop == FALSE /\\ UNCHANGED vars
Sites == /\\ <<"layout-clean","inner",2,FALSE>> \\in Inputs
         /\\ <<"passive-clean","inner",2,FALSE>> \\in Inputs
         /\\ <<"click","inner",2,FALSE>> \\notin Inputs
         /\\ <<"async","inner",2,FALSE>> \\notin Inputs
====`, 'CONSTANT FaultSlots = {2}\nINIT Init\nNEXT Stop\nCHECK_DEADLOCK FALSE\nINVARIANT Sites\n');
    const libraries = moduleLibraries(tree, moduleIndex(tree), file);
    const result = checkModule('Eligibility.tla', 'Eligibility.cfg', dir, 1, libraries);
    expect(result.status, result.output).toBe(0);
  });
});
