import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { checkModuleAsync } from '../../../src/checker/checker.mjs';
import { release } from '../../../harness/adapter/load-react.mjs';
import { checkHostObservation, observeJson, tlaHostValue as tla, traceAccepted } from '../../../kit/host-replay.mjs';

const observe = fileURLToPath(new URL('./observe.mjs', import.meta.url));
const pin = readFileSync(new URL('../../../react.sha', import.meta.url), 'utf8').trim();
const releaseRenderer = createRequire(import.meta.url)('../../../harness/package.json').devDependencies['react-test-renderer'];
export const fixtures = ['ordered-edits', 'activity-visibility', 'commit-reads'];

export async function accept(steps) {
  return checkHostObservation(import.meta.url, checkModuleAsync, {
    prefix: 'rtla-test-host-', model: 'TestHost',
    definitions: () => 'Steps == ' + tla(steps),
    verdict: result => traceAccepted(result, { firstError: true, rows: steps.length, cursor: 'index' }),
  });
}

export async function observeTestHost({ source, mode }, fixture, mutant = '') {
  return observeJson(observe, [source, mode, fixture, mutant], mode);
}

export async function gradeTestHost(variant) {
  const { source, mode, hostMode } = variant;
  if (hostMode !== 'mutation') return [];
  return Promise.all(fixtures.map(async fixture => {
    const row = { id: ['test-renderer',fixture,source,mode,hostMode].join('/'),
      sourceTag: 'OBSERVED', level: 'MUST', ...variant,
      ...(source === 'main' ? { testRendererSource: pin } : {
        release: { ...release, 'react-test-renderer': releaseRenderer },
        scope: 'Public renderer snapshots and effect reads only. The published renderer embeds its reconciler and exposes no host-call probe.',
      }),
    };
    try {
      const { steps, snapshots, reads, matches } = await observeTestHost(variant, fixture);
      assert.ok(matches, 'Public tree differs from the fixture expectation');
      const calls = steps.map(({ call }) => call.op);
      if (source === 'main') {
        assert.deepEqual(calls.filter(op => op === 'prepare' || op === 'reset'),
          snapshots.flatMap(() => ['prepare','reset']));
        if (fixture === 'ordered-edits') {
          for (const op of ['initial','insert','update','remove','clear']) assert.ok(calls.includes(op), op);
          assert.ok(steps.some(({ call }) => call.op === 'insert' && call.before !== ''));
        }
        if (fixture === 'activity-visibility') {
          const kinds = op => steps.filter(({call}) => call.op === op)
            .map(({call}) => [call.kind,call.x]).sort();
          assert.deepEqual(kinds('hide').map(([kind]) => kind), ['element','text']);
          assert.deepEqual(kinds('show'), kinds('hide'), 'Reveal must reuse the hidden instances');
        }
        assert.ok(await accept(steps), 'Host calls or observed frame do not match the contract');
      } else assert.equal(steps.length, 0);
      return { ...row, status: 'PASS', observed: {
        snapshots, ...(reads.length ? { reads } : {}),
        ...(source === 'main' ? { calls: steps.map(({call}) => [call.op,call.x,call.p,call.before,call.kind]) } : {}),
      } };
    } catch (error) {
      return { ...row, status: 'FAIL', finding: error.stderr?.trim() || error.message };
    }
  }));
}
