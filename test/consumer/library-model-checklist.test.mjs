import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { loadLLPs } from '../../src/reference/verification/llps.mjs';
import { checkPublicBoundary } from '../../src/contracts/public-contracts.mjs';

const root = fileURLToPath(new URL('../..', import.meta.url));
const guidePath = join(root, 'llp/0483-library-verification.guide.md');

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

function extractSection(text) {
  const start = text.indexOf('## Check your own library model\n');
  expect(start).toBeGreaterThan(-1);
  const rest = text.slice(start + '## Check your own library model\n'.length);
  const nextHeading = rest.search(/^## /m);
  return nextHeading === -1 ? rest : rest.slice(0, nextHeading);
}

describe('Check your own library model section in LLP 0483', () => {
  test('contains all 11 rules, claim template, and valid LLP/file links with no docs/ links', () => {
    const llps = loadLLPs(root);
    const byName = new Map([...llps.values()].map((doc) => [basename(doc.file), doc]));
    const guide = readFileSync(guidePath, 'utf8');
    const section = extractSection(guide);

    for (let n = 1; n <= 11; n++) {
      expect(section, `missing rule ${n}`).toMatch(new RegExp(`^${n}\\. `, 'm'));
    }

    expect(section).toContain('checkModule');
    expect(section).toContain('consumerVerdict');
    expect(section).toContain('Calculate');
    expect(section).toContain('AcknowledgeNoops');
    expect(section).toContain('OBSERVED');
    expect(section).toContain('UNDOCUMENTED');
    expect(section).toContain('REACT-BUG');
    expect(section).toContain('checked at bounds');
    expect(section).toContain('Word');
    expect(section).toContain('cursor');
    expect(section).toContain('NeverAccepted');
    expect(section).toContain('auditPublicBoundary');
    expect(section).toContain('replayWordTrace');
    expect(section).toContain('Evidence: <model only | model + real trace replay>');
    expect(section).toContain('Trace replay (if supplied): <real build trace count, ending in drained>');
    expect(section).toContain('R-161');
    expect(section).not.toContain('../docs/');
    expect(section).not.toMatch(/useUndoHistory|useSubscription/i);

    // Every markdown link in the section resolves to an existing file and anchor.
    const links = [...section.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)].map((m) => m[1]);
    expect(links.length).toBeGreaterThanOrEqual(12);
    for (const target of links) {
      const [filePart, fragment] = target.split('#');
      if (filePart) {
        const resolved = resolve(dirname(guidePath), filePart);
        expect(existsSync(resolved), `missing file for link ${target}`).toBe(true);
      }
      if (fragment) {
        const targetDoc = filePart ? byName.get(basename(filePart)) : llps.get('0483');
        expect(targetDoc, `missing LLP doc for ${target}`).toBeDefined();
        expect(targetDoc.anchors.has(fragment), `missing llps anchor for ${target}`).toBe(true);
        expect(markdownAnchors(targetDoc.text).has(fragment), `missing markdown anchor for ${target}`).toBe(true);
      }
    }

    // Required anchors for rules 3, 4, 7, 8 are explicitly cited.
    expect(links).toContain('0010-update-queue.explainer.md#model');
    expect(links).toContain('0010-update-queue.explainer.md#r-008');
    expect(links).toContain('0005-composition-contracts.explainer.md#b2-discharge-assumptions-before-checking-a-composition');
    expect(links).toContain('0329-library-selector-store.explainer.md#verification-and-completion');
    expect(links).toContain('0329-library-selector-store.explainer.md#b4-apply-every-captured-input-and-frame-in-order');
  });

  test('rule 11 trace-model template runs as written as an installed consumer and obeys checkPublicBoundary', () => {
    const guide = readFileSync(guidePath, 'utf8');
    const section = extractSection(guide);
    const script = section.split('```sh\n')[1].split("<<'JS'\n")[1].split('\nJS\n')[0];

    const consumer = mkdtempSync(join(tmpdir(), 'rtla-item13-consumer-'));
    try {
      mkdirSync(join(consumer, 'node_modules/@0no-co'), { recursive: true });
      symlinkSync(root, join(consumer, 'node_modules/@0no-co/react-tla'));
      writeFileSync(join(consumer, 'package.json'), JSON.stringify({ name: 'consumer', private: true, type: 'module' }));

      const run = spawnSync(process.execPath, ['--input-type=module'], {
        cwd: consumer,
        input: script,
        encoding: 'utf8',
        timeout: 30000,
        env: { ...process.env, TLA_CHECKER: '' },
      });
      expect(run.status, run.stderr).toBe(0);
      const output = JSON.parse(run.stdout.trim());
      expect(output).toEqual({
        verdict: 'checked at bounds',
        states: { generated: 4, distinct: 4 },
        rejectedTampered: true,
      });

      // Extract the TLA module body and verify it obeys the public contract boundary.
      const tlaStart = script.indexOf('---- MODULE RevealTrace ----');
      const tlaEnd = script.indexOf('====', tlaStart) + 4;
      const sampleTla = script
        .slice(tlaStart, tlaEnd)
        .replace('${word}', '<< [kind |-> "settle"] >>')
        .replace('${revealGuard}', 'Boundary!ShowContent(screen, [view |-> row.view, identity |-> row.identity], ready, 1)');
      const tlaFile = join(consumer, 'RevealTrace.tla');
      writeFileSync(tlaFile, sampleTla + '\n');
      expect(() => checkPublicBoundary([tlaFile])).not.toThrow();
    } finally {
      rmSync(consumer, { recursive: true, force: true });
    }
  }, 40000);
});
