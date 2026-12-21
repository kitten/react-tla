import { checkTraceCursor } from '../../../kit/replay-validation.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {classHost} from '../../../harness/adapter/class-host.mjs';
import {check} from '../../../src/models/engine/model-check.mjs';

const source = readFileSync(new URL('ActQueueCaller.tla', import.meta.url), 'utf8');
const parent = readFileSync(new URL('ActQueue.tla', import.meta.url), 'utf8');
const sequence = values => `<<${values.join(', ')}>>`;

async function accepts({nested, pending, settled}) {
  const result = await check({
    source: source.replace('\n====', `
ReplayNext ==
  /\\ Advance
  /\\ (pos' = 5 => published' = ${sequence(nested)})
  /\\ (pos' = 6 => published' = ${sequence(pending)})
  /\\ (pos' = 12 => published' = ${sequence(settled)})
ReplaySpec == CallerInit /\\ [][ReplayNext]_<<vars,pos>>
NeverAccepted == pos < 12
====`),
    config: 'SPECIFICATION ReplaySpec\nCONSTANTS Budget = 0 MaxDepth = 0\nINVARIANT NeverAccepted\nCHECK_DEADLOCK FALSE',
    loadModule: module => module === 'ActQueue' ? parent : undefined,
  });
  if (result.status === 'invariant-violation' && result.violation.name === 'NeverAccepted') {
    checkTraceCursor(result, {cursor: 'pos', start: 0, rows: 12});
    return true;
  }
  assert.equal(result.status, 'success', result.failure?.message);
  return false;
}

export async function observeAct(variant) {
  const [a, b, c] = [classHost(variant), classHost(variant), classHost(variant)];
  const {act, createElement: h, useEffect} = a.react;
  if (variant.mode === 'production') {
    assert.equal(act, undefined);
    return [{supported: false}];
  }
  const prior = Object.getOwnPropertyDescriptor(globalThis, 'IS_REACT_ACT_ENVIRONMENT');
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  try {
    const effects = [];
    const mount = (driver, Type) => driver.reconciler.updateContainer(h(Type), driver.root, null, null);
    function First() {
      useEffect(() => {
        effects.push(1);
        mount(c, Last);
      }, []);
      return null;
    }
    function Second() {
      useEffect(() => {effects.push(2);}, []);
      return null;
    }
    function Last() {
      useEffect(() => {effects.push(3);}, []);
      return null;
    }
    let open, nested;
    const barrier = new Promise(resolve => {open = resolve;});
    const completion = act(async () => {
      mount(a, First);
      act(() => mount(b, Second));
      nested = [...effects];
      await barrier;
      return 'done';
    });
    const pending = [...effects];
    open();
    assert.equal(await completion, 'done');
    const observation = {nested, pending, settled: effects};
    assert.ok(await accepts(observation), 'act trace rejected');
    assert.equal(await accepts({...observation, settled: [2, 1, 3]}), false);
    return [{supported: true, ...observation}];
  } finally {
    if (prior) Object.defineProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT', prior);
    else delete globalThis.IS_REACT_ACT_ENVIRONMENT;
  }
}
