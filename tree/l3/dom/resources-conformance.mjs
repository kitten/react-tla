import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { release } from '../../../harness/load-react.mjs';
import { checkModuleAsync } from '../../../scripts/checker.mjs';
import { tla } from './conformance.mjs';

const exec = promisify(execFile);
const observe = fileURLToPath(new URL('./observe-resources.mjs', import.meta.url));
const pin = readFileSync(new URL('../../../react.sha', import.meta.url), 'utf8').trim();
const pins = createRequire(import.meta.url)('../../../harness/package.json').dependencies;
export const fixtures = {
  'shared-lifetime': ['lookup','acquire','release'],
  metadata: ['create','attach','update','detach'],
  'scalar-metadata': ['create','attach','update','detach'],
  'scalar-style': ['lookup','acquire','release'],
  activity: ['create','attach','acquire','detach','release'],
  'stylesheet-wait': ['beginWait','stage','install','endWait','acquire','release'],
  'stylesheet-cancel': ['beginWait','stage','endWait'],
};

export async function replayResources(steps) {
  const scratch = mkdtempSync(join(tmpdir(), 'rtla-dom-resources-'));
  try {
    for (const file of ['DOMResourcesContract.tla', 'TraceDOMResources.tla', 'TraceDOMResources.trace.cfg'])
      writeFileSync(join(scratch, file), readFileSync(new URL(file, import.meta.url)));
    writeFileSync(join(scratch, 'DOMResourcesObservation.tla'),
      '---- MODULE DOMResourcesObservation ----\nEXTENDS Integers\nFrames == ' + tla(steps) + '\n====\n');
    const { status, output } = await checkModuleAsync('TraceDOMResources.tla', 'TraceDOMResources.trace.cfg', scratch);
    if (status === 12 && /Invariant NeverAccepted is violated/.test(output)) return true;
    if (status === 0 && /No error has been found/.test(output)) return false;
    throw new Error(output);
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

export async function observeResources({ source, mode }, fixture, mutant = '') {
  const { stdout } = await exec(process.execPath, [observe, source, mode, fixture, mutant],
    { env: { ...process.env, NODE_ENV: mode }, timeout: 15000 });
  return JSON.parse(stdout);
}

export async function gradeDOMResources(variant) {
  const { source, mode, hostMode } = variant;
  if (hostMode !== 'mutation') return [];
  return Promise.all(Object.entries(fixtures).map(async ([fixture, required]) => {
    const row = { id: ['dom-resources',fixture,source,mode,hostMode].join('/'),
      sourceTag: 'OBSERVED', level: 'MUST', ...variant, jsdom: pins.jsdom,
      ...(source === 'main' ? { reactDOMSource: pin } : {
        release: { ...release, 'react-dom': pins['react-dom'] },
        scope: 'Public DOM snapshots and identity checks only. The published client exposes no host-call or ownership probe.',
      }),
    };
    try {
      const { steps, queries, snapshots, reads } = await observeResources(variant, fixture);
      if (source === 'main') {
        const ops = steps.map(({ call }) => call.op);
        for (const op of required) assert.ok(ops.includes(op), 'Missing host operation ' + op);
        if (fixture === 'stylesheet-cancel') {
          assert.ok(!ops.some(op => ['install','acquire','release'].includes(op)));
        }
        if (fixture === 'stylesheet-wait') {
          assert.ok(ops.indexOf('install') < ops.indexOf('acquire'));
          assert.ok(queries.some(([name, ready]) => name === 'preload' && !ready));
        }
        if (fixture === 'activity') {
          const attachments = steps.filter(({ call }) => call.op === 'attach');
          assert.deepEqual(attachments.map(({call}) => call.key), ['metadata:0','metadata:0']);
          assert.equal(steps[steps.indexOf(attachments[1]) - 1].call.op, 'reset');
        }
        assert.ok(await replayResources(steps), 'Host word or observed frame differs from the contract');
      } else assert.equal(steps.length + queries.length, 0);
      return { ...row, status: 'PASS', observed: { snapshots, ...(reads.length ? { reads } : {}),
        ...(source === 'main' ? { calls: steps.map(({call}) => [call.op,call.key,call.kind]), queries } : {}),
      } };
    } catch (error) {
      return { ...row, status: 'FAIL', finding: error.stderr?.trim() || error.message };
    }
  }));
}
