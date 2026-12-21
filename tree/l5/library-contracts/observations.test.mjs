import { expect, test } from 'vitest';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { checkCapture, readRouter, readSelectors } from './observations.mjs';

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

test.each([
  ['selectors', 'batched'], ['router', 'obsolete-first'], ['router', 'latest-first'],
])('require the complete pinned %s workload in %s order', (pattern, order) => {
  const file = fileURLToPath(new URL('replay.mjs', import.meta.url));
  const rows = JSON.parse(execFileSync(process.execPath, [file, 'production', 'mutation', pattern, order]));
  checkCapture(pattern, order, rows);
  for (let i = 0; i < rows.length; i++) {
    expect(() => checkCapture(pattern, order, rows.toSpliced(i, 1))).toThrow();
  }
  if (pattern === 'router') {
    const other = order === 'latest-first' ? 'obsolete-first' : 'latest-first';
    expect(() => checkCapture(pattern, other, rows)).toThrow();
  } else {
    rows.find(row => row.kind === 'write').value = 0;
    expect(() => checkCapture(pattern, order, rows)).toThrow();
  }
});
