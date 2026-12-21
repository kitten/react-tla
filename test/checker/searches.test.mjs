import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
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
  for (const profile of specs) {
    const original = profile.properties;
    profile.properties = new Map(original);
    const key = original.keys().next().value;
    profile.properties.set(key, 'PROPERTY');
    expect(() => check(specs)).toThrow(/configured property differs/);
    profile.properties = original;
  }
  alt.properties.delete('Registration');
  alt.properties.delete('Membership');
  expect(() => check(specs)).toThrow(/DevToolsHook.alt.cfg: configured property.*#Registration/);
});

const cli = (args, env = process.env) => spawnSync(process.execPath, [join(root, 'src/cli/model-check.mjs'), ...args],
  { cwd: root, env, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });

test('an isolated control must not earn credit for an existing pristine failure', () => {
  const args = ['--addon', 'devtools', '--only', 'stale-labels'];
  const good = cli(args);
  expect(good.status, good.stderr).toBe(0);
  expect(good.stdout).toContain('PASS DebugLabels\n');
  expect(good.stdout).toContain('PASS stale-labels caught by Labels');
  withScratch('baseline-control-', dir => {
    const wrapper = join(dir, 'checker.mjs');
    writeFileSync(wrapper, "console.log('Error: Invariant Labels is violated.'); process.exitCode = 12;\n");
    const failed = cli(args, { ...process.env, TLA_CHECKER: JSON.stringify(wrapper) });
    expect(failed.status).not.toBe(0);
    expect(failed.stdout).toContain('FAIL DebugLabels');
    expect(failed.stdout).not.toContain('PASS stale-labels');
  });
}, 15000);

test('quick selection skips controls of deep baselines unless explicitly named', () => {
  const list = extra => {
    const result = cli(['--quick', '--list', ...extra]);
    expect(result.status, result.stderr).toBe(0);
    return result.stdout.trim().split('\n').map(row => row.split('\t'));
  };
  const rows = list([]);
  const deep = rows.filter(([kind, run]) => kind === 'model' && run === 'skip').map(row => row[4]);
  const controls = rows.filter(row => row[0] === 'mutant' && deep.includes(row[4]));
  expect(controls.length).toBeGreaterThan(0);
  for (const row of controls) expect(row.slice(1, 3)).toEqual(['skip', 'deep']);
  const [, , , key, model] = controls[0];
  const selected = list(['--only', key]).filter(row => row[1] === 'run');
  expect(selected.map(row => [row[0], row[4]])).toEqual([['model', model], ['mutant', model]]);
}, 20000);
