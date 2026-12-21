import { createRequire } from 'node:module';
import { expect, test } from 'vitest';
import { fixtures, replay } from './drive.mjs';

const require = createRequire(new URL('../../../harness/package.json', import.meta.url));

test('the continuation fixture detects a fresh timeout after the first callback', () => {
  const fixture = fixtures.find(row => row.id === 'continuation-keeps-expiration');
  const scheduler = require('scheduler/unstable_mock');
  expect(replay(fixture, scheduler)).toEqual(['t1', 't1', 't2']);
  const restart = {
    ...scheduler,
    unstable_scheduleCallback(priority, callback, options) {
      return scheduler.unstable_scheduleCallback(priority, expired => {
        const next = callback(expired);
        if (typeof next === 'function') scheduler.unstable_scheduleCallback(priority, next);
      }, options);
    },
  };
  expect(() => replay(fixture, restart)).toThrow('continuation-keeps-expiration flush: saw t2,t1');
});
