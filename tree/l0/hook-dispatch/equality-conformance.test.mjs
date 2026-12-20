import {spawnSync} from 'node:child_process';
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {expect, test} from 'vitest';
import {readConfig} from '../../../src/checker/specs.mjs';
import contextMutants from '../context/contextObjectIs.mutants.mjs';
import deferredMutants from './deferredObjectIs.mutants.mjs';
import optimisticMutants from './optimisticPassthrough.mutants.mjs';
import reducerMutants from './useReducerBailout.mutants.mjs';
import {expectContext, expectDeferred, expectOptimistic, expectReducer} from './equality-conformance.mjs';

const script = fileURLToPath(new URL('./equality-conformance.mjs', import.meta.url));

test('the reducer oracle renders an Object.is value and does not publish it', () => {
  expect(expectReducer('event', 'eqNum', 'none')).toEqual({
    eager: false, renders: 1, published: false, value: 'one',
  });
  expect(expectReducer('event', 'nanNan', 'none').published).toBe(false);
  expect(expectReducer('event', 'negPos', 'none')).toMatchObject({
    eager: false, renders: 1, published: true, value: 'pos0',
  });
  expect(expectReducer('event', 'posNeg', 'none').value).toBe('neg0');
  expect(expectReducer('event', 'eqNum', 'lane').published).toBe(false);
  expect(expectReducer('event', 'upEq', 'queued')).toEqual({
    eager: false, renders: 1, published: true, value: 'nine',
  });
  expect(expectReducer('render', 'eqNum', 'none')).toEqual({
    eager: false, renders: 2, published: true, value: 'one',
  });
});

test('the deferred, optimistic, and context oracles keep NaN and signed zero apart', () => {
  expect(expectDeferred('urgent', 'nanNan')).toEqual(['NaN']);
  expect(expectDeferred('urgent', 'negPos')).toEqual(['neg0', 'pos0']);
  expect(expectDeferred('background', 'posNeg')).toEqual(['neg0']);
  expect(expectOptimistic('none', 'nanNan')).toMatchObject({changed: false, shown: 'NaN'});
  expect(expectOptimistic('keep', 'negPos')).toMatchObject({changed: true, shown: 'pos0'});
  expect(expectOptimistic('replace', 'eqNum')).toMatchObject({changed: false, shown: 'nine'});
  expect(expectOptimistic('replace', 'negPos')).toEqual({
    before: 'nine', changed: false, shown: 'nine', final: 'pos0',
  });
  expect(expectOptimistic('stable', 'nanNan')).toEqual({
    shown: 'NaN', final: 'NaN', pendingFrames: [], completionFrames: [],
  });
  expect(expectOptimistic('stable', 'negPos')).toEqual({
    shown: 'pos0', final: 'neg0', pendingFrames: ['pos0'], completionFrames: ['neg0'],
  });
  expect(expectContext('nanNan')).toEqual({revised: false, reading: 'NaN'});
  expect(expectContext('negPos')).toEqual({revised: true, reading: 'pos0'});
  expect(expectContext('zeroZero')).toEqual({revised: false, reading: 'pos0'});
});

test.each([
  ['UseReducerBailout', reducerMutants],
  ['DeferredObjectIs', deferredMutants],
  ['OptimisticPassthrough', optimisticMutants],
  ['../context/ContextObjectIs', contextMutants],
])('%s has a named mutant for every property including backwards invariants', (name, mutants) => {
  const cfg = readFileSync(new URL(name + '.cfg', import.meta.url), 'utf8');
  expect(new Set(mutants.map(m => m.property))).toEqual(new Set(readConfig(cfg).properties.keys()));
});

const variants = [];
for (const [which, cells] of Object.entries({reducer: 110, deferred: 16, optimistic: 32, context: 8})) {
  for (const source of ['main', 'release']) {
    for (const mode of ['development', 'production']) {
      for (const host of ['mutation', 'persistence']) variants.push([which, source, mode, host, cells]);
    }
  }
}

test.each(variants)('equality trace %s %s %s %s', (which, source, mode, host, cells) => {
  const result = spawnSync(process.execPath, [script, which, source, mode, host], {
    env: {...process.env, NODE_ENV: mode},
    encoding: 'utf8',
  });
  expect(result.status, result.stderr || result.stdout).toBe(0);
  expect(JSON.parse(result.stdout)).toEqual({cells});
});

const faults = [
  ['reducer', 'lost initializer input', [
    ['var initialState = init(initialArg);', 'var initialState = init(undefined);'],
  ], 'initializer input'],
  ['deferred', 'missing background commit', [
    ['(didReceiveUpdate = !0),\n          (hook.memoizedState = { value: value, isInitial: !1 })',
      '(hook.memoizedState = { value: value, isInitial: !1 })'],
  ], 'urgent neqNum'],
  ['optimistic', 'pending action using the old base', [
    ['hook.baseState = passthrough;\n      return updateReducerImpl(',
      'if (!hook.baseQueue) hook.baseState = passthrough;\n      return updateReducerImpl('],
  ], 'pending action did not rebase on the offer'],
  ['optimistic', 'strict equality after folding', [
    ['!objectIs(baseFirst, hook.memoizedState)', 'baseFirst !== hook.memoizedState'],
  ], 'stable nanNan'],
  ['optimistic', 'collapsed signed zero after folding', [
    ['!objectIs(baseFirst, hook.memoizedState)',
      'baseFirst !== hook.memoizedState && !objectIs(baseFirst, hook.memoizedState)'],
  ], 'stable negPos'],
  ['context', 'ignored provider changes', [
    ['objectIs(parent.pendingProps.value, currentParent.value)', 'true'],
    ['!objectIs(\n            isPrimaryRenderer ? context._currentValue : context._currentValue2,\n            currentDependencies.memoizedValue\n          )', 'false'],
  ], 'context neqNum'],
];

test.each(faults)('%s trace rejects %s', (which, _, edits, witness) => {
  const dir = mkdtempSync(join(tmpdir(), 'react-tla-equality-'));
  try {
    const bundle = join(dir, 'reconciler.js');
    let code = readFileSync('.react/source/build/node_modules/react-reconciler/cjs/react-reconciler.development.js', 'utf8');
    for (const [find, replace] of edits) {
      expect(code.split(find).length).toBe(2);
      code = code.replace(find, replace);
    }
    writeFileSync(bundle, code);
    const result = spawnSync(process.execPath, [script, which, 'main', 'development'], {
      env: {...process.env, NODE_ENV: 'development', RTLA_MUTATED_BUNDLE: bundle},
      encoding: 'utf8',
    });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('AssertionError');
    expect(result.stderr).toContain(witness);
  } finally {
    rmSync(dir, {recursive: true, force: true});
  }
});
