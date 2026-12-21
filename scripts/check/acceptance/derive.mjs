import { createHash } from 'node:crypto';
import { basename, relative, resolve } from 'node:path';
import { auditPublicBoundary, contracts, environments } from '../../../src/contracts/public-contracts.mjs';
import { configuredSpecs, filesUnder, isManualConfig, moduleIndex, moduleImports } from '../../../src/checker/specs.mjs';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { flightCitations } from '../../../kit/reporting/flight-wire-findings.mjs';
import { evaluateGate } from '../../../kit/reporting/allowed.mjs';
import { summarizeReport } from '../../../kit/reporting/report.mjs';
import { listRulings } from '../../../src/reference/lookup/explain.mjs';
import { loadLLPs } from '../../../src/reference/verification/llps.mjs';
import { checkBounds } from '../../../src/reference/verification/check-bounds.mjs';
import { consumerTable } from '../../data/consumer-table.mjs';

const root = new URL('../../../', import.meta.url);
const read = name => readFileSync(new URL(name, root), 'utf8');
const json = name => JSON.parse(read(name));

export function allowanceMirror(text) {
  const rows = JSON.parse(text);
  for (const id of Object.values(flightCitations)) {
    assert.equal(rows.filter(row => row.citation === id).length, 1, 'Invalid citation multiplicity for ' + id);
  }
  return text;
}

// Object field order does not affect a witness. Array order, all witness
// contents, statuses and rulings do. Never derive this anchor on refresh.
export function queueDigest(rows) {
  const normalized = JSON.stringify(rows, (_, value) =>
    value && typeof value === 'object' && !Array.isArray(value)
      ? Object.fromEntries(Object.keys(value).sort().map(key => [key,value[key]])) : value);
  return createHash('sha256').update(normalized).digest('hex');
}

// Reports include many unrelated checks. Refresh provenance only when the
// recorded queue observations still match the two original host projections.
export function incidentFingerprints(text, readReport) {
  const entries = JSON.parse(text);
  const reports = entries['R-158'].reports;
  assert.equal(new Set(reports.map(row => row.path)).size, reports.length);
  for (const report of reports) {
    assert.match(report.path, /^conformance\/reports\/[\w.-]+\.json$/);
    const bytes = readReport(report.path);
    const evidence = JSON.parse(bytes).checks.filter(row => row.id.startsWith('update-queue/generated/'));
    assert.equal(queueDigest(evidence), report.queueSha256, 'Queue evidence changed in ' + report.path);
    const rows = evidence.map(({id, bound, runs, mismatches}) => ({id, bound, runs, mismatches}));
    assert.equal(rows.length, 2);
    assert.deepEqual(rows, report.rows, 'Queue evidence changed in ' + report.path);
    report.sha256 = createHash('sha256').update(bytes).digest('hex');
  }
  return JSON.stringify(entries, null, 2) + '\n';
}

export function tallies(text, records) {
  const counts = new Map();
  for (const record of records) {
    for (const key of [record.status, record.category]) counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const remaining = new Set(counts.keys());
  const result = text.replace(/^(\| ([A-Za-z -]+) \| )\d+(?= \|)/gm, (row, prefix, key) => {
    if (!counts.has(key)) return row;
    assert.ok(remaining.delete(key), 'Repeated tally for ' + key);
    return prefix + counts.get(key);
  });
  assert.equal(remaining.size, 0, 'Missing tally for ' + [...remaining].join(', '));
  return result.replace(/indexes each of [\d,]+ ruling headings/, 'indexes each of ' + records.length + ' ruling headings')
    .replace(/\| \*\*Total\*\* \| \*\*\d+\*\* \|/, '| **Total** | **' + records.length + '** |');
}

export function indexLLPs(text, docs) {
  const seen = new Set();
  const result = text.replace(/^- \[(\d{4}) · .*?\]\(llp\/[^)]+\)/gm, (_, id) => {
    const doc = docs.get(id);
    assert.ok(doc && !seen.has(id), 'Missing or duplicate LLP ' + id);
    seen.add(id);
    return '- [' + id + ' · ' + doc.text.split('\n')[0].slice(2).trim() + '](' +
      relative(fileURLToPath(root), doc.file).replaceAll('\\', '/') + ')';
  });
  assert.deepEqual(seen, new Set(docs.keys()), 'Add each new LLP to a subject group');
  return result;
}

