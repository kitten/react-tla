import { readdirSync, realpathSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { flightCases } from './flight/command.mjs';
import { loadLLPs, tlaRef } from './llps.mjs';
import { configuredSpecs, filesUnder, isManualConfig, read } from './specs.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const local = file => relative(root, file);
const lines = file => read(join(root, file)).trimEnd().split('\n');
const table = 'docs/support/plan-12-bound-table.tsv';
const index = 'docs/llp-index.md';
const ledger = 'docs/support/rulings.md';

function append(map, key, value) {
  if (!map.has(key)) map.set(key, []);
  map.get(key).push(value);
}

async function mutantLocations(files) {
  const targets = new Map();
  for (const spec of configuredSpecs(join(root, 'tree'), files)) {
    targets.set(spec.cfg, spec);
    if (!spec.alternate && !spec.trace) targets.set(spec.source, spec);
  }
  const result = new Map();
  for (const file of files.filter(f => f.endsWith('.mutants.mjs'))) {
    const { default: edits } = await import(pathToFileURL(file).href);
    for (const edit of edits) {
      const spec = targets.get(resolve(dirname(file), edit.config ?? edit.module ?? edit.file));
      append(result, local(spec.tla) + '#' + edit.property, local(file) + ':' + edit.name);
    }
  }
  return result;
}

function documentIndex() {
  const docs = loadLLPs(root);
  const entries = lines(index);
  const rules = new Map(), citations = new Map(), recipes = new Map();
  for (const [number, doc] of docs) {
    const file = local(doc.file);
    const text = doc.text.split('\n');
    const entry = entries.findIndex(line => line.includes('](../' + file + ')')) + 1;
    const sections = text.flatMap((line, i) => line.startsWith('## ') && line !== '## Intent and status'
      ? [line.slice(3) + ' ' + (i + 1)] : []);
    const guide = `${index}:${entry} · LLP lines: ${sections.join(', ')}`;
    const suites = [...new Set(doc.text.match(/pnpm check (?:libraries|devtools)\b/g) ?? [])];
    for (const [anchor, body] of doc.rules) {
      const key = number + '#' + anchor;
      const props = [...body.join('\n').matchAll(tlaRef)].map(m => m[1]);
      const location = file + ':' + (text.indexOf(body[0]) + 1);
      rules.set(key, { props, details: [`LLP ${key}  ${location}`, guide, ...suites.map(s => 'Suite  ' + s)] });
    }
    const mentioned = new Set();
    function cite(id, kind, location) {
      if (!mentioned.has(id)) append(citations, id, `LLP context  ${number}  ${guide}`);
      mentioned.add(id);
      append(citations, id, `  ${kind}  ${location}`);
    }
    for (const [i, line] of text.entries()) {
      const location = file + ':' + (i + 1);
      for (const [, id] of line.matchAll(/\bflight\s+(?:--describe\s+)?([a-z][\w-]*)\b/g)) {
        if (line.includes('pnpm')) cite(id, 'Recipe', location);
      }
      for (const [, id] of line.matchAll(/\bcheck-flight-([\w-]+)\.(?:sh|mjs)/g)) {
        cite(id, 'Historical script', location);
      }
      for (const [cfg] of line.matchAll(/tree\/[\w./-]+\/manual-configs\/[\w.-]+\.cfg/g)) append(recipes, cfg, location);
    }
  }

  return { rules, citations, recipes };
}

function recordedRuns() {
  const evidence = new Map();
  for (const name of readdirSync(join(root, 'docs/support')).sort()) {
    if (!/^plan-.*-bound-evidence\.ndjson$/.test(name)) continue;
    const file = 'docs/support/' + name;
    for (const [i, line] of lines(file).entries()) {
      const { cfg, verdict, status, property } = JSON.parse(line);
      append(evidence, cfg, `${verdict}${property ? ' ' + property : ''} exit ${status}  ${file}:${i + 1}`);
    }
  }
  return evidence;
}

function manualLaunchers(files) {
  const routes = new Map();
  const manual = files.filter(isManualConfig);
  for (const [id, { script }] of flightCases) {
    if (!script.endsWith('.sh')) continue;
    const shell = read(join(root, 'scripts', script));
    const model = /^model=(?:.*\/)?(Flight\w+)$/m.exec(shell)?.[1];
    const staged = model ? shell.replaceAll('$model.cfg', model + '.cfg') : shell;
    for (const cfg of manual) {
      if (staged.includes('manual-configs/' + basename(cfg)) ||
          (shell.includes('flight_stage_profiles ') && basename(cfg) === model + '.zero.cfg')) {
        append(routes, local(cfg), 'pnpm flight --describe ' + id);
      }
    }
  }
  return routes;
}

export async function proofLookup() {
  const { rules, citations, recipes } = documentIndex();
  const files = filesUnder(join(root, 'tree'));
  const mutants = await mutantLocations(files);
  const launchers = manualLaunchers(files);
  const evidence = recordedRuns();
  const rows = new Map(), reverse = new Map();
  for (const [i, line] of lines(table).entries()) {
    if (!i) continue;
    const [id, refs, profiles, , controls, disposition] = line.split('\t');
    const [module, property] = id.split('#');
    const owners = refs ? refs.split(', ') : [];
    const paired = owners.some(key => rules.get(key).props.includes(id));
    for (const key of owners) if (!rules.get(key).props.includes(id)) rules.get(key).props.push(id);
    const ruling = disposition.split(':')[0];
    const authority = ruling.startsWith('R-') ? ledger + '#' + ruling.toLowerCase() : 'docs/decisions.md';
    const result = [`${paired ? 'Model' : 'Standalone'}  ${id}  ${table}:${i + 1}`, `${disposition}  ${authority}`];
    for (const cfg of profiles.split(', ')) {
      const manual = isManualConfig(cfg) || cfg.startsWith('docs/');
      const trace = cfg.endsWith('.trace.cfg');
      const kind = manual ? 'Manual' : trace ? 'Trace template' : cfg.includes('Caller') ? 'Caller' : 'Profile';
      result.push(`  ${kind}  ${cfg}${controls.split(', ').includes(cfg) ? ' (control)' : ''}`);
      for (const run of evidence.get(cfg) ?? []) result.push('    ' + run);
      for (const loc of recipes.get(cfg) ?? []) result.push('    Recipe  ' + loc);
      for (const command of launchers.get(cfg) ?? []) result.push('    Launcher  ' + command);
      if (manual && !cfg.startsWith('docs/') && !recipes.has(cfg) && !launchers.has(cfg)) {
        result.push('    Recipe  see LLP Verification and completion');
      }
      if (cfg.startsWith('docs/')) result.push('    Recipe  ' + dirname(cfg) + '.md#reproduction');
      if (!trace && !manual) {
        const selector = cfg.replace(/^tree\/(?:addons\/([\w-]+)\/)?/, (_, addon) =>
          addon ? `--addon ${addon} --only ` : '--only ');
        result.push('    pnpm check ' + selector);
      }
    }
    for (const control of mutants.get(id) ?? []) result.push('  Mutant  ' + control);
    rows.set(id, { owners, result });
    append(reverse, basename(module, '.tla') + '#' + property, id);
  }
  return key => {
    if (flightCases.has(key)) {
      const entry = flightCases.get(key);
      return [`Flight  ${key}  scripts/${entry.script}`, 'pnpm flight --describe ' + key,
        'Checks  ' + Object.keys(entry.checks).join(', '),
        ...new Set(citations.get(key) ?? ['Unbound: no direct LLP recipe'])];
    }
    if (/^tree\/(?:[\w-]+\/)+\w+\.tla#\w+$/.test(key)) {
      const [file, property] = key.split('#');
      try { key = relative(realpathSync(root), realpathSync(join(root, file))) + '#' + property; }
      catch (error) { if (error.code !== 'ENOENT') throw error; }
    }
    const rule = rules.get(key);
    const ids = rule ? [...new Set(rule.props)] : rows.has(key) ? [key] : reverse.get(key);
    if (!ids) return;
    const owners = rule ? [key] : [...new Set(ids.flatMap(id => rows.get(id).owners))];
    return [...new Set(owners.flatMap(owner => rules.get(owner).details)),
      ...(!owners.length ? ['Unbound: no paired LLP rule'] : []),
      ...(!ids.length ? ['Prose-only: no configured property'] : ids.flatMap(id => rows.get(id).result))];
  };
}
