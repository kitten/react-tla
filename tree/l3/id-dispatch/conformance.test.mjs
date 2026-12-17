import {execFileSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {test, expect} from 'vitest';

const flight = existsSync(new URL('../../../.react/flight.sha', import.meta.url));
const path = fileURLToPath(new URL('./observe.mjs', import.meta.url));
for (const source of ['main', 'release']) {
  for (const mode of ['development', 'production']) {
    for (const server of [false, true]) {
      const flags = server ? ['--conditions=react-server'] : [];
      const skip = server && source === 'main' && !flight;
      test.skipIf(skip)(['useId', source, mode, ...flags].join(' '), () => {
        const traces = JSON.parse(execFileSync(process.execPath, [...flags, path, source, mode],
          {env: {...process.env, NODE_ENV: mode}, timeout: 30000}));
        expect(traces).toHaveLength(server ? 1 : source === 'main' ? 3 : 2);
      }, 35000);
    }
  }
}