export function gradedTable(summary, checks, destinations) {
  assert.ok(summary.clean && summary.checks && summary.failed === summary.allowedFails);
  const lines = ['| Ruling | Class | Witnesses per configuration | Allowed rows | Witnesses |',
    '| --- | --- | --- | ---: | ---: |'];
  const number = n => n.toLocaleString('en-US');
  for (const { ruling, name, byConfiguration, total } of summary.allowedFailureClasses) {
    const configs = Object.entries(byConfiguration).sort(([a], [b]) => a.localeCompare(b))
      .map(([key, count]) => key + ' × ' + count).join(', ');
    const rows = checks.filter(row => row.status === 'FAIL' && row.id.startsWith(name + '/')).length;
    assert.ok(rows && total);
    const target = destinations.get(ruling);
    assert.ok(target, 'No evidence for ' + ruling);
    lines.push('| ' + ['[' + ruling + '](' + target + ')', name, configs, rows, number(total)].join(' | ') + ' |');
  }
  lines.push('| **Total** | | | **' + summary.allowedFails + '** | **' + number(summary.allowedWitnesses) + '** |');
  return lines.join('\n');
}

function callerIndex(text) {
  const tree = fileURLToPath(new URL('tree', root));
  const modules = moduleIndex(tree);
  const surface = new Set([...Object.keys(contracts), ...Object.keys(environments)]);
  const profiles = new Set(configuredSpecs(tree).filter(s => !s.trace && !s.alternate).map(s => s.tla));
  const graph = new Map([...modules.keys()].map(n => [n, new Set()]));
  let edges = 0, total = 0, conditional = 0;
  const accepted = [];
  for (const [name, dirs] of modules) {
    const file = resolve(tree, dirs[0], name + '.tla');
    const imports = new Set(moduleImports(readFileSync(file, 'utf8')));
    for (const dep of imports) if (graph.has(dep)) {
      edges++;
      graph.get(name).add(dep);
      graph.get(dep).add(name);
    }
    if (!profiles.has(file) || ![...imports].some(n => surface.has(n))) continue;
    total++;
    let audit;
    try { audit = auditPublicBoundary([file]); } catch { continue; }
    if (audit.notices.length || audit.requiredPremises.length) conditional++;
    accepted.push('| ' + name + ' | ' + audit.notices.length + ' | ' + audit.requiredPremises.length + ' |');
  }
  const components = [];
  const visited = new Set();
  for (const name of graph.keys()) if (!visited.has(name)) {
    const component = new Set([name]);
    for (const m of component) {
      visited.add(m);
      for (const dep of graph.get(m)) component.add(dep);
    }
    components.push(component);
  }
  const joined = components.filter(c => [...c].some(n => surface.has(n)));
  const count = Object.keys(contracts).length;
  return text.replace(/The inventory over tree and public has [\s\S]*?The cache example/, [
    'The inventory over tree and public has ' + graph.size + ' unique modules, ' + edges + ' directed',
    'local import edges and ' + components.length + ' components ignoring direction, including ' +
      components.filter(c => c.size === 1).length + ' singletons.',
    'The ' + count + ' contracts and ' + Object.keys(environments).length + ' environments occupy ' + joined.length + ' static components.',
    'The generated ordinary click caller (LLP 0458) connects DOM dispatch to',
    'event priority and joins the public graph. The cache example',
  ].join('\n')).replace(/Of \d+ primary non-trace direct importers,[\s\S]*?include the six group implementations\./,
    'Of ' + total + ' primary non-trace direct importers, ' + accepted.length + ' pass individual boundary\n' +
    'audit. Of these, ' + conditional + ' have notices or required premises. The other ' + (total-accepted.length) +
    '\ninclude the six group implementations.').replace(/^\| \w+ \| \d+ \| \d+ \|\n(?:\| \w+ \| \d+ \| \d+ \|\n)*/m, accepted.sort().join('\n') + '\n');
}

