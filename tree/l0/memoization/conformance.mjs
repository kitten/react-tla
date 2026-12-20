import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {classHost} from '../../../harness/adapter/class-host.mjs';
import {check} from '../../../src/models/engine/model-check.mjs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const modules = {
  Memoization: read('Memoization.tla'),
  ClassComparison: read('../../l1/class-lifecycle/ClassComparison.tla'),
};
const bool = value => value ? 'TRUE' : 'FALSE';

async function accepts(name, reuse, bailout) {
  const result = await check({
    source: `---- MODULE MemoReplay ----
EXTENDS Memoization
ReplayNext ==
  /\\ profile = "none"
  /\\ Probe(${JSON.stringify(name)})
  /\\ UNCHANGED remaining
  /\\ reuse' = ${bool(reuse)} /\\ bailout' = ${bool(bailout)}
ReplaySpec == Init /\\ [][ReplayNext]_vars
NeverAccepted == profile = "none"
====`,
    config: 'SPECIFICATION ReplaySpec\nCONSTANTS Budget = 0 Cases = {}\nINVARIANT NeverAccepted\nCHECK_DEADLOCK FALSE',
    loadModule: module => modules[module],
  });
  if (result.status === 'invariant-violation' && result.violation.name === 'NeverAccepted') return true;
  assert.equal(result.status, 'success', result.failure?.message);
  return false;
}

function driver(variant) {
  const {react, reconciler, root, flush} = classHost(variant);
  return {react, render(element) {
    reconciler.updateContainer(element, root, null, null);
    flush();
  }, flush};
}

function observeHooks(variant, deps) {
  const {react, render} = driver(variant);
  const observed = [];
  const {createElement: h, useMemo, useCallback} = react;
  let computations = 0;
  function Subject({inputs}) {
    const callback = useCallback(() => {}, inputs);
    const value = useMemo(() => ({id: ++computations}), inputs);
    observed.push({callback, value});
    return null;
  }
  for (const inputs of deps) render(h(Subject, {inputs}));
  assert.equal(observed.length, 2);
  const [before, after] = observed;
  const callbackReused = before.callback === after.callback;
  const valueReused = before.value === after.value;
  assert.equal(callbackReused, valueReused);
  assert.equal(computations, valueReused ? 1 : 2);
  return {callbackReused, valueReused, computations};
}

function observeComponent(variant, {propsChanged = false, refChanged = false, work = false, comparator}) {
  const {react, render, flush} = driver(variant);
  const {createElement: h, memo, useState} = react;
  let attempts = 0, dispatch;
  const Subject = memo(function Subject() {
    [, dispatch] = useState(0);
    attempts++;
    return null;
  }, comparator);
  const firstRef = () => {};
  render(h(Subject, {value: 'old', ref: firstRef}));
  if (work) dispatch(1);
  render(h(Subject, {value: propsChanged ? 'new' : 'old', ref: refChanged ? () => {} : firstRef}));
  flush();
  assert.ok(attempts === 1 || attempts === 2);
  return attempts === 1;
}

export async function observeMemoization(variant) {
  const observations = [];
  for (const [name, deps, options] of [
    ['same', [[NaN], [NaN]], {}],
    ['empty', [[], []], {}],
    ['missing', [undefined, undefined], {work: true}],
    ['changed', [[+0], [-0]], {propsChanged: true}],
    ['ref', [[1], [1]], {refChanged: true, comparator: () => true}],
    ['custom', [[1], [2]], {propsChanged: true, comparator: () => true}],
    ['customDifferent', [undefined, undefined], {comparator: () => false}],
  ]) {
    const observed = observeHooks(variant, deps);
    const bailout = observeComponent(variant, options);
    assert.ok(await accepts(name, observed.valueReused, bailout), `Memo replay rejected ${name}`);
    assert.equal(await accepts(name, !observed.valueReused, bailout), false);
    assert.equal(await accepts(name, observed.valueReused, !bailout), false);
    observations.push({name, ...observed, bailout});
  }
  return observations;
}
