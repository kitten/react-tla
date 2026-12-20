import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkModule } from '../../../src/checker/checker.mjs';
import { fixtures, observation, requiredIds } from './drive.mjs';
import { checkRenderTrace, renderOutsideBound, renderScript } from './host-trace.mjs';

const folder = dirname(fileURLToPath(import.meta.url));
const committed = readFileSync(new URL('./RenderObservation.tla', import.meta.url), 'utf8');
if (committed !== observation(fixtures)) {
  throw new Error('RenderObservation.tla does not match fixtures.json');
}
const ids = fixtures.map(({ id }) => id);
const missing = requiredIds.filter((id) => !ids.includes(id));
if (missing.length) throw new Error(`Missing render fixtures: ${missing.join(', ')}`);

const configs = [
  ['RenderPhase.tla', 'RenderPhase.cfg'],
  ['RenderPhaseContractChecked.tla', 'RenderPhaseContractChecked.cfg'],
  ['RenderPhaseContractChecked.tla', 'RenderPhaseContractChecked.alt.cfg'],
  ['RenderPhaseRefinement.tla', 'RenderPhaseRefinement.cfg'],
  ['TraceRenderPhase.tla', 'TraceRenderPhase.cfg'],
];

for (const [tla, cfg] of configs) {
  const result = checkModule(tla, cfg, folder);
  if (result.status !== 0 || !result.output.includes('No error has been found')) {
    throw new Error(`${tla}\n${result.output}`);
  }
  const distinct = [...result.output.matchAll(/(\d+) distinct states found/g)].at(-1);
  console.log(`PASS ${cfg}${distinct ? ` ${distinct[1]} distinct states` : ''}`);
}

const slice = { input: 'slice', log: '3', pending: 1, published: 0, fallback: 0 };
const slices = [slice, { ...slice, log: '2' }, { ...slice, log: '1' }];
const flush = { input: 'flush', log: '2,1', pending: 0, published: 1, fallback: 0 };
const sync = { input: 'sync', log: '3,2,1', pending: 1, published: 1, fallback: 0 };
const unwind = { input: 'throw', log: '3,2,1,3,2,1', pending: 0, published: 1, fallback: 1 };
assert.deepEqual(await checkRenderTrace([slice, flush]), { accepted: true });
assert.deepEqual(await checkRenderTrace(slices), { accepted: true });
for (const input of ['flush', 'slice']) {
  assert.deepEqual(await checkRenderTrace([...slices, { ...flush, log: '', input }]), { accepted: true });
}
// A complete final component log is necessary but not sufficient for
// publication in a budgeted slice. Both corrupt observations reach HostRender.
for (const pending of [0, 1]) {
  const premature = [...slices.slice(0, 2), { ...flush, log: '1', input: 'slice', pending }];
  const script = renderScript(premature);
  assert.equal(script.rejected, undefined);
  assert.ok(script.steps.some(step => step.op === 'complete-deferred' && step.input === 'slice'
    && step.logCount === 1 && step.pending === Boolean(pending)));
  assert.deepEqual(await checkRenderTrace(premature), { accepted: false });
}
assert.deepEqual(await checkRenderTrace([slice, flush, ...slices]), { accepted: true });
for (const log of ['', '2', '1,2', '3,2,1']) {
  assert.deepEqual(await checkRenderTrace([slice, { ...flush, log }]), { accepted: false });
}
assert.ok(renderScript([slice, sync]).steps.some(({ op }) => op === 'restart'));
assert.deepEqual(await checkRenderTrace([slice, sync]), { accepted: true });
assert.deepEqual(await checkRenderTrace([slice, { ...sync, log: '2,1' }]), { accepted: false });
assert.deepEqual(await checkRenderTrace([unwind]), { accepted: true });
assert.deepEqual(await checkRenderTrace([unwind, flush]), {
  accepted: false, unwindSuffix: true,
});
const syncWithoutPending = { ...sync, pending: 0 };
assert.deepEqual(await checkRenderTrace(Array(3).fill(syncWithoutPending)), {
  accepted: false, outside: true, outsideBound: renderOutsideBound,
});
assert.deepEqual(await checkRenderTrace([{ ...syncWithoutPending, log: '2,1' }, syncWithoutPending, syncWithoutPending]), { accepted: false });
assert.deepEqual(await checkRenderTrace([{ ...slice, log: '2' }, unwind, flush]), { accepted: false });
console.log('PASS HostRender resume, restart and unwind bound');