function supportIndex(docs) {
  const recipes = new Map();
  for (const [number,doc] of docs) {
    for (const [,file] of doc.text.matchAll(/@0no-co\/react-tla\/(tree\/[\w./-]+\.mjs)\b/g)) {
      if (!existsSync(new URL(file, root))) throw Error('Missing installed recipe ' + file);
      recipes.set(file, number);
    }
  }
  const tree = fileURLToPath(new URL('tree',root));
  const paths = filesUnder(tree).map(file => relative(fileURLToPath(root),file).replaceAll('\\','/')).sort();
  const role = path => {
    if (recipes.has(path)) return ['installed example','LLP '+recipes.get(path)+' only, with its inputs'];
    if (path.endsWith('.mutants.mjs')) return ['negative controls','react-tla check --only with the owning profile'];
    if (path.endsWith('.json')) return ['fixture or index','read data, preserve schema and provenance'];
    if (path.endsWith('.md')) return ['scope','read alongside the owning model'];
    if (path.endsWith('.ts')) return ['typed input','model generation or declaration, no standalone entry'];
    if (path.endsWith('.gitkeep')) return ['compatibility marker','no entry'];
    if (/\/(?:addons|l5)\//.test(path) || /(?:\.react\/|fromBuild|fromSource|make\w*Mutants|builtReactStamp)/.test(read(path))) {
      return ['source driver or dependency','use the owning source suite or the installed model fixture'];
    }
    return ['implementation','use the owning model or conformance command'];
  };
  return ['Path\tRole\tEntry',...paths.filter(path=>!/\.(?:cfg|tla|test\.mjs)$/.test(path) && path!=='tree/support.tsv')
    .map(path=>[path,...role(path)].join('\t'))].join('\n')+'\n';
}

// Ship the launcher index for proof lookup without shipping checkout shell recipes.
function launcherIndex() {
  const local = path => relative(fileURLToPath(root), path).replaceAll('\\', '/');
  const manual = filesUnder(fileURLToPath(new URL('tree', root))).filter(isManualConfig).map(local);
  const manifest = json('src/flight/cases.json');
  for (const entry of manifest.cases) {
    delete entry.model;
    delete entry.manualConfigs;
    if (!entry.script.endsWith('.sh')) continue;
    const shell = read(entry.script);
    const model = /^model=(?:.*\/)?(Flight\w+)$/m.exec(shell)?.[1];
    if (model) entry.model = model;
    const staged = model ? shell.replaceAll('$model.cfg', model + '.cfg') : shell;
    const profiles = manual.filter(cfg => staged.includes('manual-configs/' + basename(cfg)) ||
      (shell.includes('flight_stage_profiles ') && basename(cfg) === model + '.zero.cfg'));
    if (profiles.length) entry.manualConfigs = profiles;
  }
  const controls = {};
  for (const path of filesUnder(fileURLToPath(new URL('scripts/model/controls', root)))) {
    if (!/^check-.*\.sh$/.test(basename(path))) continue;
    const script = local(path);
    const profiles = new Set();
    for (const [, pattern] of read(script).matchAll(/^cp "\$root"\/(tree\/[\w/-]+\/manual-configs\/[\w.*-]+\.cfg) /gm)) {
      const match = new RegExp('^' + pattern.replaceAll('.', '\\.').replaceAll('*', '[^/]*') + '$');
      for (const cfg of manual) if (match.test(cfg)) profiles.add(cfg);
    }
    if (profiles.size) controls[script] = [...profiles];
  }
  return { manifest, controls };
}

