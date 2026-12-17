import {spawnSync} from 'node:child_process';
import {existsSync, readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {expect, test} from 'vitest';

const script = fileURLToPath(new URL('./check.mjs', import.meta.url));
const builtFlight = existsSync(new URL('../../../.react/flight.sha', import.meta.url));
const archive = new URL('../../../conformance/flight/residuals-pin-production.ndjson', import.meta.url);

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
        // File samples include fresh receiver clocks, verified during replay.
        if (source === 'main' && mode === 'production' && kind !== 'file') {
          const records = readFileSync(archive, 'utf8').trim().split('\n').map(JSON.parse);
          expect(records.filter(record => record.kind === kind)).toEqual([report]);
        }
      }, 25000);
    }
  }
}
