import {execFileSync, spawnSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {expect, test} from 'vitest';
import {checkObservations} from '../../../scripts/model/check-observations.mjs';

const built = existsSync(new URL('../../../.react/fizz-platforms.sha', import.meta.url));
const flightBuilt = existsSync(new URL('../../../.react/flight.sha', import.meta.url));
const bunMissing = spawnSync('bun', ['--version']).error?.code === 'ENOENT';
function reject(model, trace) {
  const copy = structuredClone(trace);
  const state = copy.at(-1).state;
  switch (model) {
    case 'RequestStorage': state.contexts[3] = 'foreign'; break;
    case 'LegacyHTML': copy[2].state.output[0] = trace[0].state.plain ? 'completed' : 'none'; break;
    case 'FizzPlatforms': state.nonce = trace[0].state.resume ? 'abc' : 'xyz'; break;
    case 'PrivateFizz': (copy[5] ?? copy[1]).state.chunk = 'shell'; break;
    case 'Markup': state.result = 'complete'; break;
  }
  return copy;
}

for (const source of ['main', 'release']) {
  for (const mode of ['development', 'production']) {
    for (const target of ['node', 'browser', 'edge', 'storedEdge', 'flight', 'bun', 'fb', 'server', 'client']) {
      const script = target === 'fb' ? 'private'
        : ['server', 'client'].includes(target) ? 'markup' : 'platform';
      const file = fileURLToPath(new URL('./' + script + '.mjs', import.meta.url));
      const bun = target === 'bun';
      const flags = target === 'server' || target === 'flight' ? ['--conditions=react-server'] : [];
      test.skipIf((source === 'main' && (!built || (target === 'flight' && !flightBuilt))) || (bun && bunMissing))(
        [script, target, source, mode].join(' '), () => {
          const raw = execFileSync(bun ? 'bun' : process.execPath, [...flags, file, source, mode, target], {
            encoding: 'utf8', env: {...process.env, NODE_ENV: mode}, timeout: 15000,
          });
          const result = JSON.parse(raw);
          const expected = script === 'private' ? {PrivateFizz: source === 'main' ? 4 : 1}
            : script === 'markup' ? {Markup: 1}
            : target === 'storedEdge' || target === 'flight' ? {RequestStorage: 2}
            : {RequestStorage: 2, LegacyHTML: 2, FizzPlatforms: target === 'node' || bun ? 4 : 2};
          expect(Object.keys(result)).toEqual(Object.keys(expected));
          for (const [model, traces] of Object.entries(result)) {
            expect(traces).toHaveLength(expected[model]);
            const rejects = traces.map(trace => reject(model, trace));
            if (model === 'Markup' && source === 'main') {
              const bad = structuredClone(traces[0]);
              bad[4].state.reported = false;
              rejects.push(bad);
            }
            checkObservations('l4/fizz-platforms/' + model, traces, {rejects});
          }
        }, 25000);
    }
  }
}
