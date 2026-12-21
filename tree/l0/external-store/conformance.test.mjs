import { expect, test } from 'vitest';
import { run } from '../../../kit/replay/run.mjs';
import { checkStoreInputs, checkStoreReview, storeViews } from './observations.mjs';
import { checkObservations } from './conformance.mjs';

for (const hostMode of ['mutation', 'persistence']) {
  test(`store delivery precedes the work it triggered on ${hostMode}`, async () => {
    const inputs = ['mount', 'bump', 'replace', 'bump', 'unmount', 'bump'];
    const { trace } = await run({ source: 'release', mode: 'production', hostMode,
      leaf: 'external-store', fixture: { steps: inputs.map(op => ({ op })) } });
    const views = storeViews(trace);
    checkStoreInputs(inputs, views);
    const index = views.findIndex(e => e.op === 'notify');
    const late = views.toSpliced(index, 2);
    late.splice(index + 3, 0, ...views.slice(index, index + 2));
    expect(() => checkStoreInputs(inputs, late)).toThrow('subscription');
  });

  test(`store review precedes retry or publication on ${hostMode}`, async () => {
    for (const inputs of [['slice', 'silent', 'flush'], ['mount', 'slice', 'silent', 'flush'],
      ['mount', 'slice', 'bump', 'flush']]) {
      const { trace } = await run({ source: 'main', mode: 'production', hostMode,
        leaf: 'external-store', fixture: { steps: inputs.map(op => ({ op })) } });
      const check = events => checkStoreReview(events, storeViews(events), inputs[0] === 'slice');
      check(trace);
      const index = trace.findIndex(e => e.event === 'react:store-consistency');
      const length = inputs.includes('silent') ? 2 : 1;
      const review = trace.slice(index, index + length);
      const rest = trace.toSpliced(index, length);
      for (const wrong of [[...review, ...rest], [...rest, ...review],
        ...(length === 2 ? [trace.toSpliced(index, length, ...review.toReversed())] : [])]) {
        expect(() => check(wrong.map((event, seq) => ({ ...event, seq })))).toThrow(/review/);
      }
    }
  });
}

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

test('installation, replacement and removal follow the corresponding publication', async () => {
  const inputs = ['mount', 'replace', 'unmount'];
  const { trace } = await run({ source: 'release', mode: 'production', hostMode: 'mutation',
    leaf: 'external-store', fixture: { steps: inputs.map(op => ({ op })) } });
  const views = storeViews(trace);
  checkStoreInputs(inputs, views);
  for (const step of inputs) {
    const i = views.findIndex(event => event.step === step && event.op === 'publish');
    const wrong = views.toSpliced(i, 2, views[i + 1], views[i]);
    expect(() => checkStoreInputs(inputs, wrong)).toThrow('subscription');
  }
});
