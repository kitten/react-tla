import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { observeSingletons, replaySingletons } from './singletons-conformance.mjs';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const scratch = mkdtempSync(join(tmpdir(), 'rtla-singleton-mutant-'));
try {
  execFileSync('sh', ['scripts/build.sh', 'dom', 'keep-singleton-binding-on-release', scratch],
    { cwd: root, stdio: 'inherit' });
  for (const mode of ['development', 'production']) {
    const variant = { source: 'main', mode };
    const baseline = await observeSingletons(variant, 'owner-document');
    const { steps } = baseline;
    assert.ok(await replaySingletons(steps));
    const duplicate = steps.slice();
    const firstAcquire = steps.findIndex(({call}) => call.op === 'acquire');
    duplicate.splice(firstAcquire, 0, steps[firstAcquire]);
    const wrongNode = structuredClone(steps);
    wrongNode[firstAcquire].frame.html.attached = false;
    const lostChild = structuredClone(steps);
    lostChild[firstAcquire].frame.head.kept = false;
    const mutant = await observeSingletons(variant, 'owner-document',
      join(scratch, `react-dom-client.${mode}.js`));
    assert.deepEqual(mutant.snapshots, baseline.snapshots);
    assert.deepEqual(mutant.reads, baseline.reads);
    for (const [name, word] of Object.entries({
      'empty-word': [], 'resolve-only': steps.slice(0, 1),
      'omit-layout-settlement': steps.slice(0, -1), 'duplicate-acquire': duplicate,
      'wrong-node': wrongNode, 'lost-child': lostChild,
      'keep-singleton-binding-on-release': mutant.steps,
    })) {
      assert.equal(await replaySingletons(word), false, name);
      console.log(`REJECT ${mode}/${name}`);
    }
  }
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
