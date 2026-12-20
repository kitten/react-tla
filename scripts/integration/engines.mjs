import { afterAll, afterEach, beforeAll, vi } from 'vitest';
import { deepStrictEqual, ok } from 'node:assert/strict';
import * as engine from 'everystate';
import * as products from '../../public/integration-obligations.mjs';
import { decision, reducedProduct } from './reduction.mjs';
import { seamProduct } from './seam.mjs';
import { hasNative, nativeCheck } from './native.mjs';

vi.mock('everystate', async original => ({ ...(await original()) }));

function trace({ model, result }) {
  return result.trace?.map(({ action, state }) => ({
    action,
    values: Object.fromEntries(model.vars.map((v, i) => [v.name, state[i]])),
  }));
}

let mirror, compare, parityError;
let count = 0,
  defaults = 0,
  combined = 0,
  seams = 0,
  oracleRuns = 0,
  accepted = 0,
  fallback = 0;

export async function compareSeam(
  product,
  oracle = products.checkProduct(product, engine.check),
  options,
  execute = engine.check,
) {
  const seam = await seamProduct(product, execute, options);
  deepStrictEqual(seam.decision, decision(oracle));
  if (seam.mode === 'seam') seams++;
  else oracleRuns++;
  return seam;
}

// The public checker is synchronous. Finish its comparisons sequentially
// before the test ends, since tla-ts permits only one active check.
const pending = [];
export function queueSeam(product, oracle) {
  pending.push([product, oracle]);
}
afterEach(async () => {
  for (const [product, oracle] of pending.splice(0)) await compareSeam(product, oracle);
}, 30000);

beforeAll(() => {
  if (hasNative) {
    const check = engine.check;
    mirror = vi.spyOn(engine, 'check').mockImplementation(input => {
      const wasm = check(input);
      // A checker exception can trigger a direct retry. A parity failure
      // must still fail the comparison even if the retry succeeds.
      try {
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
      } catch (error) {
        parityError ??= error;
        throw error;
      }
      return wasm;
    });
  }
  // Use the exact same built product so a changed source is read only once.
  // A diagnostic fallback reruns the original checks independently.
  const standard = products.checkDefault;
  compare = vi.spyOn(products, 'checkDefault').mockImplementation((product, execute) => {
    if (execute) return standard(product, execute);
    const actual = standard(product);
    const oracle = products.checkProduct(product);
    if (actual.evidence.execution === 'combined') {
      combined++;
      deepStrictEqual(decision(actual), decision(oracle));
      deepStrictEqual(actual.result, oracle.result);
      deepStrictEqual(
        actual.obligations.map(o => o.result),
        oracle.obligations.map(o => o.result),
      );
    } else {
      deepStrictEqual(actual, oracle);
    }
    defaults++;
    queueSeam(product, oracle);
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
    return actual;
  });
});
afterAll(() => {
  compare.mockRestore();
  if (mirror) {
    mirror.mockRestore();
    if (parityError) throw parityError;
    console.log('Native and WASM results matched for ' + count + ' checks');
  }
  if (defaults)
    console.log(
      'Default matched direct for ' +
        defaults +
        ' products including ' +
        combined +
        ' combined searches',
    );
  if (accepted + fallback)
    console.log('Direct agreement for ' + accepted + ' views and ' + fallback + ' fallbacks');
  if (seams + oracleRuns)
    console.log('Seam agreement for ' + seams + ' JS products and ' + oracleRuns + ' fallbacks');
});
