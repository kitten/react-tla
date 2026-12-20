import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { endpoints, pairRegister } from '../composition/composition-register.mjs';
import { contracts } from '../contracts/public-contracts.mjs';
import { configuredSpecs, filesUnder, read } from '../checker/specs.mjs';
import { loadLLPs } from './verification/llps.mjs';
import { checkPairing } from './verification/pairing.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const inventory = 'llp/composition/pairs.tsv';
const ledger = 'conformance/composition-bound-evidence.ndjson';

export function compositionInputs() {
  const rulings = new Map();
  const docs = loadLLPs(root, rulings);
  const matrix = read(join(root, inventory)).trimEnd().split('\n').slice(1).map(line => line.split('\t'));
  const evidence = [ledger, 'conformance/projection-kernel-bound-evidence.ndjson']
    .flatMap(file => read(join(root, file)).trimEnd().split('\n').map(line => JSON.parse(line)));
  const blocks = [...docs.get('0476').text.matchAll(/^```json\n([\s\S]*?)\n```$/gm)];
  assert.equal(blocks.length, 1, 'Expected one composition register');
  const register = JSON.parse(blocks[0][1]);
  const reused = new Set(register.reuse.map(entry => entry.path));
  const profiles = configuredSpecs(join(root, 'tree'), filesUnder(join(root, 'tree/l2'))
    .filter(file => relative(root, file).startsWith('tree/l2/composition-') ||
      relative(root, file).startsWith('tree/l2/projection-kernel/') ||
      reused.has(relative(root, file).replace(/(?:\.alt)?\.cfg$/, '.tla'))));
  for (const line of read(join(root, 'conformance/library-contracts-bound-evidence.ndjson')).trimEnd().split('\n')) {
    const record = JSON.parse(line);
    if (reused.has(record.cfg.replace(/(?:\.alt)?\.cfg$/, '.tla'))) evidence.push(record);
  }
  return { docs, rulings, matrix, evidence, profiles, register };
}

