import {execFileSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {expect, test} from 'vitest';
import {checkObservations} from '../../../scripts/model/check-observations.mjs';

const built = existsSync(new URL('../../../.react/helpers.sha', import.meta.url));
const babel = existsSync(new URL('../../../.react/source/node_modules/@babel/core', import.meta.url));
const scenarios = [
  ['resource', 'a'], ['resource', 'b'], ['types', 'all'], ['shared', 'all'], ['refresh', 'all'],
  ...['native', 'fallback', 'mock', 'post', 'yield'].map(target => ['scheduler', target]),
  ...['modern', 'client', 'native', 'server'].map(target => ['stores', target]),
];
function reject(model, trace) {
  const bad = structuredClone(trace);
  const state = bad.at(-1).state;
  switch (model) {
    case 'ResourceLRU': state.reads = ['outside']; break;
    case 'TypePredicates': state.category = ['Portal', true, 'none']; break;
    case 'RefreshFamilies': state.decision = state.decision === 'keep' ? 'reset' : 'keep'; break;
    case 'PostTask': bad[2].state.via = trace[0].state.yielding ? 'post' : 'yield'; break;
    case 'NativeScheduler': state.calls.unshift('cancelled'); break;
    case 'MockControls': bad[3].state.time = 12; break;
    case 'StoreAdapters': state.left = 1 - state.left; break;
    case 'SelectorMemo': bad[2].state.count++; break;
    case 'SharedHelpers': state.flags[1] = !state.flags[1]; break;
  }
  return bad;
}
for (const source of ['main', 'release']) {
  for (const mode of ['development', 'production']) {
    for (const [script, target] of scenarios) {
      const main = source === 'main';
      test.skipIf((main && !built) || (!main && script === 'refresh' && !babel))(
        [script, target, source, mode].join(' '), () => {
          const file = fileURLToPath(new URL('./' + script + '.mjs', import.meta.url));
          const flags = script === 'stores' && target === 'native' ? ['--conditions=react-native'] : [];
          const raw = execFileSync(process.execPath, [...flags, file, source, mode, target], {
            encoding: 'utf8', env: {...process.env, NODE_ENV: mode}, timeout: 15000,
          });
          const results = JSON.parse(raw);
          const expected = {
            resource: {ResourceLRU: 1}, types: {TypePredicates: 24}, shared: {SharedHelpers: main ? 5 : 1},
            refresh: {RefreshFamilies: mode === 'development' ? 9 : 1},
            scheduler: target === 'mock' ? {MockControls: 1}
              : ['native', 'fallback'].includes(target) ? {NativeScheduler: 1} : {PostTask: 5},
            stores: target === 'modern' ? {StoreAdapters: 2, SelectorMemo: 4} : {StoreAdapters: 2},
          }[script];
          expect(Object.keys(results)).toEqual(Object.keys(expected));
          for (const [model, traces] of Object.entries(results)) {
            expect(traces).toHaveLength(expected[model]);
            const rejects = traces.map(trace => reject(model, trace));
            const bad = structuredClone(traces[0]);
            if (model === 'TypePredicates') {
              bad[1].state.valid = false;
              rejects.push(bad);
            } else if (model === 'SharedHelpers') {
              bad[1].state.matches[2] = true;
              rejects.push(bad);
            } else if (model === 'ResourceLRU' && main) {
              bad[2].state.fetches.push('a');
              rejects.push(bad);
            }
            checkObservations('l0/package-helpers/' + model, traces, {rejects});
          }
        }, 25000);
    }
  }
}
