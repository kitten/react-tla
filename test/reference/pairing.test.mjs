import { compositionProfile } from '../../src/composition/composition-profiles.mjs';
import { execFile, spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { auditPublicBoundary, checkPublicBoundary, contracts, environments } from '../../src/contracts/public-contracts.mjs';
import { listRulings, proofLookup } from '../../src/reference/lookup/explain.mjs';
import { navigationFor } from '../../src/reference/lookup/navigation.mjs';
import { checkPairing } from '../../src/reference/verification/pairing.mjs';
import { ledgers, loadLLPs } from '../../src/reference/verification/llps.mjs';
import * as specs from '../../src/checker/specs.mjs';
import { configuredSpecs, moduleIndex, moduleImports, read, readConfig } from '../../src/checker/specs.mjs';

// All cases in this file read the same immutable checkout.
const lookup = await proofLookup();
const workspaceLookup = await proofLookup({ workspace: true });
const runCli = promisify(execFile);

test('explain keeps the review source lines for topic-labelled evidence', () => {
  const rows = read('llp/0479-historical-limits.explainer.md').split('\n');
  for (const [key, label] of [['0005#b6', 'Core 04'], ['0319#b5', 'Hooks-']]) {
    const line = lookup(key).find(value => value.startsWith('Pairing review mentions  '));
    const numbers = line.split(':').at(-1).split(', ').map(Number);
    expect(numbers.some(n => rows[n-1].startsWith('| '+label)),key).toBe(true);
  }
});

let root;
const write = (name, value) => writeFileSync(join(root, name), value);
const doc = (rule, invariants = '') => write('llp/0010-example.explainer.md', `
# Example

**Type:** Explainer
**Status:** Draft

## Behaviour

### B1: Example rule

${rule}

## Invariants

${invariants}
`);
const moduleFile = (comment) => write('tree/Example.tla', `
---- MODULE Example ----
${comment}
SomeProperty == TRUE
====
`);
const target = 'TLA tree/Example.tla#SomeProperty';

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'react-tla-pairing-'));
  mkdirSync(join(root, 'tree'));
  mkdirSync(join(root, 'llp'));
  write('tree/Example.cfg', 'INVARIANT SomeProperty\n');
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

test('checks named properties and the LLP backlink for an applicable invariant', () => {
  doc(target, `INV-ATOMIC ${target}`);
  moduleFile('(* @ref LLP 0010#b1 @invariant INV-ATOMIC *)');
  expect(checkPairing(root)).toEqual({ errors: [], propertyCount: 1, llpCount: 1 });

  moduleFile('(* @ref LLP 0010#b1 *)');
  expect(checkPairing(root).errors).toContain('LLP 0010: INV-ATOMIC has no matching check');
});

test('the handbook cannot supply rules or rulings to numbered LLPs', () => {
  doc(target);
  moduleFile('(* @ref LLP 0010#b1 *)');
  mkdirSync(join(root, 'llp/private'));
  write('llp/private/authoring.md', '# Authoring');
  write('llp/private/0010-copy.guide.md', '## R-001\n');
  const rulings = new Map();
  expect([...loadLLPs(root, rulings).keys()]).toEqual(['0010']);
  expect(rulings.size).toBe(0);
  expect(checkPairing(root)).toEqual({ errors: [], propertyCount: 1, llpCount: 1 });
  write('llp/authoring.md', '# Authoring');
  expect(() => loadLLPs(root)).toThrow('Invalid LLP filename');
});

test('rejects an unpaired rule and an unannotated property', () => {
  doc('A rule without a target');
  moduleFile('');
  expect(checkPairing(root).errors).toEqual([
    'tree/Example.tla#SomeProperty: missing LLP rule reference',
    'LLP 0010#b1: unpaired rule',
  ]);
});

test('reads plural configuration sections, uppercase properties and trailing directives', () => {
  expect(readConfig('SPECIFICATION Spec\nINVARIANTS\n TYPE_OK\nPROPERTIES Live\nCHECK_DEADLOCK FALSE\n'))
    .toEqual({
      properties: new Map([['TYPE_OK', 'INVARIANT'], ['Live', 'PROPERTY']]),
      rest: ['SPECIFICATION Spec', 'CHECK_DEADLOCK FALSE'],
    });
});

test('the proof index names every LLP once, including guides and prose-only documents', () => {
  const index = read('README.md');
  const links = [...index.matchAll(/^- \[(\d{4}) · .+?\]\((llp\/[^)]+)\)/gm)];
  expect(links.map(([, id, file]) => [id, file]).sort())
    .toEqual([...loadLLPs('.')].map(([id, doc]) => [id, doc.file]).sort());
});

test('source and grading rules resolve directly under their public owners', () => {
  const index = navigationFor(lookup);
  for (const [owner, count] of [['0486', 2], ['0487', 3]]) {
    for (let n = 1; n <= count; n++) {
      const key = owner + '#b' + n;
      expect(lookup(key).join('\n')).toContain('LLP ' + key);
      expect(index.exact(key)).toEqual(['rule:' + key]);
      expect(index.exact('rule:' + key)).toEqual(['rule:' + key]);
    }
  }
});

test('installed Flight examples keep the public source evidence', () => {
  for (const name of ['build', 'late-pipe-witness', 'render-service']) {
    const result = lookup(name).join('\n');
    expect(result).toContain('llp/0485-reading-evidence.guide.md:');
    expect(result).toContain('Cited  llp/0486-ruling-catalogue.explainer.md#verification-on-the-pin');
    expect(result).toContain('Cited  llp/0485-reading-evidence.guide.md#pairing');
  }
});

test('LLP 0486 counts each ruling in the category reported by explain', async () => {
  const rulings = new Map();
  const ledger = loadLLPs('.', rulings).get('0486').text;
  const summary = ledger.split('### Category counts\n')[1].split('\n### ')[0];
  const counts = new Map();
  for (const id of rulings.keys()) {
    const line = lookup(id).find(line => line.startsWith('Category  '));
    expect(line, id).toBeDefined();
    const category = line.split('  ')[1];
    counts.set(category, (counts.get(category) ?? 0) + 1);
  }
  for (const [, category, count] of summary.matchAll(/^\| (.+?) \| (\d+) \|$/gm)) {
    expect(counts.get(category) ?? 0, category).toBe(Number(count));
    counts.delete(category);
  }
  expect([...counts.keys()]).toEqual([]);
  expect(summary).toContain(`| **Total** | **${rulings.size}** |`);
  expect(lookup('R-185').join('\n')).toContain('Category  Coverage ruling');
});

test('every ruling has one resolution and one matching evidence anchor in text and JSON', () => {
  const owners = new Map();
  const ledger = loadLLPs('.', owners).get('0486').text;
  const records = listRulings();
  const ledgerLines = ledger.split('\n');
  expect(JSON.parse(lookup('rulings')[0])).toEqual(records);
  expect(records).toHaveLength(owners.size);
  const counts = new Map();
  for (const { id, category, status, scope, disposition, evidence, line } of records) {
    expect(owners.delete(id), id).toBe(true);
    expect(ledgerLines[line - 1]).toContain(`[${id}]`);
    const lines = lookup(id);
    expect(lines.filter(l => l.startsWith('Status  '))).toEqual(['Status  ' + status]);
    expect(lines).toContain('Anchor  ' + evidence);
    expect(lines).toContain('Scope  ' + scope);
    expect(lines).toContain('Disposition  ' + disposition);
    expect(lines.some(l => l.startsWith('Category  ' + category + '  '))).toBe(true);
    counts.set(status, (counts.get(status) ?? 0) + 1);
  }
  const glossary = ledger.split('### Resolution status\n')[1].split('### Category counts')[0];
  for (const [, status, count] of glossary.matchAll(/^\| ([A-Z-]+) \| (\d+) \| /gm)) {
    expect(counts.get(status), status).toBe(Number(count));
    counts.delete(status);
  }
  expect(counts.size).toBe(0);
  expect(lookup('R-032')).toContain('Status  SUPERSEDED');
  expect(lookup('R-157')).toContain('Status  FIXED-ON-PIN');
  expect(lookup('UnknownAuthority')).toBeUndefined();
});

test('retired IDs stay out of the ledger and upstream bugs concern React', () => {
  expect(lookup('R-371')).toBeUndefined();
  expect(lookup.unknownProof('R-371')).toBe('Ruling R-371 is retired.');
  expect(listRulings().some(row => row.id === 'R-371')).toBe(false);
  const external = listRulings({ status: 'UPSTREAM-BUG' });
  expect(listRulings({ status: 'EVIDENCE-GAP' })).toEqual([]);
  expect(external).toHaveLength(17);
  expect(external.map(row => row.id)).toContain('R-100');
  expect(external.every(row => row.category === 'REACT-BUG')).toBe(true);
});

