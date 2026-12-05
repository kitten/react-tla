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
const observe = fileURLToPath(new URL('./observe-singletons.mjs', import.meta.url));
const pin = readFileSync(new URL('../../../react.sha', import.meta.url), 'utf8').trim();
const pins = createRequire(import.meta.url)('../../../harness/package.json').dependencies;
const fixtures = ['lifetime', 'owner-document', 'activity', 'layout-write'];

export async function replaySingletons(steps) {
  const scratch = mkdtempSync(join(tmpdir(), 'rtla-dom-singletons-'));
  try {
    for (const file of ['DOMSingletonsContract.tla', 'TraceDOMSingletons.tla', 'TraceDOMSingletons.trace.cfg'])
      writeFileSync(join(scratch, file), readFileSync(new URL(file, import.meta.url)));
    writeFileSync(join(scratch, 'DOMSingletonsObservation.tla'),
      '---- MODULE DOMSingletonsObservation ----\nFrames == ' + tla(steps) + '\n====\n');
    const { status, output } = await checkModuleAsync('TraceDOMSingletons.tla', 'TraceDOMSingletons.trace.cfg', scratch);
    if (status === 12 && /Invariant NeverAccepted is violated/.test(output)) return true;
    if (status === 0 && /No error has been found/.test(output)) return false;
    throw new Error(output);
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

export async function observeSingletons({ source, mode }, fixture, mutant = '') {
  const { stdout } = await exec(process.execPath, [observe, source, mode, fixture, mutant],
    { env: { ...process.env, NODE_ENV: mode }, timeout: 15000 });
  return JSON.parse(stdout);
}

export async function gradeDOMSingletons(variant) {
  const { source, mode, hostMode } = variant;
  if (hostMode !== 'mutation') return [];
  return Promise.all(fixtures.map(async fixture => {
    const row = { id: ['dom-singletons',fixture,source,mode,hostMode].join('/'),
      sourceTag: 'OBSERVED', level: 'MUST', ...variant, jsdom: pins.jsdom,
      ...(source === 'main' ? { reactDOMSource: pin } : {
        release: { ...release, 'react-dom': pins['react-dom'] },
        scope: 'Public DOM and effect observations only. The published client embeds its reconciler and exposes no host-call or binding probe.',
      }),
    };
    try {
      const { steps, queries, snapshots, reads } = await observeSingletons(variant, fixture);
      if (source === 'main') {
        const kinds = ['html','head','body'];
        const calls = steps.map(({call}) => [call.op,call.kind,call.value]);
        const tags = op => calls.filter(([name]) => name === op).map(([,tag]) => tag).sort();
        assert.deepEqual(tags('resolve'), (fixture === 'lifetime' ? [...kinds,...kinds] : kinds).sort());
        assert.deepEqual(tags('acquire'), (fixture === 'lifetime' ? [...kinds,...kinds]
          : fixture === 'activity' ? [...kinds,'body','body'] : kinds).sort());
        assert.deepEqual(tags('release'), (fixture === 'lifetime' ? [...kinds,...kinds]
          : fixture === 'activity' ? [...kinds,'body','body','body'] : kinds).sort());
        assert.ok(calls.some(([op]) => op === 'update'));
        if (fixture === 'layout-write') {
          const write = calls.findIndex(([op]) => op === 'outside');
          assert.ok(write > 0);
          assert.deepEqual(calls.slice(write - 1, write + 2),
            [['acquire','body','first'], ['outside','body',''], ['settle','','']]);
        }
        assert.deepEqual(calls.filter(([op]) => ['prepare','reset','settle'].includes(op)).map(([op]) => op),
          snapshots.flatMap(() => ['prepare','reset','settle']));
        for (const [name,tag,result] of queries)
          assert.equal(result, name === 'isSingletonScope' ? tag === 'head' : kinds.includes(tag));
        for (const tag of kinds) {
          for (const name of ['isHostSingletonType','isSingletonScope'])
            assert.ok(queries.some(([n,t]) => n === name && t === tag), name + '/' + tag);
        }
        assert.ok(queries.some(([name,tag]) => name === 'isHostSingletonType' && tag === 'main'));
        assert.ok(await replaySingletons(steps), 'Host word or observed frame differs from the singleton contract');
        return { ...row, status: 'PASS', observed: { snapshots, reads, calls, queries } };
      }
      assert.equal(steps.length + queries.length, 0);
      return { ...row, status: 'PASS', observed: { snapshots, reads } };
    } catch (error) {
      return { ...row, status: 'FAIL', finding: error.stderr?.trim() || error.message };
    }
  }));
}
