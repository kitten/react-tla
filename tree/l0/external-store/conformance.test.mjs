import { expect, test } from 'vitest';
import { run } from '../../../kit/replay/run.mjs';
import { checkStoreInputs, storeViews } from './observations.mjs';
import { checkObservations } from './conformance.mjs';

test('imported review accepts a caller-sized sample set outside the standalone alphabet', () => {
  const samples = [
    { before: 'left', current: 'left' },
    { before: 'middle', current: 'middle' },
    { before: 'right', current: 'throws' },
  ];
  const event = { kind: 'review', samples, retry: true };
  expect(() => checkObservations([event])).not.toThrow();
  expect(() => checkObservations([{ ...event, retry: false }])).toThrow('Invariant Agrees is violated');
});

test('store payloads cannot replace step identity or hide missing writes and reads', async () => {
  const inputs = ['mount', 'slice', 'bump', 'bump', 'flush'];
  const { trace } = await run({ source: 'release', mode: 'production', hostMode: 'mutation',
    leaf: 'external-store', fixture: { steps: inputs.map(op => ({ op })) } });
  checkStoreInputs(inputs, storeViews(trace));
  const i = trace.findIndex(e => e.op === 'write');
  const first = trace[i];
  const replace = fields => trace.with(i, { ...first, payload: JSON.stringify({ ...JSON.parse(first.payload), ...fields }) });
  for (const wrong of [replace({ op: 'write' }), replace({ step: 'flush' }), replace({ seq: 1 }),
    replace({ version: 2 }), trace.toSpliced(i, 1), trace.filter(e => e.op !== 'read'),
    trace.with(i, { ...first, step: 'notify' })]) {
    expect(() => checkStoreInputs(inputs, storeViews(wrong))).toThrow();
  }
});
