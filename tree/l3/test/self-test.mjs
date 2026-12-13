import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { accept, observeTestHost } from './conformance.mjs';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const scratch = mkdtempSync(join(tmpdir(), 'rtla-test-mutant-'));
const mutant = 'leave-text-hidden-on-reveal';
try {
  execFileSync('sh', ['scripts/build.sh', 'test-renderer', mutant, scratch], { cwd: root, stdio: 'inherit' });
  for (const mode of ['development', 'production']) {
    const variant = { source: 'main', mode };
    const clean = await observeTestHost(variant, 'activity-visibility');
    assert.ok(clean.matches && await accept(clean.steps), mode);

    const { steps, matches } = await observeTestHost(variant, 'activity-visibility',
      join(scratch, `react-test-renderer.${mode}.js`));
    assert.deepEqual(steps.map(e => e.call), clean.steps.map(e => e.call), 'Mutant must reach the same host calls');
    assert.equal(matches, false, mutant);
    assert.equal(await accept(steps), false, mutant);
    console.log(`PASS ${mode} ${mutant}: both snapshot and replay rejected the mutated build`);

    const corrupt = structuredClone(clean.steps);
    const reveal = corrupt.find(e => e.call.op === 'show' && e.call.kind === 'text');
    reveal.nodes[reveal.ids.indexOf(reveal.call.x)].hidden = true;
    const openPrefix = clean.steps.slice(0, clean.steps.findIndex(e => e.call.op === 'show'));
    for (const [name, word] of [['reported-text-still-hidden', corrupt],
      ['trace-truncated-in-open-window', openPrefix], ['empty-call-word', []]]) {
      assert.equal(await accept(word), false, name);
      console.log(`PASS ${mode} ${name}: replay rejected`);
    }
  }
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
