import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {expect, test} from 'vitest';
import {requireReplayBuild} from '../../../src/models/replay/replay-build.mjs';

const script = fileURLToPath(new URL('./ledger-aggregation.mjs', import.meta.url));
for (const source of ['main', 'release']) {
  for (const mode of ['development', 'production']) {
    const pin = source === 'main';
    test(`ledger aggregation ${source} ${mode}`, () => {
      if (pin) requireReplayBuild('flight');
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
