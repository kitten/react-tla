import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { checkModuleAsync } from '../../../src/checker/checker.mjs';
import { release } from '../../../harness/adapter/load-react.mjs';
import { checkHostObservation, firstCheckerError, observeJson, reachedTraceAcceptance } from '../../../kit/host-replay.mjs';

const fixtures = ['mount-move-replace-remove', 'top-level-and-text', 'mutation-window-and-discard'];
const observe = fileURLToPath(new URL('./observe.mjs', import.meta.url));
const pin = readFileSync(new URL('../../../react.sha', import.meta.url), 'utf8').trim();
const tla = x => Array.isArray(x) ? '<<' + x.map(tla).join(', ') + '>>'
  : typeof x === 'object' ? '[' + Object.entries(x).map(([k, v]) => k + ' |-> ' + tla(v)).join(', ') + ']'
  : JSON.stringify(x);

export async function replay(hostMode, steps) {
  return checkHostObservation(import.meta.url, checkModuleAsync, {
    prefix: 'rtla-noop-', model: 'Noop',
    definitions: () => 'ObservedMode == ' + tla(hostMode) + '\nSteps == ' + tla(steps),
    verdict: result => {
      if (!reachedTraceAcceptance(result)) {
        throw new Error(firstCheckerError(result.output) ??
          'Noop calls or observed tree do not match the contract');
      }
    },
  });
}

export async function gradeNoop(variant, mutatedBundle = '') {
  const { source, mode, hostMode } = variant;
  const rows = [];
  for (const fixture of hostMode === 'persistence' ? [...fixtures, 'activity-hide-reveal'] : fixtures) {
    const row = { id: ['noop', fixture, source, mode, hostMode].join('/'),
      sourceTag: 'OBSERVED', level: 'MUST', ...variant, noopSource: pin,
      ...(source === 'release' ? { hostArtifact: 'Pinned source. react-noop-renderer is private and has no published release artifact.' } : {}) };
    try {
      const { steps, timeline, endpoints, reads, visibility, version } = await observeJson(
        observe, [source, mode, hostMode, fixture], mode, { env: { RTLA_MUTATED_BUNDLE: mutatedBundle } });
      const windows = timeline.filter(name => ['commit', 'prepare', 'reset'].includes(name));
      const expected = source === 'main' ? ['commit', 'prepare', 'reset'] : ['prepare', 'reset'];
      assert.deepEqual(windows, endpoints.flatMap(() => expected));
      if (source === 'main') assert.ok(timeline.includes('render-start'));
      else {
        assert.equal(version, release.react);
        assert.deepEqual(timeline, windows);
      }
      await replay(hostMode, steps);
      rows.push({ ...row, status: 'PASS', observed: {
        calls: steps.map(({ call }) => call.op), timeline, endpoints, ...(reads.length ? { reads } : {}),
        ...(visibility.length ? { visibility } : {}),
      } });
    } catch (error) {
      rows.push({ ...row, status: 'FAIL', finding: error.stderr?.trim() || error.message });
    }
  }
  return rows;
}
