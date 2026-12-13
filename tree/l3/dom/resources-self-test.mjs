import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { observeResources, replayResources } from './resources-conformance.mjs';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const scratch = mkdtempSync(join(tmpdir(), 'rtla-resource-mutant-'));
try {
  for (const mode of ['development', 'production']) {
    const variant = { source: 'main', mode };
    const { steps } = await observeResources(variant, 'stylesheet-wait');
    assert.ok(await replayResources(steps));
    const duplicate = structuredClone(steps);
    const lookup = duplicate.find(({call}) => call.op === 'lookup');
    lookup.resources.push(lookup.resources[0]);
    const cut = steps.slice(0, steps.findIndex(({call}) => call.op === 'reset') + 1);
    const pending = steps.slice(0, steps.findIndex(({call}) => call.op === 'stage') + 1);
    const wrong = structuredClone(steps);
    wrong.find(({call}) => call.op === 'acquire').resources[0].value.users++;
    for (const [name, word] of Object.entries({
      'duplicate-resource-key': duplicate, 'omit-layout-settlement': cut,
      'truncate-pending-stylesheet': pending, 'empty-resource-word': [], 'wrong-owner-count': wrong,
    })) {
      assert.equal(await replayResources(word), false, name);
      console.log(`REJECT ${mode}/${name}`);
    }
  }
  execFileSync('sh', ['scripts/build.sh', 'dom', 'drop-resource-acquire-count', scratch],
    { cwd: root, stdio: 'inherit' });
  for (const mode of ['development', 'production']) {
    const variant = { source: 'main', mode };
    const baseline = await observeResources(variant, 'shared-lifetime');
    const mutant = await observeResources(variant, 'shared-lifetime',
      join(scratch, `react-dom-client.${mode}.js`));
    assert.deepEqual(mutant.snapshots, baseline.snapshots);
    assert.ok(await replayResources(baseline.steps));
    assert.equal(await replayResources(mutant.steps), false);
    console.log(`REJECT ${mode}/drop-resource-acquire-count (replay, unchanged public snapshots)`);
  }
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
