import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {loadLLPs, tlaRef} from '../../../scripts/llps.mjs';
import {inventory} from './inventory.mjs';
import {rendererInventory} from './renderer-inventory.mjs';

const root = new URL('../../../', import.meta.url);
const read = file => readFileSync(new URL(file, root), 'utf8');
const inventoryFile = 'docs/support/react-api-exports.json';
const tableFile = 'docs/support/react-api-coverage.md';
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
    const match = /^\[(R-\d+)\]\(rulings\.md#(r-\d+)\)$/.exec(ruling);
    assert.ok(match && rulings.has(match[1]) && match[1].toLowerCase() === match[2], `Unknown ruling for ${name}`);
  } else assert.ok(rules.length, `No checked rule or ruling for ${name}`);
  for (const rule of rules) {
    const [, id, anchor] = /^(\d{4})#(b[1-9]\d*)$/.exec(rule) ?? [];
    const evidence = llps.get(id)?.rules.get(anchor)?.join('\n');
    assert.ok(evidence, `Unknown LLP rule ${rule} for ${name}`);
    const modules = [...evidence.matchAll(tlaRef)].map(match => match[1]);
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
  assert.deepEqual(pinned, JSON.parse(read('docs/support/renderer-api-exports.json')), 'Renderer export inventory drifted');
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
  for (const line of read('docs/support/renderer-api-coverage.md').split('\n')) {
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

export function checkApiCoverage() {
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
  const llps = loadLLPs(fileURLToPath(root));
  const rulings = new Set([...read('docs/support/rulings.md').matchAll(/^## (R-\d+)\b/gm)].map(match => match[1]));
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
    rendererApiRows: checkRendererTables(llps, rulings)};
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  console.log(JSON.stringify(checkApiCoverage()));
}
