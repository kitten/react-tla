import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {expect, test} from 'vitest';

const script = fileURLToPath(new URL('./check.mjs', import.meta.url));

test.each([
  ['date', 'main', 'development'],
  ['date', 'main', 'production'],
  ['date', 'release', 'development'],
  ['date', 'release', 'production'],
  ['file', 'main', 'development'],
  ['file', 'main', 'production'],
  ['file', 'release', 'development'],
  ['file', 'release', 'production'],
  ['transport', 'main', 'development'],
  ['transport', 'main', 'production'],
  ['transport', 'release', 'development'],
  ['transport', 'release', 'production'],
])('flight residual %s %s %s', (kind, source, mode) => {
  const result = spawnSync(process.execPath, ['--conditions=react-server', script, kind, source], {
    env: {...process.env, NODE_ENV: mode},
    encoding: 'utf8',
  });
  expect(result.status, result.stderr || result.stdout).toBe(0);
  expect(result.stdout).toContain(`"kind":"${kind}"`);
});