function companionAssignments(text, names, register) {
  const assignments = new Map();
  const row = /^\| (\w+#\w+) \| (\w+Contract) \| ([A-Z ]+) \| (.+) \|$/gm;
  for (const [, key, endpoint, pairs] of text.matchAll(row)) {
    for (const pair of pairs.split(' ')) {
      assert([...pair].some(letter => names.get(letter) === endpoint), 'Wrong companion endpoint ' + pair);
      const keys = assignments.get(pair) ?? [];
      assert(!keys.includes(key), 'Repeated companion ' + pair + ' ' + key);
      keys.push(key);
      assignments.set(pair, keys);
    }
  }
  assert(assignments.size, 'Missing companion table');
  const expected = Object.fromEntries([...assignments].map(([pair, keys]) => [pair, keys.sort().join(' ')]));
  assert.deepEqual(register.companions, expected, 'Companion property assignment drift');
  return assignments;
}

// LLP 0468 fixes the endpoint order and the four projections into LLP 0480.
function checkProjection(row, detail) {
  const [pair, , , kind, shared, writers] = row;
  const none = '–';
  const matches = (label, bound, owner) =>
    detail.endsWith(' under ' + label + '.') && row[12] === bound && writers === owner;
  const separate = kind === 'D' && shared === none && writers === none && row[12] === none &&
    detail.startsWith('Separate ');
  const common = shared === 'frame' && (
    (kind === 'R' && matches('host observation', 'F', none)) ||
    (kind === 'W' && [...pair].some(port => matches('single-writer installation', 'F', 'frame=' + port))) ||
    (kind === 'W' && matches('atomic dual installation', 'P', 'frame=' + pair))
  );
  assert(separate || common, 'Invalid projection for ' + pair);
}

export function checkComposition({ docs, rulings, matrix, profiles, register, evidence }) {
  const ports = endpoints(docs.get('0459').text, docs.get('0476').text);
  const names = new Map([...ports].filter(([key]) => key.length === 1)
    .map(([key, port]) => [key, port.module]));
  const catalogue = Object.keys(contracts);
  assert.deepEqual([...ports.values()].map(port => port.module).sort(), catalogue.sort(), 'Contract key drift');
  const pairs = pairRegister(ports, matrix, register);
  assert.equal(pairs.size, catalogue.length * (catalogue.length - 1) / 2, 'Pair count drift');
  for (const row of pairs.values()) {
    assert(row.dependencies.length === 2 && row.dependencies.every(value => value.trim()), 'Missing direction ' + row.id);
    assert(row.bounds.length === 2 && row.bounds.every(value => value.trim()), 'Missing bounds ' + row.id);
    assert.equal(row.id.includes('+'), row.method === 'unresolved', 'Disposition drift ' + row.id);
  }
  const expected = new Set();
  for (const a of names.keys()) for (const b of names.keys()) if (a < b) expected.add(a + b);
  const pilots = new Map();
  for (const [id, a, b, ...fields] of matrix) {
    assert(expected.delete(id), 'Unknown or repeated assessment pair ' + id);
    assert.equal(names.get(id[0]), a + 'Contract', id);
    assert.equal(names.get(id[1]), b + 'Contract', id);
    assert(fields.length === 13 && fields.every(Boolean), 'Incomplete matrix row ' + id);
    pilots.set(id, fields[10]);
  }
  assert(!expected.size, 'Missing assessment pairs ' + [...expected]);
  const checked = new Map();
  for (const row of evidence) {
    assert(!checked.has(row.cfg) && row.status === 0 && row.verdict === 'pass' &&
      (!row.cfg.startsWith('tree/l2/composition-') || row.ruling === 'R-398') &&
      (!row.cfg.startsWith('tree/l2/projection-kernel/') ||
        row.ruling === (row.cfg.includes('/FirstPublication.') ? 'R-417' : 'R-416')) &&
      Number.isSafeInteger(row.distinct) && row.distinct > 1 && Number.isSafeInteger(row.generated) &&
      row.generated >= row.distinct, 'Invalid composition evidence ' + row.cfg);
    checked.set(row.cfg, row);
  }
  const targets = new Map();
  for (const spec of profiles) {
    const cfg = relative(root, spec.cfg);
    assert(checked.has(cfg) && !spec.trace && spec.properties.size, 'Missing composition evidence ' + cfg);
    const module = basename(spec.tla, '.tla');
    for (const property of spec.properties.keys()) {
      const key = module + '#' + property;
      const target = relative(root, spec.tla) + '#' + property;
      const entry = targets.get(key) ?? { target, profiles: new Set() };
      assert.equal(entry.target, target, 'Ambiguous model ' + module);
      entry.profiles.add(spec.alternate ? 'alternate' : 'primary');
      targets.set(key, entry);
    }
  }
  assert.equal(checked.size, profiles.length, 'Stale composition evidence');
  assert(rulings.has('R-398') && targets.size, 'Missing composition checks or ruling');
  for (const [key, entry] of targets) assert.equal(entry.profiles.size, 2, 'Unpaired profile ' + key);

  const projections = new Map(matrix.map(row => [row[0], row]));
  assert(rulings.has('R-416'), 'Missing projection ruling');
  assert(rulings.has('R-417'), 'Missing first publication ruling');
  const kernel = ['0480', '0468'].flatMap(id => [...docs.get(id).rules.values()].flatMap(rule => rule.targets));
  assert(kernel.length, 'Missing projection rules');
  for (const ref of kernel) {
    const key = basename(ref).replace('.tla#', '#');
    assert.equal(targets.get(key)?.target, ref, 'Unchecked projection ' + ref);
  }

  const open = new Map();
  for (const { pair, citation } of register.allow) {
    const record = rulings.get(citation)?.section;
    assert(!open.has(pair) && record?.includes('<!-- composition-exception ' + pair + ' -->'),
      'Invalid allowance ' + pair + ' under ' + citation);
    open.set(pair, citation);
  }
  const borrowed = new Map();
  for (const { pair, path, owner, rule } of register.reuse) {
    assert(!borrowed.has(pair), 'Repeated reuse ' + pair);
    const checks = docs.get(owner).rules;
    const refs = checks.get(rule)?.targets.filter(ref => ref.startsWith(path + '#')) ?? [];
    assert(refs.length, 'Unpaired reuse ' + pair);
    borrowed.set(pair, new Set(refs));
  }
  const companions = companionAssignments(docs.get('0476').text, names, register);
  const rows = new Map();
  const properties = {};
  for (const [number, { text, rules, file }] of docs) {
    if (!/^04\d\d-composition-/.test(basename(file)) || number === '0459') continue;
    const local = new Set([...rules.values()].flatMap(rule => rule.targets));
    for (const [, pair, method, detail] of text.matchAll(/^\| ([A-Z]{2}) \| (argument|joint|remaining) \| (.+) \|$/gm)) {
      assert(pilots.has(pair) && !rows.has(pair) && detail.trim(), 'Invalid or duplicate discharge ' + pair);
      const pilot = pilots.get(pair);
      assert(pilot === '–' || basename(file).includes('-composition-' + pilot + '.'), 'Wrong pilot ' + pair);
      if (method === 'argument' && number === '0468') checkProjection(projections.get(pair), detail);
      if (method === 'joint') {
        const refs = [...detail.matchAll(/\b([A-Z]\w*)(?:\.tla)?#(\w+)\b/g)];
        assert(refs.length, 'Missing joint property ' + pair);
        const modules = new Set(refs.map(([, module]) => module));
        const bare = new Set(detail.match(/(?<![#!])\b\w+\b/g));
        for (const key of targets.keys()) {
          const [module, property] = key.split('#');
          assert(!modules.has(module) || !bare.has(property), 'Unqualified joint property ' + pair + ' ' + key);
        }
        const direct = new Set(refs.map(([, module, property]) => module + '#' + property));
        const allowed = borrowed.get(pair) ?? local;
        properties[pair] = [...direct].sort().join(' ');
        for (const key of direct) {
          assert(allowed.has(targets.get(key)?.target), 'Unverified joint reference ' + pair + ' ' + key);
        }
        for (const key of companions.get(pair) ?? []) {
          assert(modules.has(key.split('#')[0]) && !direct.has(key),
            'Invalid companion caller or repeated direct property ' + pair + ' ' + key);
          assert(allowed.has(targets.get(key)?.target),
            'Unverified companion ' + pair + ' ' + key);
        }
        companions.delete(pair);
        borrowed.delete(pair);
      }
      if (method === 'remaining') {
        assert(open.has(pair) && detail.match(/\bR-\d+\b/g)?.includes(open.get(pair)), 'Unruled pair ' + pair);
        open.delete(pair);
      }
      rows.set(pair, { number, method });
    }
  }
  assert(!companions.size, 'Companion without a joint row ' + [...companions.keys()]);
  assert(!borrowed.size, 'Stale reuse ' + [...borrowed.keys()]);
  assert(!open.size, 'Stale allowances ' + [...open.keys()]);
  assert.deepEqual(properties, register.properties, 'Joint property assignment drift');
  const counts = { argument: 0, joint: 0, remaining: 0 };
  for (const [number, groups] of Object.entries(register.families)) {
    for (const [method, pairs] of Object.entries(groups)) {
      assert(Object.hasOwn(counts, method), 'Unknown disposition ' + method);
      for (const pair of pairs.split(' ')) {
        assert(pilots.delete(pair), 'Unknown or repeated assignment ' + pair);
        assert.deepEqual(rows.get(pair), { number, method }, 'Missing or changed discharge ' + pair);
        counts[method]++;
      }
    }
  }
  const witness = profiles.find(spec => spec.name === 'FirstPublication');
  const choices = read(witness.source).match(/^Pairs == \{([\s\S]*?)^\}/m)?.[1] ?? '';
  const edges = [...choices.matchAll(/\{"([A-Z])","([A-Z])"\}/g)].map(([, a, b]) => a + b);
  const expectedEdges = register.families['0468'].argument.split(' ').filter(id => projections.get(id)?.[4] === 'frame');
  assert.deepEqual(edges.sort(), expectedEdges.sort(), 'First publication pair drift');

  assert(!pilots.size, 'Missing assignments ' + [...pilots.keys()]);
  return { ...counts, unresolved: pairs.size - matrix.length };
}

export function checkControls(runs, required) {
  const actual = runs.filter(run => run.kind === 'mutant')
    .map(({ key, cfg, property }) => [key, cfg, property].join('\t')).sort();
  assert(required.length && new Set(required).size === required.length, 'Empty or duplicate control');
  assert.deepEqual(actual, required, 'Composition control drift');
  return actual.length;
}

export function runCompositionGate() {
  const { errors } = checkPairing(root);
  assert(!errors.length, errors.join('\n'));
  const inputs = compositionInputs();
  const counts = checkComposition(inputs);
  const table = new Map(read(join(root, 'conformance/bound-table.tsv')).trimEnd().split('\n')
    .map(line => line.split('\t')).map(([key, , , passing]) => [key, passing.split(', ')]));
  for (const { tla, cfg, properties } of inputs.profiles) {
    for (const property of properties.keys()) {
      const key = relative(root, tla) + '#' + property;
      assert(table.get(key)?.includes(relative(root, cfg)), 'Unrecorded bound for ' + key);
    }
  }
  const temp = mkdtempSync(join(tmpdir(), 'react-tla-composition-'));
  try {
    const path = join(temp, 'timings.json');
    const selectors = inputs.profiles.flatMap(spec => ['--only', spec.name]);
    execFileSync(process.execPath, ['src/cli/model-check.mjs', '--jobs', '6', '--workers', '1',
      '--timings-json', path, ...selectors], { cwd: root, stdio: ['ignore', 2, 2] });
    const runs = JSON.parse(read(path));
    const controls = checkControls(runs, read(join(root, 'llp/composition/controls.tsv')).trimEnd().split('\n').slice(1));
    const models = runs.filter(run => run.kind === 'model');
    assert.equal(models.length, inputs.evidence.length);
    for (const { cfg, distinct, generated } of inputs.evidence) {
      const run = models.find(item => 'tree/' + item.key === cfg);
      assert(run?.status === 0 && run.distinct === distinct && run.generated === generated,
        'Composition exploration drift ' + cfg);
    }
    return { ...counts, profiles: models.length, controls };
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}
