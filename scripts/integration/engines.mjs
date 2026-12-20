import { afterAll, beforeAll, vi } from 'vitest';
import { deepStrictEqual, ok } from 'node:assert/strict';
import * as engine from 'everystate';
import * as products from '../../public/integration-obligations.mjs';
import { decision, reducedProduct } from './reduction.mjs';
import { hasNative, nativeCheck } from './native.mjs';

vi.mock('everystate', async original => ({ ...(await original()) }));

function trace({ model, result }) {
  return result.trace?.map(({ action, state }) => ({
    action,
    values: Object.fromEntries(model.vars.map((v, i) => [v.name, state[i]])),
  }));
}

let mirror, compare;
let count = 0,
  accepted = 0,
  fallback = 0;
beforeAll(() => {
  if (hasNative) {
    const check = engine.check;
    mirror = vi.spyOn(engine, 'check').mockImplementation(input => {
      const wasm = check(input);
      const native = nativeCheck(input);
      for (const field of [
        'exit',
        'name',
        'status',
        'generated',
        'distinct',
        'queue',
        'depth',
        'loopTo',
      ])
        deepStrictEqual(native.result[field], wasm.result[field], field + ' of ' + input.root);
      deepStrictEqual(native.graph, wasm.graph);
      deepStrictEqual(trace(native), trace(wasm));
      count++;
      return wasm;
    });
  }
  // Use the exact same built product so a changed source is read only once.
  // A diagnostic fallback reruns the original checks independently.
  const direct = products.checkProduct;
  compare = vi.spyOn(products, 'checkProduct').mockImplementation((product, execute) => {
    if (execute) return direct(product, execute);
    const oracle = direct(product);
    const other = reducedProduct(product);
    deepStrictEqual(other.decision, decision(oracle));
    if (other.mode === 'view') accepted++;
    else {
      fallback++;
      if (other.attempt) {
        const { status, name, exit } = other.attempt;
        ok(
          [oracle, ...oracle.obligations].some(
            ({ result: r }) => r.status === status && r.name === name && r.exit === exit,
          ),
          'Unexpected reduced failure ' + status + ' ' + name,
        );
      }
    }
    return oracle;
  });
});
afterAll(() => {
  compare.mockRestore();
  if (mirror) {
    mirror.mockRestore();
    console.log('Native and WASM results matched for ' + count + ' checks');
  }
  if (accepted + fallback)
    console.log('Direct agreement for ' + accepted + ' views and ' + fallback + ' fallbacks');
});
