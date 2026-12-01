import { expect, test } from 'vitest';
import { alphabet, bound, sequences } from './explore.mjs';

test('enumerates each word through the configured bound exactly once', () => {
  const words = [...sequences()];
  expect(words[0]).toEqual([]);
  expect(new Set(words.map((word) => word.join('/'))).size).toBe(words.length);
  expect([...Array(bound + 1)].map((_, length) => words.filter((word) => word.length === length).length))
    .toEqual([...Array(bound + 1)].map((_, length) => alphabet.length ** length));
  expect(words).toEqual([...sequences()]);
});
