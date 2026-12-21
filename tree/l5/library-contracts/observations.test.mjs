import { expect, test } from 'vitest';
import { readRouter, readSelectors } from './observations.mjs';

test('project only a coherent host view, including retained hidden content', () => {
  const indicator = { type: 'indicator', props: { pending: false } };
  const page = { type: 'page', props: { route: 1, value: 11 } };
  const stale = { type: 'page', props: { route: 2, value: 12 } };
  expect(readRouter([indicator, page, { ...stale, hidden: true }])).toEqual({
    view: 'content', route: 1, value: 11, pending: false,
  });
  for (const extra of [indicator, stale, { type: 'loading' }]) {
    expect(() => readRouter([indicator, page, extra])).toThrow();
  }
  expect(() => readRouter([page, indicator])).toThrow();
  const reader = { type: 'selected', props: { value: 1 } };
  expect(readSelectors([reader, reader])).toEqual([1, 1]);
  expect(() => readSelectors([reader, { ...reader, hidden: true }])).toThrow();
});
