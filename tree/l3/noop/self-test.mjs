import { existsSync as hasSource } from 'node:fs';
import assert from 'node:assert/strict';
import { gradeNoop, replay } from './conformance.mjs';
if (!hasSource(new URL('../../../mutants/react/leaves.mjs', import.meta.url))) {
  throw new Error('Mutation drivers require the source checkout and prepared React builds.');
}
const { makeNoopMutants } = await import('../../../mutants/react/leaves.mjs');

const call = (op, x = '', value = '') => ({ op, x, p: '', before: '', value, children: [] });
const mounted = [['host', 'value', []]];
const word = [
  { call: call('create', 'host', 'value'), frame: [] },
  { call: call('prepare'), frame: [] },
  { call: call('insert', 'host'), frame: mounted },
  { call: call('reset'), frame: mounted },
];
await replay('mutation', word);
await replay('persistence', word.slice(0, 1));
await assert.rejects(replay('unknown', word.slice(0, 1)), /Noop calls or observed tree do not match the contract/);
for (const [name, mutant] of Object.entries({
  'empty-observation': [],
  'truncate-before-reset': word.slice(0, -1),
  'corrupt-observed-frame': word.map((e, i) => i === 2 ? { ...e, frame: [] } : e),
  'extend-with-out-of-window-edit': [...word, { call: call('update', 'host', 'other'), frame: mounted }],
})) {
  await assert.rejects(replay('mutation', mutant), /Noop calls or observed tree do not match the contract/);
  console.log('PASS replay rejected ' + name);
}

for (const { mode, bundle } of makeNoopMutants()) {
  const variant = { source: 'main', mode, hostMode: 'persistence' };
  const control = await gradeNoop(variant);
  assert.ok(control.every(row => row.status === 'PASS'));
  const mutant = await gradeNoop(variant, bundle);
  assert.ok(mutant.every(row => row.status === 'FAIL' &&
    row.finding.includes('Reconciler did not pass the finalized child set')));
  console.log('PASS ' + mode + ' rejected noop-publish-child-set-prefix (' + mutant.length + ' fixtures)');
}
