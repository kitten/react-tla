import {spawnSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {expect, test} from 'vitest';

const script = fileURLToPath(new URL('./check.mjs', import.meta.url));
const builtFlight = existsSync(new URL('../../../.react/flight.sha', import.meta.url));

for (const source of ['main', 'release']) {
  for (const mode of ['development', 'production']) {
    for (const kind of ['date', 'file', 'transport']) {
      // The ordinary React build clears the optional Flight target.
      // If present, its stamp and actual source HEAD must still match.
      test.skipIf(source === 'main' && !builtFlight)(`flight residual ${kind} ${source} ${mode}`, () => {
        const result = spawnSync(process.execPath, ['--conditions=react-server', script, kind, source], {
          env: {...process.env, NODE_ENV: mode},
          encoding: 'utf8', timeout: 20000,
        });
        expect(result.status, result.error?.message || result.stderr || result.stdout).toBe(0);
        const report = JSON.parse(result.stdout);
        expect(report).toMatchObject({kind, source, mode});
        if (kind === 'date') expect(report.cells).toHaveLength(12);
        if (kind === 'transport') expect(report.pairs).toBe(72);
        if (kind === 'file') expect(report.observations).toHaveLength(2);
      }, 25000);
    }
  }
}
