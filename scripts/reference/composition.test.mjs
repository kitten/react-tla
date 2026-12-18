import { expect, test } from 'vitest';
import { checkComposition, compositionInputs } from './composition.mjs';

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

test('requires a matched recorded ruling or decision for each exception', () => {
  const input = copy();
  input.register.allow.push({ pair: 'AP', citation: 'R-999' });
  expect(() => checkComposition(input)).toThrow(/Invalid allowance/);
  input.register.allow[0].citation = 'Q116';
  expect(() => checkComposition(input)).toThrow(/Stale allowances/);
  const groups = input.register.families['0468'];
  groups.argument = groups.argument.split(' ').filter(id => id !== 'AP').join(' ');
  groups.remaining = 'AP';
  edit(input, '0468', '| AP | argument |', '| AP | remaining | Q116');
  expect(checkComposition(input).remaining).toEqual(snapshot.register.allow.length + 1);
  input.register.allow = [];
  expect(() => checkComposition(input)).toThrow(/Unruled pair AP/);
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
