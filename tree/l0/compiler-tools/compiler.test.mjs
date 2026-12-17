import {existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {expect, test} from 'vitest';
const built = existsSync(new URL('../../../.react/compiler.sha', import.meta.url));
for (const source of ['main','release']) {
  for (const mode of ['development','production']) {
    test.each(['client','server'])(source + ' ' + mode + ' compiler entry %s', condition => {
      const script = fileURLToPath(new URL('./entry.mjs', import.meta.url));
      const flags = condition === 'server' ? ['--conditions=react-server'] : [];
      const trace = JSON.parse(execFileSync(process.execPath, [...flags, script, source, mode],
        {env: {...process.env, NODE_ENV: mode}, encoding: 'utf8', timeout: 15000}));
      expect(trace).toHaveLength(3);
    }, 20000);
    test.skipIf(!built).each(['plugin','helpers'])(source + ' ' + mode + ' compiler %s', name => {
      const script = fileURLToPath(new URL('./' + name + '.mjs', import.meta.url));
      const traces = JSON.parse(execFileSync(process.execPath, [script, source, mode], {
        env: {...process.env, NODE_ENV: mode}, encoding: 'utf8', timeout: 25000,
      }));
      expect(traces).toHaveLength(2);
    }, 30000);
  }
}
