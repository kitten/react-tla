import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadLLPs} from '../../../src/reference/verification/llps.mjs';
import {captureSurface} from './capture-surface.mjs';
import {surface, verifySurface} from './surface.mjs';
import {inventory} from './inventory.mjs';
import {packageInventory} from './package-inventory.mjs';
import {rendererInventory} from './renderer-inventory.mjs';

const root = new URL('../../../', import.meta.url);
const read = file => readFileSync(new URL(file, root), 'utf8');
const inventoryFile = 'tree/l5/api-coverage/react-api-exports.json';
const tableFile = 'tree/l5/api-coverage/react-api-coverage.md';
const modes = {
  I: 'index', C: 'clientSource', F: 'fallbackDevelopmentSource',
  D: 'development', P: 'production', SD: 'serverDevelopment', SP: 'serverProduction',
  TD: 'stableDevelopmentSource', TP: 'stableProductionSource', S: 'serverSource',
  FB: 'fbSource', FS: 'fbServerSource',
};
const buildForks = {
  development: 'clientDevelopmentSource',
  production: 'clientProductionSource',
  serverDevelopment: 'experimentalServerDevelopmentSource',
  serverProduction: 'experimentalServerProductionSource',
};
const rendererRules = {
  'DOM events': ['0306', '0307', '0308', '0309', '0310'],
  'Fabric events': ['0304', '0305'],
};

function checkCoverageEvidence({name, refs, scope, ruling, llps, rulings}) {
  assert.ok(scope, `Missing scope for ${name}`);
  const rules = refs === '—' ? [] : refs.split(' ');
  if (ruling !== '—') {
    for (const link of ruling.split(', ')) {
      const id = /^\[(R-\d+)\]/.exec(link)?.[1];
      const owner = rulings.get(id);
      assert.ok(owner, `Unknown ruling for ${name}: ${link}`);
      const path = relative(fileURLToPath(new URL('tree/l5/api-coverage/', root)), owner.file);
      assert.equal(link, `[${id}](${path}#${id.toLowerCase()})`, `Unknown ruling for ${name}`);
    }
  } else assert.ok(rules.length, `No checked rule or ruling for ${name}`);
  for (const rule of rules) {
    const [, id, anchor] = /^(\d{4})#(b[1-9]\d*)$/.exec(rule) ?? [];
    const modules = llps.get(id)?.rules.get(anchor)?.targets;
    assert.ok(modules, `Unknown LLP rule ${rule} for ${name}`);
    assert.ok(modules.length, `No TLA property for ${rule} (${name})`);
    for (const module of modules) {
      const [file, property] = module.split('#');
      assert.ok(existsSync(new URL(file, root)), `Missing ${file} for ${rule}`);
      assert.match(read(file), new RegExp(`^\\s*${property}\\b.*==`, 'm'));
    }
  }
  return rules;
}

