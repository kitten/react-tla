import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkModuleAsync } from '../../../scripts/checker.mjs';
import { release } from '../../../harness/load-react.mjs';

const exec = promisify(execFile);
const fixtures = ['mount-move-replace-remove', 'top-level-and-text', 'mutation-window-and-discard'];
const observe = fileURLToPath(new URL('./observe.mjs', import.meta.url));
const pin = readFileSync(new URL('../../../react.sha', import.meta.url), 'utf8').trim();
const tla = x => Array.isArray(x) ? '<<' + x.map(tla).join(', ') + '>>'
  : typeof x === 'object' ? '[' + Object.entries(x).map(([k, v]) => k + ' |-> ' + tla(v)).join(', ') + ']'
  : JSON.stringify(x);

export async function replay(hostMode, steps) {
  const scratch = mkdtempSync(join(tmpdir(), 'rtla-noop-'));
  try {
    for (const file of ['NoopContract.tla', 'TraceNoop.tla', 'TraceNoop.trace.cfg']) {
      writeFileSync(join(scratch, file), readFileSync(new URL(file, import.meta.url)));
    }
    writeFileSync(join(scratch, 'NoopObservation.tla'),
      '---- MODULE NoopObservation ----\nObservedMode == ' + tla(hostMode) + '\nSteps == ' + tla(steps) + '\n====\n');
    const { status, output } = await checkModuleAsync('TraceNoop.tla', 'TraceNoop.trace.cfg', scratch);
    if (status === 0 || !/Invariant NeverAccepted is violated/.test(output)) {
      throw new Error(output.split('\n').find(line => line.startsWith('Error:')) ??
        'Noop calls or observed tree do not match the contract');
    }
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

export async function gradeNoop(variant, mutatedBundle = '') {
  const { source, mode, hostMode } = variant;
  const rows = [];
  for (const fixture of hostMode === 'persistence' ? [...fixtures, 'activity-hide-reveal'] : fixtures) {
    const row = { id: ['noop', fixture, source, mode, hostMode].join('/'),
      sourceTag: 'OBSERVED', level: 'MUST', ...variant, noopSource: pin,
      ...(source === 'release' ? { hostArtifact: 'Pinned source. react-noop-renderer is private and has no published release artifact.' } : {}) };
    try {
      const { stdout } = await exec(process.execPath, [observe, source, mode, hostMode, fixture], {
        env: { ...process.env, NODE_ENV: mode, RTLA_MUTATED_BUNDLE: mutatedBundle },
        timeout: 15000,
      });
      const { steps, timeline, endpoints, reads, visibility, version } = JSON.parse(stdout);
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
