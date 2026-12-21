import { isEntry } from '../entry.mjs';
import {fileURLToPath} from 'node:url';
import {observeJson} from '../host-replay.mjs';

const cases = {
  'element-record': ['l0/element-record', 'observeElementRecord'],
  children: ['l0/children-traversal', 'observeChildren'],
  fragment: ['l0/fragment', 'observeFragment'],
  'fragment-listeners': ['l3/fragment-refs', 'observeFragmentListeners', 'dom'],
  memoization: ['l0/memoization', 'observeMemoization'],
  'use-state-bailout': ['l0/hook-dispatch', 'observeUseStateBailout'],
  'use-reducer-bailout': ['l0/hook-dispatch', 'observeUseReducerBailout'],
  'deferred-objectis': ['l0/hook-dispatch', 'observeDeferredObjectIs'],
  'optimistic-passthrough': ['l0/hook-dispatch', 'observeOptimisticPassthrough'],
  'context-objectis': ['l0/context', 'observeContextObjectIs'],
  'effect-event': ['l1/effect-event', 'observeEffectEvent'],
  'use-id': ['l4/use-id', 'observeUseId', 'dom'],
  act: ['l1/act-queue', 'observeAct'],
  profiler: ['l1/profiler', 'observeProfiler'],
  'compiler-cache': ['l0/compiler-cache', 'observeCompilerCache'],
  'view-transition': ['l3/view-transition', 'observeViewTransition', 'dom'],
};
export const coreApiDirectories = Object.values(cases).map(([dir]) => `tree/${dir}/`);

export const coreApiFixtures = hostMode => Object.entries(cases)
  .filter(([, [, , host]]) => host !== 'dom' || hostMode === 'mutation')
  .map(([name]) => name);

export async function gradeCoreApi(variant) {
  const {source, mode, hostMode} = variant;
  return Promise.all(coreApiFixtures(hostMode)
    .map(async name => {
      const row = {id: `core-api/${name}/${source}/${mode}/${hostMode}`,
        sourceTag: 'DERIVED', level: 'MUST', ...variant};
      try {
        const observed = await observeJson(fileURLToPath(import.meta.url),
          [name, source, mode, hostMode], mode, {timeout: 20000});
        return {...row, status: 'PASS', observed};
      } catch (error) {
        return {...row, status: 'FAIL', finding: error.stderr?.trim() || error.message};
      }
    }));
}

if (isEntry(import.meta.url)) {
  const [name, source, mode, hostMode] = process.argv.slice(2);
  if (!Object.hasOwn(cases, name) || process.env.NODE_ENV !== mode ||
      !['main', 'release'].includes(source) || !['development', 'production'].includes(mode) ||
      !['mutation', 'persistence'].includes(hostMode)) throw Error('Invalid core API fixture command');
  const [dir, method] = cases[name];
  const suite = await import(`../../tree/${dir}/conformance.mjs`);
  console.log(JSON.stringify(await suite[method]({source, mode, hostMode})));
}
