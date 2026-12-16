import { expect, test } from 'vitest';
import { run } from '../../../kit/replay/run.mjs';
import { checkSamples, project } from './conformance.mjs';
import { fixtures } from './drive.mjs';

const callerRejected = /(?:Invariant CallerCanOffer is violated|invariant of CallerCanOffer is equal to FALSE)/;

test('caller can offer a sibling list beyond the explorer alphabet and size', () => {
  const requested = ['a', 'b', 'c', 'd', 'e'].map(key => [key, 'outside']);
  const visible = requested.map((description, i) => [description, 'life-' + i]);
  const e = { before: [], requested, visible, began: visible.map(([, id]) => id), ended: [] };
  expect(() => checkSamples([e])).not.toThrow();
  expect(() => checkSamples([{ ...e, visible: visible.toReversed() }])).toThrow(callerRejected);
  expect(() => checkSamples([{ ...e, began: e.began.slice(1) }])).toThrow(callerRejected);
});

test('a complete commit prefix cannot stand in for the full requested sequence', async () => {
  const fixture = fixtures.find(({ id }) => id === 'rotate-and-reverse');
  const { trace } = await run({
    source: 'release', mode: 'production', hostMode: 'persistence', leaf: 'child-reconcile', fixture,
  });
  const settled = trace.find(e => e.event === 'host:child-reconcile' && e.op === 'settled');
  expect(project(fixture, trace, 'release')).toHaveLength(fixture.steps.length);
  expect(() => project(fixture, trace.slice(0, settled.seq + 1), 'release')).toThrow();
  expect(() => project(fixture, [...trace, {
    ...settled, seq: trace.at(-1).seq + 1, op: 'end', payload: '1',
  }], 'release')).toThrow(/outside a step window/);
});

test('a removed lifetime cannot reappear in a later observation', () => {
  const description = ['a', 'A'];
  const child = [[description, 1]];
  const fixture = { steps: [[description], [], [description]].map(requested => ({ requested })) };
  const trace = [
    [['before', []], ['publish', child], ['start', 1], ['settled', child]],
    [['before', child], ['end', 1], ['publish', []], ['settled', []]],
    [['before', []], ['publish', child], ['start', 1], ['settled', child]],
  ].flatMap((entries, step) => entries.map(([op, value]) =>
    ({ event: 'host:child-reconcile', step, op, payload: JSON.stringify(value) })))
    .map((entry, seq) => ({ ...entry, seq }));
  expect(() => project(fixture, trace, 'release')).toThrow(/retired state lifetime/);
});
