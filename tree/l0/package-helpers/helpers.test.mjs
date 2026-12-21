import {isDeepStrictEqual} from 'node:util';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {expect, test} from 'vitest';
import {requireReplayBuild} from '../../../src/models/replay/replay-build.mjs';
import {checkObservations} from '../../../src/models/replay/check-observations.mjs';

const scenarios = [
  ['resource', 'a'], ['resource', 'b'], ['types', 'all'], ['shared', 'all'], ['refresh', 'all'],
  ...['native', 'fallback', 'mock', 'post', 'yield'].map(target => ['scheduler', target]),
  ...['modern', 'client', 'native', 'server'].map(target => ['stores', target]),
];
// Match the program inputs before checking their state values. Conformance
// alone accepts legal prefixes and repeated runs of the same program.
const choices = [false, true];
const repeat = (length, fields) => Array(length).fill(fields);
const wrap = [
  'host', 'fn', 'ContextProvider', 'ContextConsumer', 'Memo', 'ForwardRef', 'Lazy', 'Fragment',
  'StrictMode', 'Profiler', 'Suspense', 'SuspenseList', 'view', 'reference', 'module',
];
const invalid = ['activity', 'scope', 'hidden', 'tracing', 'record', 'nil', 'number', 'element', 'portal'];

function programs(model, {target, main, mode}) {
  switch (model) {
    case 'ResourceLRU':
      return [[{pin: main, touchA: target === 'a'}, repeat(main ? 5 : 1, 'reads fetches')]];
    case 'TypePredicates':
      return [...wrap.map(input => [{input}, ['valid category', 'category']]),
        ...invalid.map(input => [{input}, ['valid category']])];
    case 'RefreshFamilies':
      return mode === 'production' ? [[{edit: 'production'}, ['decision']]] : [
        ...['same', 'hook', 'forced', 'nested', 'class', 'wrap', 'compare', 'kind']
          .map(edit => [{edit}, ['decision current']]),
        [{edit: 'transform'}, ['current', 'current decision', 'current decision']],
      ];
    case 'PostTask':
      return [1, 2, 3, 4, 5].map(priority => [{priority, yielding: target === 'yield'},
        ['host delay', 'via calls', 'calls aborted']]);
    case 'NativeScheduler':
      return [[{bound: target === 'native'}, ['priorities current', 'calls unsupported']]];
    case 'MockControls':
      return [[{}, repeat(6, 'log time pending')]];
    case 'StoreAdapters':
      return choices.map(wrapper => [{target, wrapper}, repeat(target === 'server' ? 1 : 4, 'value entered left rendered')]);
    case 'SelectorMemo':
      return choices.flatMap(shim => choices.map(compare => [{shim, compare}, repeat(5, 'count id key')]));
    case 'SharedHelpers': {
      const flags = ['matches', 'flags dom native'];
      const direct = choices.flatMap(polyfill =>
        choices.map(experiment => [{direct: true, experiment, polyfill}, flags]));
      return [...(main ? direct : []), [{direct: false, experiment: main, polyfill: false}, flags]];
    }
    default: throw new Error('Missing package program: ' + model);
  }
}

function checkPrograms(model, traces, context) {
  const remaining = programs(model, context);
  expect(traces).toHaveLength(remaining.length);
  for (const trace of traces) {
    const initial = trace[0]?.state;
    const index = remaining.findIndex(([selector]) => isDeepStrictEqual(initial, {...selector, step: 0}));
    expect(index, model + ': missing, duplicate or unknown input ' + JSON.stringify(initial)).toBeGreaterThanOrEqual(0);
    const [, checkpoints] = remaining.splice(index, 1)[0];
    expect(trace, model + ': incomplete program').toHaveLength(checkpoints.length + 1);
    for (const [i, fields] of checkpoints.entries()) {
      const {state} = trace[i + 1];
      expect(state.step).toBe(i + 1);
      expect(Object.keys(state).sort()).toEqual(['step', ...fields.split(' ')].sort());
    }
  }
}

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
      test(
        [script, target, source, mode].join(' '), () => {
          if (main) requireReplayBuild('helpers');
          const file = fileURLToPath(new URL('./' + script + '.mjs', import.meta.url));
          const flags = script === 'stores' && target === 'native' ? ['--conditions=react-native'] : [];
          const raw = execFileSync(process.execPath, [...flags, file, source, mode, target], {
            encoding: 'utf8', env: {...process.env, NODE_ENV: mode}, timeout: 15000,
          });
          const results = JSON.parse(raw);
          const expected = {
            resource: ['ResourceLRU'], types: ['TypePredicates'], shared: ['SharedHelpers'], refresh: ['RefreshFamilies'],
            scheduler: [target === 'mock' ? 'MockControls' : ['native', 'fallback'].includes(target) ? 'NativeScheduler' : 'PostTask'],
            stores: target === 'modern' ? ['StoreAdapters', 'SelectorMemo'] : ['StoreAdapters'],
          };
          expect(Object.keys(results)).toEqual(expected[script]);
          for (const [model, traces] of Object.entries(results)) {
            checkPrograms(model, traces, {target, main, mode});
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

test('package programs reject repeated choices, omitted observations and incomplete prefixes', () => {
  const traces = [1, 2, 3, 4, 5].map(priority => [
    {state: {step: 0, priority, yielding: true}},
    {state: {step: 1, host: priority <= 2 ? 'user-blocking' : priority === 5 ? 'background' : 'user-visible', delay: 9}},
    {state: {step: 2, calls: [priority], via: 'yield'}},
    {state: {step: 3, calls: [priority, priority], aborted: true}},
  ]);
  const check = input => checkPrograms('PostTask', input, {target: 'yield'});
  check(traces);
  expect(() => check(traces.with(4, traces[3]))).toThrow(/duplicate/);
  expect(() => check(traces.with(4, traces[4].slice(0, 3)))).toThrow(/incomplete/);
  const missing = structuredClone(traces);
  delete missing[0][3].state.aborted;
  expect(() => check(missing)).toThrow();
});
