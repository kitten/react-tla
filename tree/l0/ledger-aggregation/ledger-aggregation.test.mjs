import {execFileSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {expect, test} from 'vitest';

const script = fileURLToPath(new URL('./ledger-aggregation.mjs', import.meta.url));
const flightBuilt = existsSync(new URL('../../../.react/flight.sha', import.meta.url));
for (const source of ['main', 'release']) {
  for (const mode of ['development', 'production']) {
    const pin = source === 'main';
    test.skipIf(pin && !flightBuilt)(`ledger aggregation ${source} ${mode}`, () => {
      const result = execFileSync(process.execPath, ['--conditions=react-server', script, source, mode], {
        env: {...process.env, NODE_ENV: mode}, encoding: 'utf8', timeout: 20000,
      });
      const {traces, controls} = JSON.parse(result);
      expect(traces).toHaveLength(pin ? 32 : 1);
      expect(controls).toBe(pin ? 7 : 1);
      expect(traces[0][1].state.available).toEqual(Array(7).fill(pin));
    }, 25000);
  }
}
