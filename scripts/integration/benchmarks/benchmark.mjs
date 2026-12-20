import { deepStrictEqual, equal, ok } from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { check } from 'everystate';
import { buildIntegration, integrationExamples } from '@0no-co/react-tla/integration';
import { checkCombined, checkProduct } from '../../../src/integration/integration-obligations.mjs';
import { nativeCheck } from './native.mjs';
import { decision, reducedProduct } from './reduction.mjs';
import { broadcast, fanout } from './workloads.mjs';
import { seamProduct } from './seam.mjs';

async function measure(product, run, engine) {
  const searches = [];
  const start = performance.now();
  const outcome = await run(product, input => {
    const checked = engine(input);
    const { generated, distinct, depth, status } = checked.result;
    searches.push({ generated, distinct, depth, status });
    return checked;
  });
  const ms = performance.now() - start;
  return { outcome, searches, ms };
}
const direct = (product, execute) => ({
  mode: 'direct',
  decision: decision(checkProduct(product, execute)),
});
const batch = (product, execute) => reducedProduct(product, execute, false);
function combined(product, execute) {
  const report = checkCombined(product, execute);
  equal(report.evidence.execution, product.runs.length ? 'combined' : 'direct');
  ok(!report.evidence.config.includes('VIEW '));
  return { mode: 'combined', decision: decision(report) };
}
for (const [name, request] of Object.entries({
  ...integrationExamples(),
  fanout: fanout(),
  broadcast: broadcast(6),
})) {
  const product = buildIntegration(request);
  console.log(
    JSON.stringify({
      name,
      sha256: product.evidence.sha256,
      bounds: Object.fromEntries(
        Object.entries(product.profiles).map(([key, p]) => [key, p.bounds]),
      ),
    }),
  );
  let oracle;
  const comparison = {};
  for (const [runtime, engine] of [
    ['native', nativeCheck],
    ['wasm', check],
  ]) {
    for (const [path, run] of Object.entries({
      direct,
      combined,
      ...(product.runs.length && { batch }),
      ...(name === 'broadcast' ? {} : { view: reducedProduct }),
      seam: seamProduct,
    })) {
      const { outcome, searches, ms } = await measure(product, run, engine);
      const { mode, decision: verdict } = outcome;
      const fallback = path === 'seam' && ['gestureFlight', 'preemption'].includes(name);
      equal(mode, fallback ? 'oracle' : path, outcome.reason);
      equal(verdict.pass, true);
      oracle ??= verdict;
      deepStrictEqual(verdict, oracle);
      equal(
        searches.length,
        path === 'direct'
          ? 1 + product.runs.length
          : mode === 'seam'
            ? 1 +
              2 * Object.keys(product.profiles).length +
              Object.values(request.steps).reduce(
                (n, s) => n + Object.keys(s.advance ?? {}).length,
                0,
              )
            : 1,
      );
      comparison[path] ??= searches;
      deepStrictEqual(searches, comparison[path]);
      if (path === 'seam') {
        const { participants, locations, transitions, reason } = outcome;
        const metrics = { participants, locations, transitions, reason };
        comparison.metrics ??= metrics;
        deepStrictEqual(metrics, comparison.metrics);
        if (!fallback) ok(locations < comparison.direct[0].distinct);
        console.log(JSON.stringify({ name, runtime, path, mode, ms: +ms.toFixed(2), ...metrics }));
        continue;
      }
      const sum = field => searches.reduce((n, s) => n + s[field], 0);
      console.log(
        JSON.stringify({
          name,
          runtime,
          path,
          ms: +ms.toFixed(2),
          searches: searches.length,
          distinct: searches[0].distinct,
          totalDistinct: sum('distinct'),
          generated: sum('generated'),
          depth: searches[0].depth,
        }),
      );
    }
  }
  if (comparison.view) ok(comparison.view[0].distinct <= comparison.direct[0].distinct);
  deepStrictEqual(comparison.combined[0], comparison.direct[0]);
  if (name === 'fanout') {
    equal(product.runs.length, 6);
    deepStrictEqual(comparison.batch[0], comparison.direct[0]);
    ok(comparison.view[0].distinct < comparison.direct[0].distinct);
  }
}
