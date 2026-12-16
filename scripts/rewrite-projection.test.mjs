import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { loadLLPs } from './llps.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));

describe('item 1.4: rewrite claim observation projection (LLP 0005 B6)', () => {
  test('LLP 0005 B6 is prose-only, names both projections, records the Preact counts, and uses no docs/ links', () => {
    const doc = loadLLPs(root).get('0005');
    expect(doc).toBeDefined();
    const b6 = doc.rules.get('b6');
    expect(b6).toBeDefined();
    expect(b6.proseOnly).toBe(true);
    expect(b6.targets).toEqual([]);
    expect(b6.prose).toMatch(/every-frame|frame-by-frame/i);
    expect(b6.prose).toMatch(/drained-value|drained value/i);
    expect(b6.prose).toContain('1,330 of 1,330');
    expect(b6.prose).toContain('667 of 1,330');
    expect(b6.prose).not.toContain('../docs/');
  });

  test('pnpm check explain 0005#b6 resolves the prose-only rule cleanly', () => {
    const result = spawnSync(process.execPath, [join(root, 'scripts/check-suite.mjs'), 'explain', '0005#b6'], {
      cwd: root,
      encoding: 'utf8',
    });
    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout).toContain('LLP 0005#b6');
    expect(result.stdout).toContain('llp/0005-composition-contracts.explainer.md');
    expect(result.stdout).toContain('Prose-only: no configured property');
  });
});
