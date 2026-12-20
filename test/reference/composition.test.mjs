import { compositionRegister } from '../../src/composition/composition-register.mjs';
import { contracts } from '../../src/contracts/public-contracts.mjs';
import { expect, test } from 'vitest';
import { checkComposition, checkControls, compositionInputs } from '../../src/reference/composition.mjs';

const snapshot = compositionInputs();
const copy = () => structuredClone(snapshot);
const edit = (input, number, pattern, change) => {
  const doc = input.docs.get(number);
  const updated = doc.text.replace(pattern, change);
  expect(updated).not.toEqual(doc.text);
  doc.text = updated;
};

test('every public pair has one disposition and every joint reference has two verified profiles', () => {
  const counts = checkComposition(snapshot);
  expect(counts.argument + counts.joint + counts.remaining).toEqual(253);
  expect(counts.remaining).toBe(snapshot.register.allow.length);
});

test('rejects a missing, duplicate or mislabelled contract pair', () => {
  const input = copy();
  const row = input.matrix.pop();
  expect(() => checkComposition(input)).toThrow(/Missing assessment/);
  input.matrix.push(row, row);
  expect(() => checkComposition(input)).toThrow(/repeated assessment/);
  input.matrix.pop();
  row[2] = row[1];
  expect(() => checkComposition(input)).toThrow(row[0]);
});

test('rejects silent removal, duplicate credit and references to an unchecked property', () => {
  const missing = copy();
  edit(missing, '0468', /^\| AP \| argument .*$/m, '');
  expect(() => checkComposition(missing)).toThrow(/changed discharge AP/);
  const twice = copy();
  edit(twice, '0468', /^\| AP \| argument .*$/m, '$&\n$&');
  expect(() => checkComposition(twice)).toThrow(/duplicate discharge AP/);
  const unverified = copy();
  edit(unverified, '0460', /\| joint \| /, '| joint | NoSuchModel#Unconfigured ');
  expect(() => checkComposition(unverified)).toThrow(/Unverified joint/);
});

test('requires a matched recorded ruling for each exception', () => {
  const input = copy();
  input.register.allow.push({ pair: 'AP', citation: 'R-999' });
  expect(() => checkComposition(input)).toThrow(/Invalid allowance/);
  input.register.allow[0].citation = 'R-398';
  expect(() => checkComposition(input)).toThrow(/Invalid allowance/);
  input.rulings.get('R-398').section += '<!-- composition-exception AP -->';
  expect(() => checkComposition(input)).toThrow(/Stale allowances/);
  const groups = input.register.families['0468'];
  groups.argument = groups.argument.split(' ').filter(id => id !== 'AP').join(' ');
  groups.remaining = 'AP';
  edit(input, '0468', '| AP | argument |', '| AP | remaining | R-398');
  expect(checkComposition(input).remaining).toEqual(snapshot.register.allow.length + 1);
  input.rulings.get('R-398').section = snapshot.rulings.get('R-398').section;
  expect(() => checkComposition(input)).toThrow(/Invalid allowance/);
  input.register.allow = [];
  expect(() => checkComposition(input)).toThrow(/Unruled pair AP/);
});

test('rejects another checked property from the same caller or borrowed rule', () => {
  const local = copy();
  edit(local, '0460', 'CompositionCommit#EffectAttachment', 'CompositionCommit#EffectDebt');
  expect(() => checkComposition(local)).toThrow(/Joint property assignment drift/);
  const reused = copy();
  edit(reused, '0470', 'ErrorBoundariesReconcilerComposition#ErrorBoundaryContractAgrees',
    'ErrorBoundariesReconcilerComposition#RetryBeforeFailureCommit');
  expect(() => checkComposition(reused)).toThrow(/Joint property assignment drift/);
});

