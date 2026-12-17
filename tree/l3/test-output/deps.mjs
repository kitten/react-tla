import {createRequire} from 'node:module';
export const tools = createRequire(new URL('../../../.react/source/package.json', import.meta.url));
export function dependencies(load) {
  return {
    react: load('react'),
    'scheduler/unstable_mock': load('scheduler/unstable_mock'),
    'jest-diff': tools('jest-diff'),
    'jest-matcher-utils': tools('jest-matcher-utils'),
    chalk: tools('chalk'), util: tools('util'),
  };
}
