import {execFileSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {expect, test} from 'vitest';

const flightBuilt = existsSync(new URL('../../../.react/flight.sha', import.meta.url));
for (const source of ['main', 'release']) {
  for (const mode of ['development', 'production']) {
    for (const target of ['client', 'server']) {
      const server = target === 'server';
      const script = fileURLToPath(new URL('./' + target + '.mjs', import.meta.url));
      const flags = server ? ['--conditions=react-server'] : [];
      test.skipIf(server && source === 'main' && !flightBuilt)(
        `cache and use on ${target} ${source} ${mode}`, () => {
          const output = execFileSync(process.execPath, [...flags, script, source, mode], {
            env: {...process.env, NODE_ENV: mode}, encoding: 'utf8', timeout: 15000,
          });
          const {traces, controls} = JSON.parse(output);
          expect(controls).toBe(server ? 5 : 4);
          if (server) {
            expect(traces.map(trace => trace[0].state.outcome)).toEqual(['skip', 'fulfill', 'reject', 'abort']);
            expect(traces.map(trace => trace.length)).toEqual([23, 25, 25, 25]);
          } else {
            expect(traces.map(trace => trace[0].state.seedFirst)).toEqual([false, true]);
            expect(traces.map(trace => trace.length)).toEqual([7, 7]);
          }
        }, 20000);
    }
  }
}
