import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { accept, observeDOMHost } from './conformance.mjs';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const scratch = mkdtempSync(join(tmpdir(), 'rtla-dom-mutant-'));
try {
  execFileSync('sh', ['scripts/build.sh', 'dom', 'reveal-keeps-text-empty', scratch],
    { cwd: root, stdio: 'inherit' });
  for (const mode of ['development', 'production']) {
    const variant = { source: 'main', mode };
    const { steps, matches } = await observeDOMHost(variant, 'activity-visibility');
    assert.ok(matches && await accept(steps));
    const duplicate = structuredClone(steps);
    duplicate[0].ids.push(duplicate[0].ids[0]);
    duplicate[0].nodes.push(duplicate[0].nodes[0]);
    const open = steps.slice(0, steps.findIndex(({ call }) => call.op === 'prepare') + 1);
    const noReset = steps.slice(0, open.length - 1);
    const changed = structuredClone(steps);
    changed.at(-1).nodes[0].value += 'corrupt';
    for (const [name, word] of Object.entries({
      'duplicate-frame-identity': duplicate, 'truncated-in-window': open,
      'no-reset': noReset, 'empty-call-word': [], 'wrong-frame-value': changed,
    })) {
      assert.equal(await accept(word), false, `${mode}/${name}`);
      console.log(`REJECT ${mode}/${name}`);
    }
    const mutant = await observeDOMHost(variant, 'activity-visibility',
      join(scratch, `react-dom-client.${mode}.js`));
    assert.equal(mutant.matches, false);
    assert.equal(await accept(mutant.steps), false);
    console.log(`REJECT ${mode}/reveal-keeps-text-empty (snapshot and replay)`);
  }
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