test('old category names select canonical records and status filters apply independently', () => {
  for (const [alias, category, count] of [
    ['MODEL-ERROR', 'MODEL-CORRECTION', 63],
    ['CONTRACT-VIOLATION', 'CALLER-CONTRACT-BREACH', 6],
  ]) {
    const selected = listRulings({ category });
    expect(selected).toHaveLength(count);
    expect(listRulings({ category: alias })).toEqual(selected);
    expect(lookup(alias)).toEqual(lookup(category));
    expect(JSON.parse(lookup(alias)[0])).toEqual(selected);
  }
  expect(listRulings({category: 'CONTRACT-VIOLATION', status: 'UPSTREAM-BUG'})).toEqual([]);
  expect(listRulings({category: 'MODEL-CORRECTION', status: 'UPSTREAM-BUG'})).toEqual([]);
});

test('LLP 0000 B4 links the input scope survey and Flight reply and action profiles', () => {
  const docs = loadLLPs('.');
  const { heading, prose } = docs.get('0000').rules.get('b4');
  expect(prose.slice(heading.length).trimStart()).toMatch(/^Prose-only\./);

  const linked = new Set();
  for (const [, file, anchor] of prose.matchAll(/\[[^\]]+\]\(([^)#]+\.md)(?:#([\w-]+))?\)/g)) {
    const doc = docs.get(file.slice(0, 4));
    expect(basename(doc.file)).toBe(file);
    if (anchor) expect(doc.anchors, file).toContain(anchor);
    linked.add(file);
  }
  const flight = ['0294', '0295', '0296', '0297', '0298', '0300'];
  // A solver answer is evidence about a proof, outside React's input grammar.
  const inputRisk = /malformed(?! solver answer)|adversarial/i;
  for (const [id, doc] of docs) {
    if (id !== '0000' && (flight.includes(id) || inputRisk.test(doc.text))) {
      expect(linked, 'Missing link in LLP 0000 B4').toContain(basename(doc.file));
    }
  }
});

test('coverage links every inventory row and package to a unique exact key', async () => {
  const lookup = workspaceLookup;
  const inventory = read('tree/l5/api-coverage/coverage-gap-inventory.md');
  const gaps = [...inventory.matchAll(/^\| (G\d+) \|/gm)].map(match => match[1]);
  const map = read('tree/l5/api-coverage/react-package-coverage.md');
  const packages = [...map.matchAll(/^\| `([^`]+)` \|/gm)].map(match => match[1]);
  expect(lookup('coverage')[0]).toBe(`Coverage  ${gaps.length} gaps · ${packages.length} packages`);
  const groups = lookup('coverage').flatMap(line => line.match(/coverage\/\w+(?=  #)/g) ?? []);
  const listed = groups.flatMap(key => lookup(key).slice(2).map(line => line.split(' ')[0]));
  expect(listed.sort()).toEqual(gaps.sort());
  expect(lookup('coverage/packages').slice(2)).toEqual(packages);
  for (const name of packages) expect(lookup(name)[0]).toBe('Package  ' + name);
  for (const id of gaps) {
    const lines = lookup(id);
    expect(lines[0]).toMatch(new RegExp('^Gap  ' + id + ' · '));
    const group = lines.at(-1).split(' ').at(-1);
    expect(lookup(group)).toContainEqual(expect.stringMatching(new RegExp('^' + id + '  ')));
  }
  for (const [, file, anchor] of inventory.matchAll(/\]\(\.\.\/\.\.\/\.\.\/(llp\/[^)]+\.md)#(b\d+)\)/g)) {
    expect(read(file), file).toContain(`<a id="${anchor}"></a>`);
  }
  expect(lookup('g61')).toBeUndefined();
  expect(lookup.unknownProof('g61')).toContain('Did you mean: G61');
});

test('inventory totals and linked closures agree with their proofs and replays', async () => {
  const inventory = read('tree/l5/api-coverage/coverage-gap-inventory.md');
  const rows = inventory.split('\n').filter(line => /^\| G\d+ /.test(line)).map(line => line.split(' | '));
  const lookup = workspaceLookup;
  const counts = {close: 0, closed: 0, 'still-open': 0, 'ruled-out': 0};
  const indexed = new Set();
  for (const [id, , , , , , disposition, basis] of rows) {
    const gap = id.slice(2);
    expect(Object.hasOwn(counts, disposition), gap).toBe(true);
    counts[disposition]++;
    if (disposition !== 'closed') continue;
    const rule = /\[LLP (\d+) B(\d+)\]/.exec(basis);
    expect(rule, gap).toBeTruthy();
    const lines = lookup(gap);
    expect(lines, gap).toContain(`Proof  pnpm check explain '${rule[1]}#b${rule[2]}'`);
    expect(lines.some(line => line.startsWith('Replay  pnpm check --only ')), gap).toBe(true);
    const runtime = lines.filter(line => line.startsWith('Replay  pnpm exec vitest run '));
    expect(runtime.length, gap).toBeGreaterThan(0);
    for (const command of runtime) {
      const file = command.split(' ')[6];
      expect(file, gap).toMatch(/^(tree|conformance|test)\/.+\.test\.mjs$/);
      expect(read(file), gap).not.toMatch(/\b(?:test|describe)\.(?:skip|skipIf|runIf)\b/);
    }
    indexed.add(gap);
  }
  expect(inventory).toContain(`Total entries: ${rows.length}.`);
  for (const [name, count] of Object.entries(counts)) {
    expect(inventory.split('\n')).toContain(`- ${name}: ${count}`);
  }
  const summary = inventory.split('## IDs by disposition')[1].split('### Scope decisions')[0];
  expect(summary.match(/\bG\d+\b/g).sort()).toEqual([...indexed].sort());
});

test('proof lookup omits internal draft links even in a source checkout', () => {
  expect(lookup('R-423')).toContain('Cited  conformance/queue-five-final.tsv');
  for (const key of ['R-158', 'R-407']) expect(lookup(key)).toContain('Cited  conformance/queue-five-publications.tsv');
  expect(lookup('R-407')).toContain('Cited  conformance/queue-five.tsv');
  for (const [key, path] of [['0138#b1', 'docs/support/react-bug-late-pipe-draft.md#evidence'],
    ['0477#b1', 'docs/support/react-docs-r412-draft.md']]) {
    const lines = lookup(key);
    expect(lines.includes('Cited  ' + path)).toBe(false);
    expect(lines.some(line => line.startsWith('Cited  conformance/react-bug-'))).toBe(false);
  }
});

test('coverage offers only the checks linked from the gap and keeps the scope visible', async () => {
  const replays = key => lookup(key).filter(line => line.startsWith('Replay  '));
  expect(lookup('coverage/devtools')).toContain('G61  react-devtools-core  [ruled-out]');
  expect(lookup('react-devtools-core')).toContain('Gap  react-tla explain G61');
  expect(replays('react-devtools-core')).toEqual(replays('G61'));
  expect(replays('G61')).toEqual(['Replay  Source checkout only · pnpm check devtools-backend', 'Replay  Source checkout only · pnpm check devtools-socket']);
  expect(lookup('G61')).toContain("Proof  react-tla explain '0328#b18'");
  expect(lookup('G160')).toContain('Scope  The general partition claim remains open.');
  expect(replays('G160')).toContain('Replay  Source checkout only · pnpm flight length-frame-source --mode production');
  expect(lookup('G168')).toContain('Gap  G168 · flight · closed');
  expect(replays('G168')).not.toContain('Replay  Source checkout only · pnpm flight date-keys --mode production');
  expect(lookup('G203')).toContain("Proof  react-tla explain '0133#b9'");
  expect(replays('G203')).toEqual(['Replay  Source checkout only · pnpm flight date-keys --mode production']);
  for (const id of ['G164', 'G175']) {
    expect(replays(id)).toEqual([
      'Replay  Source checkout only · pnpm flight binary-mixed --mode production',
      'Replay  Source checkout only · pnpm flight binary-current --mode production',
    ]);
  }
  expect(lookup('0293#b4')).toContain('Launcher  Source checkout only · pnpm flight binary-current --mode production');
  expect(lookup('0293#b4')).toContain('Prose-only: no configured property');
  expect(lookup('useDebugValue')).toContain('  Gap  react-tla explain G38');
  expect(replays('G38')).toEqual(['Replay  react-tla check --only l0/hook-dispatch/DebugValue.cfg']);
  expect(replays('G5')).toEqual([]);
  expect(replays('G43')).toContain("Replay  Source checkout only · pnpm exec vitest run tree/l0/compiler-tools/compiler.test.mjs -t 'compiler plugin'");
  expect(replays('G76')).toContain('Replay  Source checkout only · pnpm exec vitest run tree/l3/hydration-entry/entry.test.mjs');
  expect(replays('G168')).toContain("Replay  Source checkout only · pnpm exec vitest run conformance/flight/cases/residuals/check.test.mjs -t 'flight residual date'");
  expect(replays('G170').filter(line => line.includes('vitest run'))).toHaveLength(4);
});

test('closed gaps select only their own cases in shared React test files', async () => {
  const lookup = workspaceLookup;
  const prefix = 'Replay  pnpm exec vitest run ';
  function check(ids, file, ...patterns) {
    for (const id of ids.split(' ')) {
      const commands = lookup(id).filter(line => line.startsWith(prefix + file + ' ') || line === prefix + file);
      const expected = patterns.map(pattern => prefix + file + (pattern ? ' -t ' + pattern : ''));
      expect(commands, id).toEqual(expected);
    }
  }

  const browser = 'tree/l3/browser-host/browser.test.mjs';
  check('G154', browser, "'Chromium plugins'");
  check('G155', browser, "'Chromium replay'");
  check('G69', browser, 'fragment', "'Chromium plugins'", "'Chromium replay'");
  const dom = 'tree/l3/dom-entry/conformance.test.mjs';
  check('G36', dom, "'DOM postback'");
  check('G103 G106 G145', dom, "'DOM forms'");
  const flight = 'conformance/flight/cases/residuals/check.test.mjs';
  check('G166', flight, "'flight residual transport'");
  check('G167', flight, "'flight residual file'");
  check('G168', flight, "'flight residual date'");
  const observations = 'tree/l4/flight-observations/flight-observations.test.mjs';
  check('G20 G21', observations, "'taint node'");
  check('G58', observations, "'debug'");
  const platform = 'tree/l4/fizz-platforms/platforms.test.mjs';
  check('G72', platform, "'markup'");
  check('G79', platform, "'private fb'");
  check('G84', platform, "'platform'");
  check('G109 G114', platform, "'platform (node|bun)'");
  check('G110 G111 G112 G113', platform, "'platform (node|browser|edge|bun)'");
  const helpers = 'tree/l0/package-helpers/helpers.test.mjs';
  check('G57', helpers, "'resource'");
  check('G71', helpers, "'types all'");
  check('G77', helpers, "'refresh all'");
  check('G88', helpers, "'scheduler'");
  check('G89', helpers, "'shared all'");
  check('G90 G91', helpers, "'stores'");
  const compiler = 'tree/l0/compiler-tools/compiler.test.mjs';
  check('G43 G44', compiler, "'compiler plugin'");
  check('G46 G48', compiler, "'compiler helpers'");
  check('G87', compiler, "'compiler (entry|plugin)'");
  const cache = 'tree/l0/request-cache/request-cache.test.mjs';
  check('G8 G9 G32 G35 G170', cache, '');
  check('G34', cache, "'cache and use on client'");
  check('G26', cache, "'cache and use on server'");
  for (const [index, kind] of ['reducer', 'deferred', 'optimistic', 'context'].entries()) {
    check('G' + (index + 1), 'tree/l0/hook-dispatch/equality-conformance.test.mjs',
      "'equality trace " + kind + '|' + kind + " trace rejects'");
  }

  for (const [id, profiles] of Object.entries({
    G88: ['PostTask', 'NativeScheduler', 'MockControls'],
    G91: ['StoreAdapters', 'SelectorMemo'],
    G157: ['NativeSequence', 'NativeTransfer'],
  })) {
    const configs = lookup(id).filter(line => line.startsWith('Replay  pnpm check --only '));
    expect(configs.map(line => basename(line, '.cfg')).sort(), id).toEqual(profiles.sort());
  }
});

test('explain joins exact keys without merging owners, profiles or evidence runs', async () => {
  const store = lookup('0329#b1');
  const row = read('README.md').split('\n').findIndex(line => line.startsWith('- [0329 · ')) + 1;
  expect(store).toContainEqual(expect.stringMatching(`^README\\.md:${row} · LLP lines:`));
  expect(store).toEqual(lookup('SelectorStore#FreshSelection'));
  expect(store).toEqual(lookup('tree/l5/library-contracts/SelectorStore.tla#FreshSelection'));
  expect(store.join('\n')).toMatch(/R-163[\s\S]+SelectorStore\.alt\.cfg[\s\S]+SelectorStore\.cfg[\s\S]+Mutant/);
  expect(lookup('tree/l0/root-schedule/ScheduleBoundary.tla#SyncBlocksStart'))
    .toEqual(lookup('ScheduleBoundary#SyncBlocksStart'));
  const queue = lookup('UpdateQueue#screenMatchesReference').join('\n');
  expect(queue).toMatch(/0010#b1[\s\S]+0010#b2[\s\S]+baseline-bound-evidence[\s\S]+pin-refresh-bound-evidence/);
  expect(lookup('0162#b1')).toContain('Prose-only: no configured property');
  expect(lookup('FlightEntryTransportLive#NoPressureHandoffWithUnreadPrefix').join('\n'))
    .toMatch(/Unbound[\s\S]+Manual.*handoff.cfg[\s\S]+expected-violation NoPressureHandoffWithUnreadPrefix exit 12/);
  expect(lookup('DevToolsHookTrace#Replay').join('\n')).toContain('Trace template');
  const suites = key => lookup(key).filter(line => line.startsWith('Suite  '));
  expect(suites('0400#b1')).toEqual([]);
  expect(suites('0400#b2')).toEqual(['Suite  Source checkout only · pnpm check devtools']);
  expect(suites('0328#b18')).toEqual(['Suite  Source checkout only · pnpm check devtools-socket']);
  expect(suites('TraceBackendSession#Inspections')).toEqual(['Suite  Source checkout only · pnpm check devtools-backend']);
  expect(lookup('TraceRenderService#StableReads')).toContain('    Launcher  Source checkout only · pnpm flight render-service --mode production');
  expect(lookup('0300#b6')).toContain('    Launcher  Source checkout only · pnpm flight action-result --mode development -- release .');
  const help = spawnSync(process.execPath, ['scripts/check/run.mjs', '--help'], { encoding: 'utf8' });
  expect(help.status).toBe(0);
  const registered = /^Suites: (.+)\.$/m.exec(help.stdout)[1].split(', ');
  const addonCommands = registered.filter(name => name.startsWith('devtools') && name !== 'devtools-all')
    .map(name => 'Suite  Source checkout only · pnpm check ' + name);
  const discovered = new Set();
  for (const row of read('conformance/bound-table.tsv').split('\n')) {
    const [id, , configs] = row.split('\t');
    if (!configs?.includes('.trace.cfg')) continue;
    if (id.startsWith('tree/l4/flight-')) {
      expect(lookup(id), id).toContainEqual(expect.stringMatching(/^    Launcher  Source checkout only · pnpm flight /));
    }
    if (id.startsWith('tree/addons/devtools/')) {
      expect(suites(id), id).toHaveLength(1);
      discovered.add(suites(id)[0]);
    }
  }
  expect(discovered).toEqual(new Set(addonCommands));
  expect(lookup('action-result').join('\n')).toContain('Historical script  llp/0300-');
  expect(lookup('warning-replay')).toContain('Unbound: no direct LLP recipe');
  for (const key of ['0329#b0', 'SelectorStore#Fresh', 'action-result-extra']) expect(lookup(key)).toBeUndefined();
});

test('explain separates bare file and archive citations from commands', async () => {
  function cited(key, kind) {
    const entry = lookup(key).find(line => line.startsWith(kind + ' references'));
    const [file, spans] = entry.split('  ')[1].split(':');
    const lines = read(file).split('\n');
    return spans.split(', ').flatMap(span => {
      const [first, last = first] = span.split('–').map(Number);
      return lines.slice(first - 1, last);
    }).join('\n');
  }
  expect(cited('0102#b8', 'LLP file')).toContain('harness/flight/flight-stream-successor.mjs');
  expect(cited('0102#b8', 'LLP command')).toContain('pnpm exec sh scripts/model/controls/check-ordered-sequence.sh');
  const commitErrors = cited('0477#b1', 'LLP command');
  expect(commitErrors).toContain('react-tla check --only CommitErrors');
  expect(commitErrors).toContain('pnpm exec vitest run tree/l2/reconciler/commit-errors.test.mjs');
  expect(cited('0149#b14', 'Historical script').match(/Flight case: /g)).toHaveLength(4);
  expect(cited('0149#b14', 'LLP command')).not.toMatch(/check-flight-|publication-block\.sh/);
});

test('a focused control without manual configs leaves the LLP recipe as the fallback', async () => {
  const original = specs.read;
  const readFile = vi.spyOn(specs, 'read').mockImplementation(file => {
    if (!file.endsWith('/models/data/controls.json')) return original(file);
    const controls = JSON.parse(original(file));
    delete controls['scripts/model/controls/check-ordered-sequence.sh'];
    return JSON.stringify(controls);
  });
  try {
    const explain = await proofLookup();
    const result = explain('OrderedSequence#OrdinalPrefix');
    expect(result).toContain('    Recipe  see LLP Verification and completion');
    expect(result.some(line => line.includes('Recipe  Source checkout only'))).toBe(false);
    expect(explain('ScheduleReductionContract#LocalDiamond').join('\n'))
      .toContain('Run scripts/model/controls/check-schedule-reduction.sh with sh');
  } finally {
    readFile.mockRestore();
  }
});

test('installed lookup marks checkout paths in control summaries and ruling excerpts', () => {
  const path = 'scripts/model/controls/check-schedule-reduction.sh';
  const summary = '  Focused shell controls for LocalDiamond  gate, history, wrong-local  ';
  expect(lookup('ScheduleReductionContract#LocalDiamond')).toContain(summary + 'Source checkout only · ' + path);
  expect(workspaceLookup('ScheduleReductionContract#LocalDiamond')).toContain(summary + path);
  for (const [key, file] of [
    ['R-408', 'conformance/observations/store-seal/dom-witnesses.mjs'],
    ['R-101', 'conformance/flight/cases/object-streams/empty-owned-view.mjs'],
    ['R-357', 'test/consumer/consumer-observations.test.mjs'],
  ]) {
    expect(lookup(key).find(line => line.includes(file))).toContain('Source checkout only · ');
    expect(workspaceLookup(key).find(line => line.includes(file))).not.toContain('Source checkout only · ');
  }
});

test('explain follows the focused zero profiles to their own shell recipes', async () => {
  for (const [key, name, owner] of [
    ['OrderedSequence#OrdinalPrefix', 'ordered-sequence', '0102'],
    ['OrderedSequenceAdapter#AdapterGrants', 'ordered-sequence', '0102'],
    ['ScheduleReductionContract#LocalDiamond', 'schedule-reduction', '0105'],
  ]) {
    const result = workspaceLookup(key);
    const routes = result.filter(line => line.startsWith('    Launcher  '));
    expect(routes).toHaveLength(1);
    const [, command, location] = routes[0].trim().split('  ');
    expect(command).toBe(`pnpm exec sh scripts/model/controls/check-${name}.sh "$report_dir"`);
    const installed = lookup(key);
    expect(installed).toContain(`    Recipe  Source checkout only · ${location}  Run scripts/model/controls/check-${name}.sh with sh and a new report directory.`);
    expect(installed.some(line => line.includes('Launcher') && line.includes('.sh'))).toBe(false);
    expect(location.startsWith('llp/' + owner + '-')).toBe(true);
    const [file, line] = location.split(':');
    expect(read(file).split('\n')[line - 1]).toBe(command);
    expect(result).not.toContain('    Recipe  see LLP Verification and completion');
  }
});

const keyKinds = 'Accepted keys: coverage, coverage/group, gap ID, package name, React API, public module, Module#Operator, NNNN#bN, Module#Property or path/Module.tla#Property, R-NNN, rulings, ruling category, Flight case ID, full conformance check ID.';

test.each([
  ['usereducer', 'Unknown proof: usereducer\nDid you mean: useReducer?'],
  ['update-queue/no-such-fixture/release/production/mutation', 'Unknown proof: update-queue/no-such-fixture/release/production/mutation'],
  ['', 'Unknown proof: '],
  ['foo\nbar', 'Unknown proof: foo bar'],
])('both explain commands report the unknown key %j only on stderr', async (key, message) => {
  await Promise.all(['scripts/check/run.mjs', 'src/cli/react-tla.mjs'].map(command =>
    expect(runCli(process.execPath, [command, 'explain', key], { encoding: 'utf8' })).rejects.toMatchObject({
      code: 1, stdout: '', stderr: `${message}\n${keyKinds}\n`,
    })));
});

test.each([
  ['eager-after-yield', '0010#b4', ''],
  ['generated', '0010#b5', ' --strict'],
  ['retain-render-adjustments', '0010#b2', ''],
])('full update-queue ID for %s shows its owning proof', (token, rule, flags) => {
  const run = key => spawnSync(process.execPath, ['scripts/check/run.mjs', 'explain', key], { encoding: 'utf8' });
  const command = 'react-tla conformance --source release --mode production --host mutation --leaf update-queue';
  const check = `update-queue/${token}/release/production/mutation`;
  const replay = 'Run  ' + (flags ? 'Source checkout only · ' : '') + command + flags;
  expect(lookup(check)).toContain(replay);
  expect(run(check)).toMatchObject({
    status: 0, stderr: '', stdout: [`Conformance  update-queue · ${check}`, replay, ...workspaceLookup(rule), ''].join('\n'),
  });
}, 20_000);

test('full check IDs show the owning proof and bare fixture IDs still get hints', () => {
  const run = key => spawnSync(process.execPath, ['scripts/check/run.mjs', 'explain', key], { encoding: 'utf8' });
  const command = 'react-tla conformance --source release --mode production --host mutation --leaf update-queue';
  expect(run('eager-after-yield')).toMatchObject({
    status: 1, stdout: '', stderr: [
      'Unknown proof: eager-after-yield',
      "Conformance  update-queue · LLP 0010 · react-tla explain '0010#b4'",
      'Run  ' + command, keyKinds, '',
    ].join('\n'),
  });
  const flight = 'flight-wire/late-pipe-owed-item/main/production/mutation';
  expect(lookup(flight)).toEqual([
    `Conformance  flight-wire · ${flight}`,
    'Run  Source checkout only · react-tla conformance --source main --mode production --host mutation',
    ...lookup('0138#b6'),
  ]);
  for (const [fixture, rule] of [
    ['use-state-bailout', '0332#b1'],
    ['use-reducer-bailout', '0333#b1'],
    ['deferred-objectis', '0334#b1'],
    ['optimistic-passthrough', '0335#b1'],
    ['context-objectis', '0336#b1'],
  ]) {
    const id = `core-api/${fixture}/release/development/persistence`;
    expect(lookup(id)).toEqual([
      `Conformance  core-api · ${id}`,
      'Run  react-tla conformance --source release --mode development --host persistence --leaf core-api',
      ...lookup(rule),
    ]);
  }
  expect(lookup('unknown/release/production/mutation')).toBeUndefined();
  expect(lookup('dom-events/unowned/release/production/mutation')).toBeUndefined();
  expect(lookup('update-queue/release/production/mutation')).toBeUndefined();
  expect(lookup('context/generated/release/production/mutation')).toBeUndefined();
  expect(lookup('effects/eager-after-yield/release/production/mutation')).toBeUndefined();
  expect(lookup('empty-root/empty/release/production/mutation')).toBeUndefined();
  expect(lookup.unknownProof('empty')).toContain('Conformance  empty-root · LLP 0487');
  expect(lookup('retain-render-adjustments')).toBeUndefined();
  expect(lookup.unknownProof('retain-render-adjustments')).toContain("explain '0010#b2'");
  expect(lookup.unknownProof('happy-path')).toContain('Conformance  effects · LLP 0016');
  expect(lookup.unknownProof('happy-path')).toContain('Conformance  context · LLP 0018');
  expect(lookup.unknownProof('lifecycle')).toContain('Conformance  activity');
  expect(run('lifecycle')).toMatchObject({ status: 0, stdout: expect.stringContaining('Flight  lifecycle'), stderr: '' });
}, 20_000);

test('every committed conformance check ID resolves without a collision with another proof kind', async () => {
  const ids = new Set();
  for (const file of readdirSync('conformance/reports').filter(name => name.endsWith('.json'))) {
    for (const { id } of JSON.parse(read('conformance/reports/' + file)).checks) ids.add(id);
  }
  for (const reader of ['effect', 'store']) {
    for (const source of ['main', 'release']) {
      for (const mode of ['development', 'production']) {
        for (const host of ['mutation', 'persistence']) {
          const id = ['strict-mode', 'window-' + reader, source, mode, host].join('/');
          expect(ids.has(id), id).toBe(true);
          expect(lookup(id).join('\n')).toContain('LLP 0024#b5');
        }
      }
    }
  }
  for (const id of ids) expect(lookup(id)?.[0], id).toBe(`Conformance  ${id.split('/')[0]} · ${id}`);
});

test('explain accepts one exact key and rejects unknown keys and extra options', () => {
  const run = (...args) => spawnSync(process.execPath, ['scripts/check/run.mjs', 'explain', ...args], { encoding: 'utf8' });
  expect(run('pin-refresh')).toMatchObject({ status: 0, stdout: expect.stringContaining('llp/0327-'), stderr: '' });
  expect(run('unknown')).toMatchObject({ status: 1, stdout: '', stderr: `Unknown proof: unknown\n${keyKinds}\n` });
  for (const args of [[], ['0329#b1', '--list']]) {
    expect(run(...args)).toMatchObject({ status: 1, stdout: '', stderr: 'explain takes exactly one proof key.\n' });
  }
});

test('explain preserves both recorded histories for each repeated profile', async () => {
  const links = read('README.md').matchAll(/\]\(conformance\/([\w-]+-bound-evidence\.ndjson)\)/g);
  expect([...links].map(([, file]) => file)).toEqual(ledgers);
  expect(readdirSync('conformance').filter(name => name.endsWith('-bound-evidence.ndjson')).sort())
    .toEqual([...ledgers].sort());
  expect(lookup('0022#b1').join('\n')).toMatch(/f732f2ad70f3 at \d+, \d+.*bd1b10d8245d at \d+/);
  expect(lookup('0010#b1').join('\n')).toContain('f732f2ad70f3 at ');
  for (const [key, first, second] of [
    ['UpdateQueue#screenMatchesReference', 1562164, 2282298],
    ['UpdateQueueRefinement#RefinesPublicContract', 1562164, 2282298],
    ['UpdateQueueThreeClass#ThreeClassUpdates', 696538, 943180],
  ]) {
    const runs = lookup(key).filter(line => line.includes(' generated, '));
    expect(runs).toEqual([
      expect.stringContaining(first + ' distinct  conformance/baseline-bound-evidence.ndjson:'),
      expect.stringContaining(second + ' distinct  conformance/pin-refresh-bound-evidence.ndjson:'),
    ]);
  }
});

test('explain separates LLP evidence, archived names and direct Flight recipes', async () => {
  expect(lookup('0193#b1')).toContain('Cited  llp/0188-flight-dense-promise-alias.explainer.md#historical-source-replay');
  expect(lookup('0188#b1').join('\n')).toContain('d5a96215^ at ');
  const historical = lookup('action-result').join('\n');
  expect(historical).toContain('Flight  action-result  Source checkout only · conformance/flight/cases/replies/action-result.mjs');
  expect(historical).toContain('Source checkout only · pnpm flight --describe action-result');
  expect(historical).toContain('react-tla explain flight:action-result --walk');
  expect(workspaceLookup('action-result')).toContain('pnpm flight --describe action-result');
  expect(historical).toMatch(/9f29778a at .*f732f2ad70f3[\s\S]*Historical name matches only/);
  expect(historical).toMatch(/Recipe  llp\/0300-[\s\S]*Separate model runs for LLP 0300[\s\S]*FlightActionResult.cfg[\s\S]*Historical name matches only/);
  const archivedOnly = lookup('binary-retained-path').join('\n');
  expect(archivedOnly).toContain('Historical script  llp/0293-');
  expect(archivedOnly).not.toContain('Separate model runs');
  expect(lookup('flight/pin-refresh').join('\n')).toMatch(/Separate model runs for LLP 0138[\s\S]*Separate model runs for LLP 0327[\s\S]*R-157  conformance\/pin-refresh-bound-evidence/);
  for (const id of ['collection-row-boundary', 'cyclic-row-bound', 'ordinary-identity', 'scalar-record-return', 'warning-replay']) {
    expect(lookup(id).at(-1)).toBe('Unbound: no direct LLP recipe');
  }
});

test('commit errors disclose the separate caller, semantics and limits', () => {
  for (const file of ['tree/l0/error-boundaries/ErrorBoundaries.tla',
    'tree/l2/reconciler/ErrorBoundariesReconcilerComposition.tla']) {
    expect(checkPublicBoundary([file]).assumptions).toContain('ErrorBoundariesContract');
  }
  for (const key of ['ErrorBoundariesContract', 'EffectsContract', 'EffectsRefsContract',
    'ReconcilerContract', 'RenderCommitContract', 'CommitPhaseContract']) {
    const rows = lookup(key).filter(line => line.endsWith('reconciler/CommitErrors.cfg'));
    expect(rows, key).toEqual(['Internal profile  react-tla check --only l2/reconciler/CommitErrors.cfg']);
  }
  for (const key of ['Component', 'ErrorBoundary', 'ErrorBoundaries', 'ErrorBoundariesContract',
    'getDerivedStateFromError', 'componentDidCatch', 'componentDidUpdate', 'componentWillUnmount',
    'useEffect', 'useLayoutEffect', 'EffectsContract', 'CommitErrors', 'ErrorBoundariesReconcilerComposition']) {
    const result = lookup(key).join('\n');
    for (const text of ['nearest still-mounted boundary', 'synchronous recovery', 'unhandled error empties',
      'Failed setup skips', 'cleanup runs once', 'later cleanups continue', 'healthy keyed remount',
      'excludes multiple faults', 'returning callbacks', '--only CommitErrors', 'R-412 (UNDOCUMENTED)']) {
      expect(result, key).toContain(text);
    }
  }
});

test('explain supports API names, rulings, and Module#Operator (read-only, no new flags)', async () => {
  const run = (...args) => spawnSync(process.execPath, ['scripts/check/run.mjs', 'explain', ...args], { encoding: 'utf8' });

  // API name: useState maps to multiple rules of the same kind and prints them all.
  const useState = lookup('useState');
  expect(useState).toBeDefined();
  const useStateText = useState.join('\n');
  expect(useStateText).toContain('API  useState (Runtime exports)  tree/l5/api-coverage/react-api-coverage.md:');
  expect(useStateText).toContain('Ruling  R-168  llp/0332-usestate-bailout.explainer.md#r-168');
  expect(useStateText).toContain('Rules  0010#b1, 0010#b2, 0010#b3, 0010#b6, 0010#b7, 0010#b8, 0010#b9, 0332#b1, 0332#b2, 0332#b3, 0332#b4');
  for (const rule of ['LLP 0010#b1', 'LLP 0010#b2', 'LLP 0010#b3', 'LLP 0010#b6', 'LLP 0010#b7', 'LLP 0010#b8', 'LLP 0010#b9', 'LLP 0332#b1', 'LLP 0332#b2', 'LLP 0332#b3', 'LLP 0332#b4']) {
    expect(useStateText).toContain(rule);
  }
  expect(useStateText).toContain('Model  tree/l0/update-queue/UpdateQueue.tla#screenMatchesReference');
  expect(run('useState')).toMatchObject({ status: 0, stdout: workspaceLookup('useState').join('\n') + '\n', stderr: '' });

  // API appearing in multiple renderer tables (same kind) prints all rows without rejecting.
  const createRoot = lookup('createRoot').join('\n');
  expect(createRoot).toContain('API  createRoot (react-dom)');
  expect(createRoot).toContain('API  createRoot (react-dom/client)');
  expect(createRoot).toContain('Public contract  ReconcilerContract  public/contracts/ReconcilerContract.tla');
  expect(createRoot).toContain('Standard environment  RootEnvironment  public/environments/RootEnvironment.tla');
  expect(createRoot).toContain('Entries legend  tree/l5/api-coverage/renderer-api-coverage.md:3-9');
  expect(createRoot).toContain('LLP 0060#b1');

  // The summary counts distinct profiles across properties and repeated ledger runs.
  const reducerLines = lookup('useReducer');
  expect(reducerLines.slice(0, 8)).toEqual([
    'Summary  useReducer',
    '  Scope  Ordered client update replay and rebase. Object.is dispatch without an eager return, including NaN and signed zero, render-phase restart, initializer and dispatcher edges.',
    '  Public contract  UpdateQueueContract, UseReducerContract',
    '  Standard environment  UpdateQueueEnvironment, UpdateQueueClassSelection, HookObservationEnvironment',
    '  Evidence  14 rules · 10 rulings · 21 profiles checked at bounds',
    '  Run  react-tla check --only l0/hook-dispatch/UseReducerBailout.cfg',
    '  Gap  react-tla explain G1',
    '',
  ]);
  const useReducer = reducerLines.slice(8).join('\n');
  for (const name of ['UpdateQueuePublishAnyCheck', 'UpdateQueueReserveAnyCheck']) {
    expect(reducerLines).toContain(`  Profile  tree/l0/update-queue/${name}.cfg`);
    expect(reducerLines).toContain(`  Profile  tree/l0/update-queue/${name}.alt.cfg`);
  }
  expect(useReducer).toMatch(/^API  useReducer \(Runtime exports\)/);
  expect(useReducer).toContain('Public contract  UpdateQueueContract  public/contracts/UpdateQueueContract.tla  (export: @0no-co/react-tla/contracts/update-queue.tla)');
  expect(useReducer).toContain('Standard environment  UpdateQueueEnvironment  public/environments/UpdateQueueEnvironment.tla  (export: @0no-co/react-tla/environments/update-queue.tla)');
  expect(useReducer).toContain('Class-selection relation  UpdateQueueClassSelection  public/environments/UpdateQueueClassSelection.tla  (export: @0no-co/react-tla/environments/update-queue-class-selection.tla)');
  expect(useReducer).toContain('Entries legend  tree/l5/api-coverage/react-api-coverage.md:10-19');
  expect(useReducer).toContain('Non-DOCUMENTED provenance');
  expect(useReducer).toContain('Ruling  R-177');
  expect(useReducer.indexOf('Public contract')).toBeGreaterThan(useReducer.indexOf('Ruling  R-177'));
  expect(useReducer.indexOf('Public contract')).toBeLessThan(useReducer.indexOf('LLP 0010#b1'));
  expect(useReducer).toContain('Rules  0010#b1, 0010#b2, 0010#b3, 0010#b6, 0010#b7, 0010#b8, 0010#b9, 0333#b1, 0333#b2, 0333#b3, 0333#b4');

  expect(lookup('useActionState').slice(0, 7).join('\n')).toContain('ActionQueueCheck.cfg');
  expect(lookup('SuspenseContract#Wait').join('\n')).toContain('Internal relation');
  expect(lookup('TransitionsContract#Optimistic').join('\n')).toContain('TransitionsContract.tla:16');
  expect(lookup('key').join('\n')).toContain('LifetimeEnvironment!History');
  const optimistic = lookup('useOptimistic').join('\n');
  expect(optimistic).toContain('Rules  0021#b3, 0335#b1, 0335#b2, 0335#b3, 0335#b4');
  expect(optimistic).toContain('OptimisticPassthrough.tla#StableBaseFold');
  expect(optimistic).toContain('Ruling  R-178');

  // Rules 0020#b6, 0044#b7, and 0024#b4 are linked on their owning APIs.
  const suspense = lookup('Suspense').join('\n');
  expect(suspense).toContain('0020#b6');
  expect(suspense).toContain('0044#b7');
  expect(suspense).toContain('Standard environment  SuspenseEnvironment  public/environments/SuspenseEnvironment.tla  (export: @0no-co/react-tla/environments/suspense.tla)');
  expect(suspense).toContain('Standard environment  SuspenseTransitionsEnvironment  public/environments/SuspenseTransitionsEnvironment.tla  (export: @0no-co/react-tla/environments/suspense-transitions.tla)');

  for (const api of ['startTransition', 'useTransition']) {
    const text = lookup(api).join('\n');
    expect(text, api).toContain('0044#b7');
    expect(text, api).toContain('Public contract  SuspenseTransitionsContract  public/contracts/SuspenseTransitionsContract.tla');
    expect(text, api).toContain('Standard environment  SuspenseTransitionsEnvironment  public/environments/SuspenseTransitionsEnvironment.tla  (export: @0no-co/react-tla/environments/suspense-transitions.tla)');
  }

  const strictMode = lookup('StrictMode').join('\n');
  expect(strictMode).toContain('Rules  0024#b1, 0024#b2, 0024#b3, 0024#b4, 0024#b5, 0024#b6');
  expect(strictMode).toContain('LLP 0024#b4');

  const externalStore = lookup('useSyncExternalStore').join('\n');
  expect(externalStore).toContain('Public contract  ExternalStoreContract  public/contracts/ExternalStoreContract.tla  (export: @0no-co/react-tla/contracts/external-store.tla)');
  expect(externalStore).toContain('LLP 0024#b5');
  expect(externalStore).toContain('Standard environment  ExternalStoreEnvironment');
  expect(externalStore).toContain('public/environments/StoreBoundaryEnvironment.tla');
  expect(externalStore).toContain('Model and release replay  node node_modules/@0no-co/react-tla/examples/check-store-consumer.mjs');
  expect(externalStore).not.toMatch(/pnpm exec (node|react-tla) /);
  expect(externalStore).toContain('Run  react-tla check --only l0/external-store/StorePublication.cfg');
  expect(lookup('checkHookOrder').join('\n')).toContain('capture-fixtures.mjs release');
  expect(externalStore).toContain('Non-DOCUMENTED provenance');
  expect(externalStore).toContain('R-001 (UNDOCUMENTED)');
  expect(externalStore.indexOf('Public contract')).toBeLessThan(externalStore.indexOf('LLP 0019#b1'));

  for (const name of ['useEffect', 'useLayoutEffect']) {
    const effects = lookup(name).join('\n');
    expect(effects).toContain('0016#b5, 0040#b4');
    expect(effects).toContain('Public contract  RenderCommitContract  public/contracts/RenderCommitContract.tla');
  }
  expect(lookup('useMemo').join('\n')).toContain('Public contract  none (no mapped contract is a public library interface)');
  const labels = lookup('useDebugValue').join('\n');
  expect(labels).toContain('Rules  0400#b1, 0400#b2, 0400#b3');
  expect(labels).toContain('Ruling  R-200');
  expect(labels).toContain('DebugValue.tla#Forwarding');
  expect(labels).toContain('DebugLabels.tla#Labels');

  // Ruling ID: R-001
  const r001 = lookup('R-001');
  expect(r001).toBeDefined();
  const r001Text = r001.join('\n');
  expect(r001Text).toContain('Ruling  R-001  llp/0019-external-store.explainer.md:');
  expect(r001Text).toContain('Anchor  llp/0019-external-store.explainer.md#r-001');
  expect(r001Text).toContain('Category  UNDOCUMENTED  llp/0486-ruling-catalogue.explainer.md:');
  expect(r001Text).toContain('UNDOCUMENTED React behaviour.');
  expect(run('R-001')).toMatchObject({ status: 0, stdout: workspaceLookup('R-001').join('\n') + '\n', stderr: '' });

  expect(lookup('R-158').join('\n')).toContain('Category  REACT-BUG');
  const reducer = lookup('R-166').join('\n');
  expect(reducer).toContain('Anchor  llp/0010-update-queue.explainer.md#r-166');
  expect(reducer).toContain('Category  INTENDED');
  expect(reducer).toContain('useReducer');
  const fallback = lookup('R-167').join('\n');
  expect(fallback).toContain('Anchor  llp/0044-suspense-transitions.explainer.md#r-167');
  expect(fallback).toContain('Category  MODEL-CORRECTION');
  expect(fallback).toContain('SuspenseTransitionsEnvironment');

  for (const id of ['missing-rule', 'unknown-citation', 'unregistered-proof']) expect(lookup(id)).toBeUndefined();

  // Module#Operator: UpdateQueueContract#Publish (and full path)
  const publish = lookup('UpdateQueueContract#Publish');
  expect(publish).toBeDefined();
  expect(publish).toEqual(lookup('public/contracts/UpdateQueueContract.tla#Publish'));
  const publishText = publish.join('\n');
  expect(publishText).toContain('Operator  UpdateQueueContract#Publish  public/contracts/UpdateQueueContract.tla:53');
  expect(publishText).toContain('Signature  Publish(includedClasses, boundary, adjustments)');
  expect(publishText).toContain('Contract  public/contracts/UpdateQueueContract.tla  public/contract-catalogue.json');
  expect(publishText).toContain('Guide  llp/0331-contract-catalogue.guide.md:');
  expect(publishText).toContain('Public allow-list  src/contracts/public-contracts.mjs');
  expect(publishText).toContain('Export  @0no-co/react-tla/contracts/update-queue.tla');
  expect(publishText).toContain('Kind  safety · checked at bounds');
  expect(publishText).toContain('Operator source tag  COMMENTED  public/contracts/UpdateQueueContract.tla:52');
  expect(publishText).toContain('Contract source tag  DOCUMENTED  public/contract-catalogue.json');
  expect(publishText).toContain('Rule  0010#b3');
  expect(publishText).toContain('Bound ruling  R-127 (Checked bound)');
  expect(publishText).not.toMatch(/R-002|R-003/);
  const calculate = lookup('UpdateQueueContract#Calculate').join('\n');
  expect(calculate).toContain('Operator source tag  DERIVED  public/contracts/UpdateQueueContract.tla:38');
  expect(calculate).toContain('Ruling  R-003 (UNDOCUMENTED)');
  const acknowledge = lookup('UpdateQueueContract#AcknowledgeNoops').join('\n');
  expect(acknowledge).toContain('Ruling  R-002 (UNDOCUMENTED)');
  expect(acknowledge).toContain('Ruling  R-003 (UNDOCUMENTED)');
  for (const result of [publish, useState, r001, lookup('0010#b3'), lookup('UpdateQueue#screenMatchesReference')]) {
    expect(result.filter(line => line.includes('This project assigns source tags and ruling categories')))
      .toEqual([expect.stringContaining('independently of the React team (LLP 0486 B1, 0486#b1)')]);
  }
  expect(publishText).toContain('Premises  llp/0010-update-queue.explainer.md#model');
  expect(publishText).toContain('Non-guarantees  Cannot detect a consumer model that silently omits Calculate or AcknowledgeNoops');
  expect(publishText).toContain('Owning LLP  0010  llp/0010-update-queue.explainer.md');
  expect(run('UpdateQueueContract#Publish')).toMatchObject({ status: 0, stdout: workspaceLookup('UpdateQueueContract#Publish').join('\n') + '\n', stderr: '' });

  // Operator signatures and non-guarantees for SuspenseTransitionsContract#Frame and StrictModeContract#Allows
  const frameText = lookup('SuspenseTransitionsContract#Frame').join('\n');
  expect(frameText).toContain('Signature  Frame(view, identity, value, pending, input, base, optimistic, actionPending)');
  expect(frameText).toContain('Non-guarantees  Safety frame predicate only: places no liveness deadline on settling or completing a transition.');
  expect(frameText).toContain('Non-guarantees  Does not include an update queue or a joint scheduling contract with UpdateQueueContract: cross-contract state coupling is caller-owned.');

  const strictAllowsText = lookup('StrictModeContract#Allows').join('\n');
  expect(strictAllowsText).toContain('Signature  Allows(e)');
  expect(strictAllowsText).toContain('Non-guarantees  Covers the final store value at the second setup of a development Strict Mode mount');
  expect(strictAllowsText).toContain('Non-guarantees  Safety observation offer only: does not guarantee that a development StrictMode replay occurs or completes.');

  // Unlisted operators, non-public contract operators, wrong case, and prototype names remain unknown.
  for (const unknown of [
    'usestate',
    'r-001',
    'unknown-authority',
    'UpdateQueueContract#publish',
    'UpdateQueueContract#Through',
    'HostConfigContract#Call',
    'toString',
    'constructor',
  ]) {
    expect(lookup(unknown), unknown).toBeUndefined();
  }
  expect(run('UpdateQueueContract#Through')).toMatchObject({
    status: 1, stdout: '', stderr: `Unknown proof: UpdateQueueContract#Through\n${keyKinds}\n`,
  });
  // No new flags accepted.
  for (const args of [['--api', 'useState'], ['useState', '--json'], ['--operator', 'UpdateQueueContract#Publish']]) {
    expect(run(...args)).toMatchObject({ status: 1, stdout: '', stderr: 'explain takes exactly one proof key.\n' });
  }
}, 20_000);