export async function gradeStoredReports(reports) {
  const variants = ['main', 'release'].flatMap(source =>
    ['development', 'production'].flatMap(mode =>
      ['mutation', 'persistence'].map(hostMode => ({ source, mode, hostMode }))));
  const checks = reports.flatMap(report => report.checks);
  const grades = await evaluateGate(checks, { reports, variants, complete: true });
  assert.deepEqual(grades.unexpected, [], 'Unexpected strict evidence: ' + grades.unexpected[0]);
  assert.deepEqual(grades.unused, [], 'Unused strict allowance: ' + grades.unused[0]);
  return { checks, summary: summarizeReport({ checks, ...grades }) };
}

async function derive(write) {
  const update = (path, result) => {
    if (existsSync(new URL(path, root)) && read(path) === result) return;
    if (!write) throw Error('Generated data drift in ' + path + '. Review inputs and run pnpm exec node scripts/check/acceptance/derive.mjs --write');
    writeFileSync(new URL(path, root), result);
  };
  const pin = read('react.sha').trim();
  const release = json('package.json').peerDependencies.react;
  const reports = ['black-box-' + release, 'grey-box-' + pin.slice(0, 12)].flatMap(build =>
    ['development', 'production'].map(mode => {
      const report = json('conformance/reports/' + build + '-' + mode + '.json');
      assert.equal(report.grading, 'strict');
      assert.equal(report.build.mode, mode);
      const main = build.startsWith('grey-box');
      assert.equal(report.build.source, main ? 'main' : 'release');
      assert.equal(main ? report.build.sha : report.build.release.react, main ? pin : release);
      return report;
    }));
  const { checks, summary } = await gradeStoredReports(reports);
  checkBounds({ write });
  const { manifest, controls } = launcherIndex();
  update('src/flight/cases.json', JSON.stringify(manifest, null, 2) + '\n');
  update('src/models/data/controls.json', JSON.stringify(controls, null, 2) + '\n');
  update('conformance/allowed.json', allowanceMirror(read('conformance/allowed.public.json')));
  const incidents = 'src/models/data/incidents.json';
  for (const data of [incidents, 'src/models/data/fixtures.json']) {
    for (const [id, { runner }] of Object.entries(json(data))) {
      assert(existsSync(new URL(runner, root)), id + ' missing source runner ' + runner);
    }
  }
  update(incidents, incidentFingerprints(read(incidents), read));
  const docs = loadLLPs(fileURLToPath(root));
  update('tree/support.tsv',supportIndex(docs));
  update('README.md', indexLLPs(read('README.md'), docs));
  const skill = 'skills/react-tla/SKILL.md';
  const table = /\| `@0no-co\/react-tla\/contracts\/[\s\S]+?(?=\n\n)/;
  assert.match(read(skill), table);
  update(skill, read(skill).replace(table, () => consumerTable()));
  const path = 'llp/0486-ruling-catalogue.explainer.md';
  const links = 'llp/0481-model-links.guide.md';
  update(links, callerIndex(read(links)));
  const records = listRulings();
  const destinations = new Map(records.map(entry => [entry.id, entry.evidence.slice(4)]));
  for (const key of Object.values(flightCitations)) {
    const [id, anchor] = key.split('#');
    destinations.set(key, relative(fileURLToPath(new URL('llp/', root)), docs.get(id).file) + '#' + anchor);
  }
  const block = /\| Ruling \| Class \| Witnesses per configuration [\s\S]+?(?=\n\n)/;
  assert.match(read(path), block);
  const counts = [summary.checks, summary.passed, summary.skipped, summary.allowedFails].map(n => n.toLocaleString('en-US'));
  const description = 'Of ' + counts[0] + ' checks, ' + counts[1] + '\npassed, ' + counts[2] + ' skipped and ' + counts[3] + ' matched the';
  update(path, tallies(read(path), records).replace(block, gradedTable(summary, checks, destinations))
    .replace(/Of [\d,]+ checks, [\d,]+\npassed, [\d,]+ skipped and [\d,]+ matched the/, description));
  console.log('Verified ' + docs.size + ' LLPs and ' + checks.length + ' stored conformance observations');
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await derive(process.argv.includes('--write'));
