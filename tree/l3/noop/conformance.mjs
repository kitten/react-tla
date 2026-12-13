import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkModuleAsync } from '../../../scripts/checker.mjs';
import { release } from '../../../harness/load-react.mjs';
import { observeJson, reachedTraceAcceptance, stageModelFiles, withScratch } from '../../../kit/host-replay.mjs';

const fixtures = ['mount-move-replace-remove', 'top-level-and-text', 'mutation-window-and-discard'];
const observe = fileURLToPath(new URL('./observe.mjs', import.meta.url));
const pin = readFileSync(new URL('../../../react.sha', import.meta.url), 'utf8').trim();
const tla = x => Array.isArray(x) ? '<<' + x.map(tla).join(', ') + '>>'
  : typeof x === 'object' ? '[' + Object.entries(x).map(([k, v]) => k + ' |-> ' + tla(v)).join(', ') + ']'
  : JSON.stringify(x);

export async function replay(hostMode, steps) {
  return withScratch('rtla-noop-', async scratch => {
    stageModelFiles(scratch, import.meta.url, ['NoopContract.tla', 'TraceNoop.tla', 'TraceNoop.trace.cfg']);
    writeFileSync(join(scratch, 'NoopObservation.tla'),
      '---- MODULE NoopObservation ----\nObservedMode == ' + tla(hostMode) + '\nSteps == ' + tla(steps) + '\n====\n');
    const { status, output } = await checkModuleAsync('TraceNoop.tla', 'TraceNoop.trace.cfg', scratch);
    if (!reachedTraceAcceptance({ status, output })) {
      throw new Error(output.split('\n').find(line => line.startsWith('Error:')) ??
        'Noop calls or observed tree do not match the contract');
    }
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
