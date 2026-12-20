import { spawnSync } from 'node:child_process';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { loadLLPs } from '../../src/reference/verification/llps.mjs';

const root = fileURLToPath(new URL('../..', import.meta.url));

function slug(heading) {
  return heading.toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').trim().replace(/\s+/g, '-');
}

function markdownAnchors(text) {
  const anchors = new Set();
  for (const line of text.split('\n')) {
    const heading = /^(#{1,6})\s+(.+)$/.exec(line);
    if (heading) anchors.add(slug(heading[2]));
  }
  for (const [, anchor] of text.matchAll(/<a (?:name|id)="([\w-]+)"/g)) anchors.add(anchor);
  return anchors;
}

describe('rewrite claim observation projection (LLP 0005 B6)', () => {
  test('LLP 0005 B6 is prose-only, names both projections, and uses no docs/ links', () => {
    const llps = loadLLPs(root);
    const doc = llps.get('0005');
    expect(doc).toBeDefined();
    const b6 = doc.rules.get('b6');
    expect(b6).toBeDefined();
    expect(b6.proseOnly).toBe(true);
    expect(b6.targets).toEqual([]);
    expect(b6.prose).toMatch(/every-frame|frame-by-frame/i);
    expect(b6.prose).toMatch(/drained-value|drained value/i);
    expect(b6.prose).toContain('11 PASS and 13 FAIL');
    expect(b6.prose).toContain('22 PASS and 1 FAIL');
    expect(b6.prose).not.toContain('../docs/');
  });

  test('every link added in LLP 0005 B2 and B6 resolves to an existing heading or explicit anchor', () => {
    const llps = loadLLPs(root);
    const byName = new Map([...llps.values()].map(doc => [basename(doc.file), doc]));
    const doc = llps.get('0005');
    const b2 = doc.rules.get('b2');
    const b6 = doc.rules.get('b6');

    const b2Links = [...b2.prose.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)].map(match => match[1]);
    expect(b2Links).toContain('#b6-name-the-observation-projection-of-a-rewrite-claim');

    const b6Links = [...b6.prose.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)].map(match => match[1]);
    expect(b6Links).toEqual([
      '0010-update-queue.explainer.md#b5-exhaustively-replay-bounded-sequences',
      '0002-using-llp-in-react-tla.guide.md#compare-two-queue-adapters',
      '0002-using-llp-in-react-tla.guide.md#adapt-a-sequential-queue',
    ]);

    for (const target of [...b2Links, ...b6Links]) {
      const [filePart, fragment] = target.split('#');
      expect(fragment, `missing fragment in ${target}`).toBeTruthy();
      const targetDoc = filePart ? byName.get(filePart) : doc;
      expect(targetDoc, `missing LLP target for ${target}`).toBeDefined();
      expect(targetDoc.anchors.has(fragment), `missing llps.mjs anchor for ${target}`).toBe(true);
      expect(markdownAnchors(targetDoc.text).has(fragment), `missing markdown anchor for ${target}`).toBe(true);
    }
  });

  test('pnpm check explain 0005#b6 resolves the prose-only rule cleanly', () => {
    const result = spawnSync(process.execPath, [join(root, 'scripts/check/run.mjs'), 'explain', '0005#b6'], {
      cwd: root,
      encoding: 'utf8',
    });
    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout).toContain('LLP 0005#b6');
    expect(result.stdout).toContain('llp/0005-composition-contracts.explainer.md');
    expect(result.stdout).toContain('llp/0010-update-queue.explainer.md#b5-exhaustively-replay-bounded-sequences');
    expect(result.stdout).toContain('llp/0002-using-llp-in-react-tla.guide.md#compare-two-queue-adapters');
    expect(result.stdout).toContain('llp/0002-using-llp-in-react-tla.guide.md#adapt-a-sequential-queue');
    expect(result.stdout).toContain('Prose-only: no configured property');
  });
});

test('a missing intermediate frame survives the drained rewrite comparison', () => {
  const result = spawnSync(process.execPath, [join(root, 'examples/check-rewrite.mjs')], {encoding: 'utf8'});
  expect(result.status, result.stderr).toBe(0);
  const {reference, matching, merged, outcomes} = JSON.parse(result.stdout);
  expect(matching).toEqual(reference);
  expect(merged.inputs).toEqual(reference.inputs);
  expect(reference.rows.map(row => row.text)).toEqual(['0', '0', '1', '2', '2']);
  expect(merged.rows.map(row => row.text)).toEqual(['0', '0', '2', '2']);
  expect(outcomes).toEqual({frame: 'Agreement violated', drained: 'pass'});
});
