import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {expect, test} from 'vitest';

const script = fileURLToPath(new URL('./observe.mjs', import.meta.url));
for (const source of ['main', 'release']) {
  for (const mode of ['development', 'production']) {
    test.each(['client', 'server'])(source + ' ' + mode + ' element inputs %s', condition => {
      const flags = condition === 'server' ? ['--conditions=react-server'] : [];
      const {traces, slots} = JSON.parse(execFileSync(process.execPath, [...flags, script, source, mode],
        {env: {...process.env, NODE_ENV: mode}, encoding: 'utf8', timeout: 15000}));
      expect(traces).toHaveLength(mode === 'development' ? 4 : 3);
      expect(slots).toHaveLength(condition === 'server' ? 0 : 4);
    }, 20000);
  }
}
