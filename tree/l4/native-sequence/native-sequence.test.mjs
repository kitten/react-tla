import {execFileSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {expect, test} from 'vitest';

const script = fileURLToPath(new URL('./observe.mjs', import.meta.url));
const flightBuilt = existsSync(new URL('../../../.react/flight.sha', import.meta.url));
for (const source of ['main', 'release']) {
  for (const mode of ['development', 'production']) {
    test.skipIf(source === 'main' && !flightBuilt)(`native Flight sequences ${source} ${mode}`, () => {
      const result = execFileSync(process.execPath, ['--conditions=react-server', script, source, mode], {
        env: {...process.env, NODE_ENV: mode}, encoding: 'utf8', timeout: 20000,
      });
      expect(JSON.parse(result)).toEqual({traces: 54, controls: 4});
    }, 25000);
  }
}
