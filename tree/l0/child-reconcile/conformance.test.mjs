import { expect, test } from 'vitest';
import { run } from '../../../kit/run.mjs';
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
});
