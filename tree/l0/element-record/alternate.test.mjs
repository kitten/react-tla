import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {expect, test} from 'vitest';
import {requireReplayBuild} from '../../../src/models/replay/replay-build.mjs';

const runner = fileURLToPath(new URL('../../../kit/replay/core-api.mjs', import.meta.url));
for (const source of ['main', 'release']) for (const mode of ['development', 'production']) {
  test(`element record alternate ${source} ${mode}`, () => {
    if (source === 'main') requireReplayBuild('built');
    const observations = JSON.parse(execFileSync(process.execPath,
      [runner, 'element-record', source, mode, 'mutation'], {env: {...process.env, NODE_ENV: mode}}));
    expect(observations).toHaveLength(mode === 'development' ? 8 : 7);
  }, 20000);
}
