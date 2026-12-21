import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { checkObservations } from '../../../src/models/replay/check-observations.mjs';

const replay = fileURLToPath(new URL('replay.mjs', import.meta.url));
const contracts = fileURLToPath(new URL('../../../public/contracts/', import.meta.url));
const config = readFileSync(new URL('CacheRouter.alt.cfg', import.meta.url), 'utf8');

function project(rows, order) {
  const expected = {
    suspended: ['frame', 'navigate', 'peek', 'frame', 'drained', 'settle', 'frame', 'drained'],
    prefetched: ['frame', 'settle', 'drained', 'navigate', 'peek', 'frame', 'frame', 'drained'],
    'batched-return': ['frame', 'navigate', 'peek', 'navigate', 'peek', 'frame', 'frame', 'drained'],
    return: ['frame', 'navigate', 'peek', 'frame', 'drained', 'navigate', 'peek', 'frame', 'drained'],
  }[order];
  expect(rows.map(row => row.kind)).toEqual(expected);
  let wanted = 1, cache = [11, 0], screen;
  const trace = [{ state: { left: 5, wanted, cache } }];
  for (const row of rows) {
    if (row.kind === 'peek' || row.kind === 'drained') {
      expect(row.screen).toEqual(screen);
      continue;
    }
    if (row.kind === 'frame') screen = row.screen;
    else {
      expect(row.route).toBe((order === 'return' || order === 'batched-return') && wanted === 2 ? 1 : 2);
      if (row.kind === 'navigate') wanted = row.route;
      else cache = [11, 12];
    }
    trace.push({ state: { left: 5 - trace.length, wanted, cache, screen } });
  }
  expect(screen).toEqual({ view: 'content', route: wanted, value: wanted + 10, pending: false });
  return trace;
}

for (const source of ['main', 'release']) for (const mode of ['development', 'production']) {
  for (const host of ['mutation', 'persistence']) {
    test(`two-route cache ${source} ${mode} ${host}`, () => {
      for (const order of ['suspended', 'prefetched', 'return', 'batched-return']) {
        const rows = JSON.parse(execFileSync(process.execPath, [replay, mode, host, 'router', order, source]));
        const trace = project(rows, order);
        const pending = trace.findIndex(row => row.state.screen?.pending);
        const batched = order === 'batched-return';
        expect(pending).toBe(order === 'prefetched' || batched ? 4 : 3);
        const changes = [{ value: 12 }, { view: 'fallback' }];
        // At home a clear indicator can itself complete the return. Once
        // complete, a new pending frame would require another navigation.
        if (!batched) changes.push({ pending: false });
        const rejects = changes.map(change => {
          const bad = structuredClone(trace);
          bad[pending].state.screen = { ...bad[pending].state.screen, ...change };
          return bad;
        });
        if (batched) {
          const reversed = structuredClone(trace);
          reversed[pending].state.screen.pending = false;
          reversed.at(-1).state.screen.pending = true;
          rejects.push(reversed);
        }
        const stale = structuredClone(trace);
        const obsolete = trace.at(-1).state.wanted === 1 ? 2 : 1;
        stale.at(-1).state.screen = { view: 'content', route: obsolete, value: obsolete + 10, pending: false };
        rejects.push(stale);
        checkObservations('l5/library-contracts/CacheRouter', [trace], {
          configure: () => config, libraries: [contracts], rejects,
        });
      }
    });
  }
}
