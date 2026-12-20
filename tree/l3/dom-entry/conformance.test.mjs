import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {test, expect} from 'vitest';
import {requireReplayBuild} from '../../../src/models/replay/replay-build.mjs';

for (const source of ['main', 'release']) {
  for (const mode of ['development', 'production']) {
    for (const [script, count] of [['entry', source === 'main' ? 14 : 7], ['forms', 6], ['postback', 8]]) {
      const needsFlight = source === 'main' && script === 'postback';
      test(`DOM ${script} ${source} ${mode}`, () => {
        if (needsFlight) requireReplayBuild('flight');
        const path = fileURLToPath(new URL('./' + script + '.mjs', import.meta.url));
        const traces = JSON.parse(execFileSync(process.execPath, [path, source, mode],
          {env: {...process.env, NODE_ENV: mode}, timeout: 30000}));
        expect(traces).toHaveLength(count);
      }, 35000);
    }
  }
}