test('explain resolves every audited module and relation, including properties that callers can use', async () => {
  const exports = new Set();
  for (const [name, [, operators]] of Object.entries({ ...contracts, ...environments })) {
    const summary = lookup(name);
    expect(summary).toContain('Admitted relations  ' + operators.join(', '));
    const exportPath = summary.find(line => line.startsWith('Export  ')).slice('Export  '.length);
    expect(lookup(exportPath), exportPath).toEqual(summary);
    exports.add(exportPath);
    if (Object.hasOwn(environments, name)) {
      expect(summary.join('\n'), name).toMatch(/(Example caller|Joint profile)  react-tla check --only /);
    }
    for (const op of operators) {
      const key = name + '#' + op;
      const result = lookup(key);
      expect(result[0], key).toMatch(/^Operator  /);
      expect(result).toContain('Export  ' + exportPath);
      const path = result[0].split('  ')[2].split(':')[0];
      expect(lookup(path + '#' + op), key).toEqual(result);
    }
  }
  const manifest = JSON.parse(read('package.json'));
  expect(exports).toEqual(new Set(Object.keys(manifest.exports)
    .filter(key => /^\.\/(contracts|environments)\//.test(key))
    .map(key => '@0no-co/react-tla' + key.slice(1))));
  expect(lookup('ContextContract#ReadsNearest').join('\n')).toContain('ContextContract.cfg');
});

test('explain rejects a key that matches more than one kind (checked property and listed relation)', async () => {
  const baseCatalogue = JSON.parse(read('public/contract-catalogue.json'));
  const collidingCatalogue = {
    ...baseCatalogue,
    contracts: baseCatalogue.contracts.map(entry =>
      entry.module === 'ExternalStoreContract'
        ? { ...entry, callableRelations: [...entry.callableRelations, 'PublicRead'] }
        : entry,
    ),
  };
  const lookup = await proofLookup({ catalogue: collidingCatalogue });

  expect(() => lookup('ExternalStoreContract#PublicRead'))
    .toThrow('Ambiguous proof key: ExternalStoreContract#PublicRead (matches property, operator)');
  expect(() => lookup('public/contracts/ExternalStoreContract.tla#PublicRead'))
    .toThrow('Ambiguous proof key: public/contracts/ExternalStoreContract.tla#PublicRead (matches property, operator)');

  expect(lookup.unknownProof('externalstorecontract#publicread')).not.toContain('ExternalStoreContract#PublicRead');
  expect(lookup.unknownProof('useReducr')).toContain('Did you mean: useReducer?');
  expect(lookup.unknownProof('unknown-authority')).not.toContain('UnknownAuthority');

  // Non-colliding keys of single kinds still succeed.
  expect(lookup('ExternalStoreContract#Reads')).toBeDefined();
  expect(lookup('ExternalStoreContract#PublicListen')).toBeDefined();
  expect(lookup('useState')).toBeDefined();
});

test('explain shows profile bounds, safety or progress, checked at bounds, source tag or untagged, and catalogue premises', async () => {
  const run = (...args) => spawnSync(process.execPath, ['scripts/check/run.mjs', 'explain', ...args], { encoding: 'utf8' });

  // 0010#b3: tagged property with profile constant MaxCalls and catalogue premises
  const b3 = lookup('0010#b3').join('\n');
  expect(b3).toContain('Kind  safety · checked at bounds');
  expect(b3).toContain('Source tag  COMMENTED');
  expect(b3).toContain('Bounds  MaxCalls = 5');
  expect(b3).toContain('Premises  llp/0010-update-queue.explainer.md#model');
  expect(b3).toContain('llp/0010-update-queue.explainer.md#r-008');
  expect(run('0010#b3')).toMatchObject({ status: 0, stdout: workspaceLookup('0010#b3').join('\n') + '\n', stderr: '' });

  // Property with no inline @source tag prints "untagged", plus profile constants and premises
  const untagged = lookup('0329#b1').join('\n');
  expect(untagged).toContain('Kind  safety · checked at bounds');
  expect(untagged).toContain('Source tag  untagged');
  expect(untagged).toContain('Bounds  Budget = 3; Values = {0, 1, 3}');
  expect(untagged).toContain('Bounds  Budget = 5; Values = {0, 1, 2, 3}');
  expect(untagged).toContain('Premises  llp/0019-external-store.explainer.md#model');
  expect(untagged).toContain('llp/0019-external-store.explainer.md#r-001');

  // Transitive contract dependency inherits catalogue premises
  const caller = lookup('0329#b3').join('\n');
  expect(caller).toContain('Source tag  untagged');
  expect(caller).toContain('Premises  llp/0019-external-store.explainer.md#model');
  expect(lookup('tree/l0/suspense/SuspenseEnvironmentCheck.tla#RevealRequiresReadyAndStableIdentity').join('\n'))
    .toContain('Premises  llp/0020-suspense.explainer.md#model');
  expect(lookup('tree/l0/update-queue/UpdateQueueEnvironmentCheck.tla#UrgentSharesSync').join('\n'))
    .toContain('Premises  llp/0010-update-queue.explainer.md#model');
  expect(lookup('tree/l2/reconciler/RootEnvironmentCheck.tla#CoherentAndRetiredNeverReused').join('\n'))
    .toContain('Premises  llp/0060-reconciler.explainer.md#boundary-contract');

  // Progress properties report "progress · checked at bounds" and catalogued contract properties fall back to contract-catalogue sourceTag
  const drains = lookup('ScheduleReductionContract#FixtureDrains').join('\n');
  expect(drains).toContain('Kind  progress · checked at bounds');
  expect(drains).toContain('Source tag  DERIVED (contract catalogue)');
  expect(drains).toContain('Bounds  MaxSites = 4; FanInBudget = 1; Fault = "none"');
  expect(drains).toContain('Premises  llp/0105-schedule-reduction.explainer.md#boundary-contract, llp/0105-schedule-reduction.explainer.md#model');
  expect(lookup('Reconciler#Starvation').join('\n')).toContain('Kind  progress · checked at bounds');
  expect(lookup('LanesSchedulerWorkLoop#Starve').join('\n')).toContain('Kind  progress · checked at bounds');

  // Contract-catalogue provenance fallback and hardcoded source bounds when .cfg has no CONSTANT line
  expect(lookup('StrictModeContract#PublicRender').join('\n')).toContain('Source tag  TESTED (contract catalogue)');
  expect(lookup('StrictMode').join('\n')).toContain('Source tag  TESTED (contract catalogue)');
  expect(lookup('ExternalStoreContract#PublicRead').join('\n')).toContain('Source tag  DOCUMENTED (contract catalogue)');
  expect(lookup('UpdateQueue#screenMatchesReference').join('\n'))
    .toContain('Bounds  ModelCallLimit = 4 (tree/l0/update-queue/updateQueue.ts)');
  expect(lookup('useReducer').join('\n'))
    .toContain('Bounds  ModelCallLimit = 4 (tree/l0/update-queue/updateQueue.ts)');
  expect(lookup('RootSchedule#OnePendingMicrotask').join('\n'))
    .toContain('Bounds  Limit == 6 (tree/l0/root-schedule/RootSchedule.tla)');

  // Contract operator with configured profiles includes its bounds, tag, and premises
  const req = lookup('ExternalStoreContract#Request').join('\n');
  expect(req).toContain('Kind  safety · checked at bounds');
  expect(req).toContain('Contract source tag  DOCUMENTED  public/contract-catalogue.json');
  expect(req).not.toContain('Operator source tag');
  expect(req).toContain('Premises  llp/0019-external-store.explainer.md#model');
  expect(req).toContain('Bounds  tree/l0/external-store/ExternalStoreContract.cfg');

  // Modules that are not catalogued contracts and do not import one must not inherit unrelated same-directory premises
  for (const [key, forbidden] of [
    ['FlightLongFieldsReturn#OwedProgram', ['llp/0093-flight-wire.explainer.md#']],
    ['ScheduleBoundary#SyncBlocksStart', ['llp/0012-scheduler.explainer.md#']],
    ['TraceDOMHydration#NeverAccepted', [
      'llp/0073-dom-mutation-host.explainer.md#',
      'llp/0074-dom-resources.explainer.md#',
      'llp/0075-dom-singletons.explainer.md#',
    ]],
  ]) {
    const out = lookup(key).join('\n');
    expect(out, key).not.toMatch(/^\s*Premises\b/m);
    for (const bad of forbidden) expect(out, `${key} should not include ${bad}`).not.toContain(bad);
  }
});

test('API and package summaries keep the boundaries of the checked profiles', async () => {
  const summary = key => lookup(key).join('\n');
  expect(summary('react-native-renderer')).toMatch(/Paper.*LLP 0486/);
  expect(summary('react')).toMatch(/core API map.*R-154.*R-346/);
  expect(summary('useId')).toContain('0433#b2, 0433#b3');
  expect(summary('useId')).toContain('pinned debug dispatcher');
  expect(summary('experimental_taintUniqueValue')).toContain('0411#b3');
  for (const [key, ids] of [
    ['startTransition', [215, 216, 217]],
    ['useActionState', [231, 232]],
    ['experimental_taintUniqueValue', [240, 241, 242]],
  ]) {
    for (const id of ids) expect(summary(key)).toContain('Ruling  R-' + id + '  llp/');
  }
  expect(summary('cache')).not.toContain('Ruling  R-217');
  expect(summary('G26')).toContain('before the callback runs');
  expect(summary('G36')).toContain('decodeAction rejects both IDs');
  for (const id of ['G3', 'G4']) expect(summary(id)).not.toContain('stays open');
});

test('lookup separates mounted identity and pin comparisons from similarly named proofs', async () => {
  const identity = lookup('key');
  expect(identity).toEqual(lookup('reconciliation'));
  expect(identity).toEqual(lookup('identity'));
  expect(identity.join('\n')).toMatch(/ChildLifetimeSuspense.cfg[\s\S]+G237 .*bare C[\s\S]+G251 .*retired work/);
  expect(lookup('Key').join('\n')).toContain('Static declaration');
  const comparison = lookup('pin-refresh').join('\n');
  expect(comparison).toMatch(/^React pin comparison .*19.3.1[\s\S]+R-157[\s\S]+R-210/);
  expect(comparison).not.toContain('pnpm flight');
  const flight = lookup('flight/pin-refresh').join('\n');
  expect(flight).toContain('react-tla compare-flight');
  expect(flight).not.toContain('pnpm flight --describe');
  for (const [api, module] of Object.entries({
    useLayoutEffect: 'DOMEntry', flushSync: 'DOMEntry', memo: 'MemoRows',
    useState: 'UseStateBailout', useReducer: 'UseReducerBailout',
    useOptimistic: 'OptimisticPassthrough', useDeferredValue: 'DeferredObjectIs',
  })) {
    expect(lookup(api).find(line => line.startsWith('  Run  ')), api).toContain('/' + module + '.cfg');
  }
  expect(lookup('Suspense')[1]).toContain('exclude keyed replacement');
  for (const key of ['0040#b4', '0040#b6', 'R-073', 'useEffect', 'RenderCommitContract#Passive']) {
    expect(lookup(key).join('\n'), key).toContain('--leaf render-commit');
  }
});

test('the example register matches the standalone audit and public modules stay connected', () => {
  const tree = resolve('tree');
  const modules = moduleIndex(tree);
  const graph = new Map([...modules.keys()].map(name => [name, new Set()]));
  const surface = new Set([...Object.keys(contracts), ...Object.keys(environments)]);
  const primary = new Set(configuredSpecs(tree).filter(s => !s.trace && !s.alternate).map(s => s.tla));
  const accepted = [];
  for (const [name, dirs] of modules) {
    const file = resolve(tree, dirs[0], name + '.tla');
    const imports = new Set(moduleImports(read(file)));
    for (const target of imports) {
      if (!graph.has(target)) continue;
      graph.get(name).add(target);
      graph.get(target).add(name);
    }
    if (!primary.has(file) || ![...imports].some(n => surface.has(n))) continue;
    let audit;
    try {
      audit = auditPublicBoundary([file]);
    } catch {
      continue;
    }
    accepted.push(`| ${name} | ${audit.notices.length} | ${audit.requiredPremises.length} |`);
  }
  // The registered click caller is generated in the installed package.
  const click = [...moduleImports(compositionProfile(['click']).source)].filter(name => graph.has(name));
  expect([...click].sort()).toEqual(['DOMDispatchContract', 'DOMEventPriorityContract']);
  for (const a of click) for (const b of click) if (a !== b) graph.get(a).add(b);
  const component = new Set(['MemoContract']);
  for (const name of component) for (const adjacent of graph.get(name)) component.add(adjacent);
  expect([...surface].filter(n => !component.has(n))).toEqual([]);
  const guide = read('llp/0481-model-links.guide.md');
  expect(guide.match(/^\| \w+ \| \d+ \| \d+ \|$/gm)).toEqual(accepted.sort());
  expect(lookup('ErrorBoundariesContract').join('\n')).toContain(
    'Internal profile  react-tla check --only l2/projection-kernel/FirstPublication.cfg');
  const row = lookup('CacheObservations#DefaultMemoAgreement').find(line => line.startsWith('  Imports  '));
  expect(row).toContain('CacheObservationEnvironment.tla');
  expect(row).toContain('MemoContract.tla');
});