function checkRendererTables(llps, rulings) {
  const pinned = rendererInventory();
  const expected = JSON.parse(read('tree/l5/api-coverage/renderer-api-exports.json'));
  if (existsSync(new URL('.react/fizz-platforms.sha', root))) {
    assert.equal(read('.react/fizz-platforms.sha').trim(), expected.pin, 'Stale Fizz platform build');
    // The optional bundles make these previously unavailable npm wrappers loadable.
    // Compare against the committed source names in each mode.
    const server = expected['react-dom/server'];
    for (const [entry, modes] of Object.entries(server.commonJS)) {
      const target = entry.split('.')[1] ?? 'node';
      for (const mode of Object.keys(modes)) modes[mode] = server.wrappers[target];
    }
    for (const target of ['browser', 'edge']) {
      const entry = expected.adjacentEntries['react-dom/static.' + target];
      for (const mode of Object.keys(entry.built)) entry.built[mode] = entry.source;
    }
  }
  assert.deepEqual(pinned, expected, 'Renderer export inventory drifted');
  const dom = pinned['react-dom'];
  const server = pinned['react-dom/server'];
  const reconciler = pinned['react-reconciler'];
  assert.deepEqual(reconciler.commonJS.production.entry, reconciler.commonJS.development.entry);
  const variants = {
    'react-dom': {OSS: dom.source, FB: dom.fbSource, 'FB-modern': dom.fbModernSource, RSC: dom.serverSource},
    'react-dom/client': {OSS: pinned['react-dom/client'].source},
    'react-dom/server': {Node: server.wrappers.node, Browser: server.wrappers.browser,
      Edge: server.wrappers.edge, Bun: server.wrappers.bun},
    'react-reconciler': {Factory: ['CommonJS factory', ...reconciler.commonJS.development.entry],
      Interface: reconciler.source},
  };
  const pending = new Map(Object.entries(variants).map(([pkg, entries]) => {
    const exports = new Map();
    for (const [entry, names] of Object.entries(entries)) {
      for (const name of names) {
        if (!exports.has(name)) exports.set(name, []);
        exports.get(name).push(entry);
      }
    }
    return [pkg, exports];
  }));
  const counts = Object.fromEntries([...pending].map(([pkg, names]) => [pkg, names.size]));
  let current;
  const sections = new Set();
  for (const line of read('tree/l5/api-coverage/renderer-api-coverage.md').split('\n')) {
    if (line.startsWith('## ')) {
      const pkg = line.slice(3);
      assert.ok(pending.has(pkg) && !sections.has(pkg), `Unknown or duplicate renderer section ${pkg}`);
      current = pending.get(pkg);
      sections.add(pkg);
    } else if (line.startsWith('| `')) {
      const fields = line.split('|').slice(1, -1).map(field => field.trim());
      assert.equal(fields.length, 5, `Malformed renderer row: ${line}`);
      const [label, entries, refs, scope, ruling] = fields;
      const name = /^`([^`]+)`$/.exec(label)?.[1];
      assert.ok(current?.has(name), `Unknown or duplicate renderer export ${label}`);
      assert.deepEqual(entries.split(', '), current.get(name), `Incorrect entries for ${name}`);
      current.delete(name);
      checkCoverageEvidence({name, refs, scope, ruling, llps, rulings});
    }
  }
  for (const [pkg, names] of pending) {
    assert.equal(names.size, 0, `Missing renderer rows for ${pkg}: ${[...names.keys()].join(', ')}`);
  }
  return counts;
}

function checkPackageTable(llps, rulings) {
  const pinned = packageInventory();
  assert.deepEqual(pinned, JSON.parse(read('tree/l5/api-coverage/react-package-inventory.json')),
    'Pinned React package inventory drifted');
  const pending = new Set(pinned.packages.map(pkg => pkg.name));
  for (const line of read('tree/l5/api-coverage/react-package-coverage.md').split('\n')) {
    if (!line.startsWith('| `')) continue;
    const [label, source, disposition, ...extra] = line.split('|').slice(1, -1).map(field => field.trim());
    const name = /^`([^`]+)`$/.exec(label)?.[1];
    assert.ok(pending.delete(name), `Unknown or duplicate package: ${label}`);
    assert.ok(source && disposition && !extra.length, `Malformed package row: ${name}`);
    const refs = [...disposition.matchAll(/\b(R-\d{3}|LLP 0486)\b/g)].map(match => match[1]);
    for (const ref of refs) {
      assert.ok(rulings.has(ref) || ref === 'LLP 0486',
        `Unknown package disposition: ${name} ${ref}`);
    }
    for (const [, rule] of disposition.matchAll(/\b(0\d{3})\b/g)) {
      assert.ok(llps.has(rule), `Unknown LLP in package disposition: ${name} ${rule}`);
    }
    assert.ok(refs.length, `Missing ruling or scope reference for package: ${name}`);
  }
  assert.deepEqual([...pending], [], 'Missing package coverage rows');
  return {packages: pinned.packages.length,
    rollupEntries: pinned.packages.reduce((sum, pkg) => sum + pkg.rollupEntries.length, 0)};
}

export function checkApiCoverage() {
  verifySurface();
  assert.deepEqual(captureSurface(), surface, 'Qualified source and release API snapshot drifted');
  const observed = inventory();
  for (const [build, fork] of Object.entries(buildForks)) {
    assert.deepEqual(observed[build], observed[fork], `Pinned ${build} exports differ from ${fork}`);
  }
  assert.deepEqual(observed, JSON.parse(read(inventoryFile)), 'Pinned React export inventory drifted');
  const expected = new Map();
  for (const [mode, key] of Object.entries(modes)) {
    for (const name of observed[key]) {
      if (!expected.has(name)) expected.set(name, []);
      expected.get(name).push(mode);
    }
  }
  const runtime = expected.size;
  for (const name of observed.flowTypes) {
    assert.ok(!expected.has(name), `Type/value collision for ${name}`);
    expected.set(name, ['Flow']);
  }
  for (const name of Object.keys(rendererRules)) expected.set(name, ['Renderer']);
  const rulings = new Map();
  const llps = loadLLPs(fileURLToPath(root), rulings);
  const table = read(tableFile);
  let withRules = 0;
  let withRulings = 0;
  for (const line of table.split('\n').filter(line => line.startsWith('| `'))) {
    const fields = line.split('|').slice(1, -1).map(field => field.trim());
    assert.equal(fields.length, 5, `Malformed coverage row: ${line}`);
    const [label, entries, refs, scope, ruling] = fields;
    const name = /^`([^`]+)`$/.exec(label)?.[1];
    assert.ok(expected.has(name), `Unknown or duplicate API coverage row: ${label}`);
    assert.deepEqual(entries.split(', '), expected.get(name), `Incorrect entries for ${name}`);
    expected.delete(name);
    const rules = checkCoverageEvidence({name, refs, scope, ruling, llps, rulings});
    if (rules.length) withRules++;
    if (ruling !== '—') withRulings++;
    if (Object.hasOwn(rendererRules, name)) {
      assert.deepEqual([...new Set(rules.map(rule => rule.slice(0, 4)))].sort(), rendererRules[name]);
    }
  }
  assert.equal(expected.size, 0, `Missing API coverage rows: ${[...expected.keys()].join(', ')}`);
  return {runtime, indexRuntime: observed.index.length, flowTypes: observed.flowTypes.length,
    renderers: Object.keys(rendererRules).length, withRules, withRulings,
    rendererApiRows: checkRendererTables(llps, rulings), packageRows: checkPackageTable(llps, rulings)};
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  console.log(JSON.stringify(checkApiCoverage()));
}
