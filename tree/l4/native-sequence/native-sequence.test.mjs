import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {expect, test} from 'vitest';
import {requireReplayBuild} from '../../../src/models/replay/replay-build.mjs';

const script = fileURLToPath(new URL('./observe.mjs', import.meta.url));
for (const source of ['main', 'release']) {
  for (const mode of ['development', 'production']) {
    test(`native Flight sequences ${source} ${mode}`, () => {
      if (source === 'main') requireReplayBuild('flight');
      const result = execFileSync(process.execPath, ['--conditions=react-server', script, source, mode], {
        env: {...process.env, NODE_ENV: mode}, encoding: 'utf8', timeout: 20000,
      });
      expect(JSON.parse(result)).toEqual({traces: 123, controls: 5, transfers: 123, transferControls: 5});
    }, 25000);
  }
}
