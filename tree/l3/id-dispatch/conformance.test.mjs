import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {test, expect} from 'vitest';
import {requireReplayBuild} from '../../../src/models/replay/replay-build.mjs';

const path = fileURLToPath(new URL('./observe.mjs', import.meta.url));
for (const source of ['main', 'release']) {
  for (const mode of ['development', 'production']) {
    for (const server of [false, true]) {
      const flags = server ? ['--conditions=react-server'] : [];
      test(['useId', source, mode, ...flags].join(' '), () => {
        if (server && source === 'main') requireReplayBuild('flight');
        const traces = JSON.parse(execFileSync(process.execPath, [...flags, path, source, mode],
          {env: {...process.env, NODE_ENV: mode}, timeout: 30000}));
        expect(traces).toHaveLength(server ? 1 : source === 'main' ? 3 : 2);
      }, 35000);
    }
  }
}
