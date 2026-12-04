import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createRequire } from 'node:module';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkModuleAsync } from '../../../scripts/checker.mjs';
import { release } from '../../../harness/load-react.mjs';

const exec = promisify(execFile);
const observe = fileURLToPath(new URL('./observe.mjs', import.meta.url));
const pin = readFileSync(new URL('../../../react.sha', import.meta.url), 'utf8').trim();
const releaseRenderer = createRequire(import.meta.url)('../../../harness/package.json').dependencies['react-test-renderer'];
export const fixtures = ['ordered-edits', 'activity-visibility', 'commit-reads'];

const tla = x => Array.isArray(x) ? '<<' + x.map(tla).join(', ') + '>>'
  : typeof x === 'object' ? '[' + Object.entries(x).map(([k,v]) => k + ' |-> ' + tla(v)).join(', ') + ']'
  : typeof x === 'boolean' ? (x ? 'TRUE' : 'FALSE') : JSON.stringify(x);

export async function accept(steps) {
  const scratch = mkdtempSync(join(tmpdir(), 'rtla-test-host-'));
  try {
    for (const file of ['TestHostContract.tla', 'TraceTestHost.tla', 'TraceTestHost.trace.cfg']) {
      writeFileSync(join(scratch, file), readFileSync(new URL(file, import.meta.url)));
    }
    writeFileSync(join(scratch, 'TestHostObservation.tla'),
      '---- MODULE TestHostObservation ----\nSteps == ' + tla(steps) + '\n====\n');
    const { status, output } = await checkModuleAsync('TraceTestHost.tla', 'TraceTestHost.trace.cfg', scratch);
    if (status === 12 && /Invariant NeverAccepted is violated/.test(output)) return true;
    if (status === 0 && /No error has been found/.test(output)) return false;
    throw new Error(output.split('\n').find(line => line.startsWith('Error:')) ?? output);
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

export async function observeTestHost({ source, mode }, fixture, mutant = '') {
  const { stdout } = await exec(process.execPath, [observe, source, mode, fixture, mutant], {
    env: { ...process.env, NODE_ENV: mode }, timeout: 15000,
  });
  return JSON.parse(stdout);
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
