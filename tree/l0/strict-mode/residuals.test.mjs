import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {expect, test} from 'vitest';

const script = fileURLToPath(new URL('./residuals.mjs', import.meta.url));

test.each([
  ['main', 'development'],
  ['main', 'production'],
  ['release', 'development'],
  ['release', 'production'],
])('strict mode residual trace %s %s', (source, mode) => {
  const result = spawnSync(process.execPath, [script, source, mode], {
    // A standalone conformance run must ignore the mutation harness override.
    env: {...process.env, NODE_ENV: mode, RTLA_MUTATED_BUNDLE: script + '.missing'},
    encoding: 'utf8',
  });
  expect(result.status, result.stderr || result.stdout).toBe(0);
  expect(Object.keys(JSON.parse(result.stdout).cells)).toEqual(['layout', 'update', 'readers', 'reconnect', 'render']);
});
