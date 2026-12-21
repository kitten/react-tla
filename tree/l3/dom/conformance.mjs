import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { checkModuleAsync } from '../../../src/checker/checker.mjs';
import { release } from '../../../harness/adapter/load-react.mjs';
import { checkHostObservation, observeJson, tlaHostValue as tla, traceAccepted } from '../../../kit/host-replay.mjs';

const observe = fileURLToPath(new URL('./observe.mjs', import.meta.url));
const pin = readFileSync(new URL('../../../react.sha', import.meta.url), 'utf8').trim();
const releaseDOM = createRequire(import.meta.url)('../../../harness/package.json').peerDependencies['react-dom'];
const jsdomVersion = createRequire(import.meta.url)('../../../harness/package.json').dependencies.jsdom;
export const fixtures = ['ordered-edits', 'direct-and-managed-text', 'activity-visibility', 'commit-reads'];

export async function accept(steps) {
  return checkHostObservation(import.meta.url, checkModuleAsync, {
    prefix: 'rtla-dom-host-', model: 'DOMHost',
    definitions: () => 'Steps == ' + tla(steps),
    verdict: result => traceAccepted(result, { rows: steps.length, cursor: 'index' }),
  });
}

export async function observeDOMHost({ source, mode }, fixture, mutant = '') {
  return observeJson(observe, [source, mode, fixture, mutant], mode);
}

export async function gradeDOMHost(variant) {
  const { source, mode, hostMode } = variant;
  if (hostMode !== 'mutation') return [];
  return Promise.all(fixtures.map(async fixture => {
    const row = { id: ['dom-host',fixture,source,mode,hostMode].join('/'),
      sourceTag: 'OBSERVED', level: 'MUST', ...variant, jsdom: jsdomVersion,
      ...(source === 'main' ? { reactDOMSource: pin } : {
        release: { ...release, 'react-dom': releaseDOM },
        scope: 'Public DOM snapshots, identity, focus and effect reads as applicable. The published client embeds its reconciler and exposes no host-call probe.',
      }),
    };
    try {
      const { steps, snapshots, reads, matches } = await observeDOMHost(variant, fixture);
      assert.ok(matches, 'Public tree differs from the fixture expectation');
      const calls = steps.map(({ call }) => call.op);
      if (source === 'main') {
        assert.deepEqual(calls.filter(op => op === 'prepare' || op === 'reset'),
          snapshots.flatMap(() => ['prepare','reset']));
        if (fixture === 'ordered-edits') {
          for (const op of ['initial','insert','surface','remove','clear','deleted']) assert.ok(calls.includes(op), op);
          assert.ok(steps.some(({ call }) => call.op === 'insert' && call.before !== ''));
        }
        if (fixture === 'direct-and-managed-text') {
          for (const op of ['finish','emptyText','update','mount']) assert.ok(calls.includes(op), op);
          assert.ok(calls.lastIndexOf('reset') < calls.indexOf('mount'));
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
