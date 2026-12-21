import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, expect } from 'vitest';
import { checkModule } from '../../src/checker/checker.mjs';
import { modelVerdict, stageProfile } from '../../src/checker/check-report.mjs';
import { configuredSpecs } from '../../src/checker/specs.mjs';
import { checkedSearches, recordedSearches, searchVerdict } from '../../src/reference/lookup/receipt.mjs';
import { withScratch } from '../../kit/host-replay.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const searches = recordedSearches(root);
const receipt = searches.get('tree/addons/devtools/DebugLabels.cfg');

test('a disconnected Spec cannot earn the recorded bound even with enabled named actions', () => {
  const source = readFileSync(join(root, receipt.cfg.replace('.cfg', '.tla')), 'utf8');
  const config = readFileSync(join(root, receipt.cfg), 'utf8');
  const run = text => withScratch('disconnected-', dir => {
    stageProfile(dir, 'DebugLabels', text, config);
    return checkModule('DebugLabels.tla', 'DebugLabels.cfg', dir);
  });
  expect(searchVerdict(run(source), receipt).pass).toBe(true);
  const omitted = run(source.replace('[][Next]_vars', '[][FALSE /\\ Next]_vars'));
  expect(modelVerdict(omitted).pass).toBe(true);
  expect(searchVerdict(omitted, receipt).pass).toBe(false);
});

test('check both counts independently and require evidence for the selected profile', () => {
  const run = { status: 0, output: 'Model checking completed. No error has been found.\n' +
    '3 states generated, 2 distinct states found, 0 states left on queue.' };
  const bound = { ...receipt, generated: 3, distinct: 2 };
  expect(searchVerdict(run, bound).pass).toBe(true);
  for (const bad of [undefined, { ...bound, generated: 4 }, { ...bound, distinct: 1 }, { ...bound, status: 12 }])
    expect(searchVerdict(run, bad).pass).toBe(false);
});

test('recorded profiles and properties survive even when other profiles exercise the same module', () => {
  const specs = configuredSpecs(join(root, 'tree/addons/devtools')).filter(spec => !spec.trace);
  const check = profiles => checkedSearches(root, profiles, 'devtools');
  expect(check(specs).size).toBe(searches.size);
  expect(() => check(specs.filter(spec => spec.name !== 'DebugLabels'))).toThrow(/DebugLabels.cfg: missing/);
  const alt = specs.find(spec => spec.name === 'DevToolsHook.alt');
  alt.properties.delete('Registration');
  alt.properties.delete('Membership');
  expect(() => check(specs)).toThrow(/DevToolsHook.alt.cfg: configured property.*#Registration/);
});