test('rejects a dropped or unqualified companion property on a joint row', () => {
  const row = /^(\| PQ \| joint \| QueueComposition#RenderBinding) and QueueComposition#ReservationCut/m;
  const removed = copy();
  edit(removed, '0461', row, '$1');
  expect(() => checkComposition(removed)).toThrow(/Joint property assignment drift/);
  const bare = copy();
  edit(bare, '0461', row, '$1 and ReservationCut');
  expect(() => checkComposition(bare)).toThrow(/Unqualified joint property PQ/);
});

test('requires all 18 companion assignments for the 16 affected pairs independently of the direct properties', () => {
  const entries = Object.entries(snapshot.register.companions);
  expect(entries).toHaveLength(16);
  const assignments = entries.flatMap(([pair, keys]) => keys.split(' ').map(key => [pair, key]));
  expect(assignments).toHaveLength(18);
  for (const [pair, key] of assignments) {
    const companions = { ...snapshot.register.companions };
    const others = companions[pair].split(' ').filter(prop => prop !== key);
    if (others.length) companions[pair] = others.join(' ');
    else delete companions[pair];
    const register = { ...snapshot.register, companions };
    expect(() => checkComposition({ ...snapshot, register })).toThrow(/Companion property assignment drift/);
  }
});

test('checks the companion endpoint, owning rule and same caller even when another profile checks the name', () => {
  const endpoint = copy();
  edit(endpoint, '0476', 'RefProjection | EffectsRefsContract', 'RefProjection | EffectsContract');
  expect(() => checkComposition(endpoint)).toThrow(/Wrong companion endpoint FI/);
  const rule = copy();
  rule.docs.get('0460').rules.delete('b6');
  expect(() => checkComposition(rule)).toThrow(/Unverified companion EF CompositionCommit#RefProjection/);
  const other = copy();
  edit(other, '0476', 'CompositionContext#TicketPublication |', 'CompositionCommit#TicketProjection |');
  other.register.companions.GR = 'CompositionCommit#TicketProjection';
  expect(() => checkComposition(other)).toThrow(/Invalid companion caller/);
});

test('fails when a companion is missing in one or both executable profiles', () => {
  const input = copy();
  const profiles = input.profiles.filter(spec => spec.tla.endsWith('/CompositionCommit.tla'));
  expect(profiles).toHaveLength(2);
  profiles[0].properties.delete('RefProjection');
  expect(() => checkComposition(input)).toThrow(/Unpaired profile CompositionCommit#RefProjection/);
  profiles[1].properties.delete('RefProjection');
  expect(() => checkComposition(input)).toThrow(/Unverified companion EF CompositionCommit#RefProjection/);
});

test('rejects losing a second control for the same property, moving it or changing its target', () => {
  const required = [
    'EW drops parent layout cleanup\tCompositionCommit.cfg\tCallbackWord',
    'EW reverses full-deletion traversal\tCompositionCommit.alt.cfg\tCallbackWord',
  ];
  const runs = required.map(row => {
    const [key, cfg, property] = row.split('\t');
    return { kind: 'mutant', key, cfg, property };
  });
  expect(checkControls(runs, required)).toBe(2);
  expect(() => checkControls(runs.slice(0, 1), required)).toThrow(/control drift/);
  expect(() => checkControls([runs[0], { ...runs[1], cfg: runs[0].cfg }], required)).toThrow(/control drift/);
  expect(() => checkControls([runs[0], { ...runs[1], property: 'Other' }], required)).toThrow(/control drift/);
});

test('rejects stale or incomplete recorded checks', () => {
  const input = copy();
  const record = input.evidence.pop();
  expect(() => checkComposition(input)).toThrow(/Missing composition evidence/);
  input.evidence.push({ ...record, distinct: 1 });
  expect(() => checkComposition(input)).toThrow(/Invalid composition evidence/);
  input.evidence.push(record);
  input.evidence.at(-2).distinct = record.distinct;
  expect(() => checkComposition(input)).toThrow(/Invalid composition evidence/);
});

test('the projection must account for every writer and only the claimed shared state', () => {
  for (const [pair, index, value] of [['AP', 4, 'frame'], ['TU', 5, 'frame=T'], ['AG', 5, 'frame=W'],
    ['VW', 5, 'frame=V'], ['VW', 4, 'frame, life'], ['AG', 12, 'P']]) {
    const input = copy();
    input.matrix.find(row => row[0] === pair)[index] = value;
    expect(() => checkComposition(input)).toThrow('Invalid projection for ' + pair);
  }
  const input = copy();
  edit(input, '0468', /^(\| VW \| argument .*)atomic dual/m, '$1single-writer');
  expect(() => checkComposition(input)).toThrow('Invalid projection for VW');
});

test('the gate requires each projection obligation on both profiles', () => {
  const input = copy();
  for (const profile of input.profiles) {
    if (profile.tla.endsWith('/ProjectionKernel.tla')) profile.properties.delete('PublicationService');
  }
  expect(() => checkComposition(input)).toThrow(/Unchecked projection .*PublicationService/);
});

test('the catalogue generates each pair once with ordered residual obligations', () => {
  const rows = compositionRegister();
  const names = Object.keys(contracts);
  const all = new Set([...rows.values()].map(row => [row.left, row.right].sort().join('/')));
  for (const [i, a] of names.entries()) for (const b of names.slice(i + 1)) {
    expect(all.delete([a, b].sort().join('/'))).toBe(true);
  }
  expect(all.size).toBe(0);
  expect(rows.size).toBe(406);
  expect(checkComposition(snapshot).unresolved).toBe(153);
  expect(rows.get('S+FT').dependencies[0]).toContain('receiver order');
  expect(rows.get('S+FT').dependencies[1]).toContain('ready');
  expect(rows.get('OR').reason).toContain('exactly two');
  const bad = copy();
  bad.matrix[0][6] = ' ';
  expect(() => checkComposition(bad)).toThrow('Missing direction AB');
  const missing = copy();
  edit(missing, '0476', /^\| DD \| .*$/m, '');
  expect(() => checkComposition(missing)).toThrow('Contract key drift');
});
