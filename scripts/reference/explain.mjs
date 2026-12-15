import { readdirSync, realpathSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { flightCases } from '../flight/command.mjs';
import { loadLLPs } from './llps.mjs';
import { configuredSpecs, filesUnder, isManualConfig, read } from '../specs.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const local = file => relative(root, file);
const lines = file => read(join(root, file)).trimEnd().split('\n');
const table = 'conformance/plan-12-bound-table.tsv';
const index = 'README.md';
const ledger = 'llp/0002-using-llp-in-react-tla.guide.md';
const decisions = 'llp/0003-sources-and-rulings.explainer.md';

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

function reviewMentions() {
  const result = new Map();
  const text = lines(ledger);
  const start = text.indexOf('## Pairing review rulings');
  if (start < 0) throw new Error('Missing pairing review in ' + ledger);
  for (let i = start + 1; i < text.length && !text[i].startsWith('## '); i++) {
    if (!/^(?:\| (?:P\d+\.\d+|F\d+ |S\d+-\d+ \/)|\d+\. \*\*)/.test(text[i])) continue;
    // Count the reviewed LLPs in the text, not the owners in link destinations.
    for (const [, first, last = first] of text[i].replace(/\]\([^)]+\)/g, ']').matchAll(/\b(0\d{3})(?:–(0\d{3}))?\b/g)) {
      for (let n = Number(first); n <= Number(last); n++) append(result, String(n).padStart(4, '0'), i + 1);
    }
  }
  return result;
}

// Include supporting evidence cited by LLPs, without collecting arbitrary
// conformance links (for example reports or the gate policy).
const evidencePaths = [
  /^[\w-]+-index\.md$/,
  /^plan-\w+-bound-evidence\.ndjson$/,
  /^react-bug-[\w-]+-draft\.md$/,
  /^external-store-r001\/trace-uses(?:-silent)?\.ndjson$/,
  /^flight-date-roundtrip\/(?:pin|release)\.json$/,
  /^flight-(?:blob-render|promise-rejection|demand-render)\/replay\.mjs$/,
  /^flight-demand-render\/mixed-framing\.mjs$/,
];

function evidenceLocations(file, text, mentions) {
  const commands = [], files = [], historical = [], revisions = new Map(), links = new Set();
  const command = /\b(?:pnpm|(?:node|sh|bash) [\w./$"-]+\.(?:mjs|sh|js)|git (?:archive|worktree|show|checkout)|REACT_TLA_ENGINE=|NODE_ENV=)\b/;
  let start;
  for (const [i, line] of text.entries()) {
    if (/^\s*```sh\s*$/.test(line)) start = i + 1;
    if (start && /^\s*```\s*$/.test(line)) {
      commands.push(start + '–' + (i + 1));
      start = undefined;
    } else if (!start && command.test(line)) {
      commands.push(i + 1);
    } else if (!start && /\b(?:scripts|harness)\/\S+\.(?:sh|mjs)\b/.test(line)) {
      const refs = /\bscripts\/check-flight-/.test(line) ? historical : files;
      refs.push(i + 1);
    }
    for (const [ref] of line.matchAll(/(?<![\w-])[\da-f]{7,40}(?![\w-])\^?/g)) {
      if (/[a-f]/.test(ref)) append(revisions, ref, i + 1);
    }
    for (const [, path] of line.matchAll(/\]\((?:\.\.\/)?(conformance\/[^)]+|\d{4}-[\w.-]+\.md#[\w-]+)\)/g)) {
      if (path.startsWith('conformance/')) {
        const file = path.slice('conformance/'.length).split('#')[0];
        if (!evidencePaths.some(pattern => pattern.test(file))) continue;
      }
      const link = path.includes('/') ? path : 'llp/' + path;
      if (link === decisions + '#decisions' || link.startsWith(decisions + '#q')) continue;
      links.add(link);
    }
  }
  const locations = [];
  if (commands.length) locations.push('LLP command references  ' + file + ':' + commands.join(', '));
  if (files.length) locations.push('LLP file references (check cited checkout and pin)  ' + file + ':' + files.join(', '));
  if (historical.length) locations.push('Historical script references (check cited checkout and pin)  ' + file + ':' + historical.join(', '));
  const refs = [...revisions].map(([ref, occurrences]) => ref + ' at ' + occurrences.join(', '));
  if (refs.length) locations.push('Revision and pin references  ' + file + '  ' + refs.join(' · '));
  if (mentions) locations.push('Pairing review mentions  ' + ledger + ':' + [...new Set(mentions)].join(', '));
  for (const link of links) locations.push('Cited  ' + link);
  return locations;
}

function documentIndex(rulings) {
  const reviews = reviewMentions();
  const docs = loadLLPs(root, rulings);
  const entries = lines(index);
  const start = entries.indexOf('## LLP index');
  const end = entries.indexOf('## Proof evidence', start + 1);
  if (start < 0 || end < 0) throw new Error('Missing LLP index or proof evidence in ' + index);
  const rules = new Map(), citations = new Map(), recipes = new Map(), focused = new Map();
  for (const [number, doc] of docs) {
    const file = local(doc.file);
    // Historical reviews and rulings can cite recipes owned by other LLPs.
    const body = doc.text.split(/^## Decisions$|^<!-- Ruling records -->$/m, 1)[0];
    const text = body.split('\n');
    const entry = entries.findIndex((line, i) => i > start && i < end &&
      line.startsWith(`- [${number} · `) && line.includes(`](${file})`)) + 1;
    if (!entry) throw new Error(`Missing LLP ${number} in ${index}`);
    const sections = text.flatMap((line, i) => line.startsWith('## ') && line !== '## Intent and status'
      ? [line.slice(3) + ' ' + (i + 1)] : []);
    const guide = `${index}:${entry} · LLP lines: ${sections.join(', ')}`;
    const context = evidenceLocations(file, text, reviews.get(number));
    const suites = [...new Set(body.match(/pnpm check (?:libraries|devtools)\b/g) ?? [])];
    for (const [anchor, { line, targets }] of doc.rules) {
      const key = number + '#' + anchor;
      const location = file + ':' + line;
      rules.set(key, { props: [...targets], details: [`LLP ${key}  ${location}`, guide, ...suites.map(s => 'Suite  ' + s), ...context] });
    }
    function cite(id, kind, location) {
      if (!citations.has(id)) citations.set(id, new Map());
      const groups = citations.get(id);
      if (!groups.has(number)) groups.set(number, { guide, context, recipes: [], historical: [] });
      groups.get(number)[kind].push(location);
    }
    for (const [i, line] of text.entries()) {
      const location = file + ':' + (i + 1);
      const command = /^pnpm exec sh (scripts\/model\/check-[a-z-]+\.sh) "\$report_dir"$/.exec(line);
      if (command) append(focused, command[1], line + '  ' + location);
      for (const [, id] of line.matchAll(/\bflight\s+(?:--describe\s+)?([a-z][\w-]*)\b/g)) {
        if (line.includes('pnpm')) cite(id, 'recipes', location);
      }
      for (const [, id] of line.matchAll(/\bcheck-flight-([\w-]+)\.(?:sh|mjs)/g)) {
        cite(id, 'historical', location);
      }
      for (const [cfg] of line.matchAll(/tree\/[\w./-]+\/manual-configs\/[\w.-]+\.cfg/g)) append(recipes, cfg, location);
    }
  }

  return { rules, citations, recipes, focused };
}

function recordedRuns() {
  const evidence = new Map();
  for (const name of readdirSync(join(root, 'conformance')).sort()) {
    if (!/^plan-.*-bound-evidence\.ndjson$/.test(name)) continue;
    const file = 'conformance/' + name;
    for (const [i, line] of lines(file).entries()) {
      const { cfg, verdict, status, property, generated, distinct, ruling } = JSON.parse(line);
      const counts = `${generated} generated, ${distinct} distinct`;
      const outcome = `${verdict}${property ? ' ' + property : ''} exit ${status}`;
      const run = `${outcome}  ${counts}${ruling ? ' ' + ruling : ''}  ${file}:${i + 1}`;
      const profile = cfg.replace(/^docs\/support\/flight-collection-row-boundary\/actual\.cfg(?=$|#(?:identity|registered)$)/,
        'conformance/flight-collection-row-boundary/actual.cfg');
      append(evidence, profile, { run, property });
    }
  }
  return evidence;
}

function manualLaunchers(files, focused) {
  const routes = new Map(), models = new Map();
  const manual = files.filter(isManualConfig).map(local);
  for (const [file, commands] of focused) {
    const shell = read(join(root, file));
    for (const [, pattern] of shell.matchAll(/^cp "\$root"\/(tree\/[\w/-]+\/manual-configs\/[\w.*-]+\.cfg) /gm)) {
      const match = new RegExp('^' + pattern.replaceAll('.', '\\.').replaceAll('*', '[^/]*') + '$');
      for (const cfg of manual) {
        if (!match.test(cfg)) continue;
        for (const route of commands) append(routes, cfg, route);
      }
    }
  }
  for (const [id, { script }] of flightCases) {
    if (!script.endsWith('.sh')) continue;
    const shell = read(join(root, 'scripts', script));
    const model = /^model=(?:.*\/)?(Flight\w+)$/m.exec(shell)?.[1];
    if (model) models.set(id, model);
    const staged = model ? shell.replaceAll('$model.cfg', model + '.cfg') : shell;
    for (const cfg of manual) {
      if (staged.includes('manual-configs/' + basename(cfg)) ||
          (shell.includes('flight_stage_profiles ') && basename(cfg) === model + '.zero.cfg')) {
        append(routes, cfg, 'pnpm flight --describe ' + id);
      }
    }
  }
  return { routes, models };
}

function flightContext(key, model, rules, rulings) {
  if (model) {
    const prefix = 'tree/l4/flight-wire/' + model + '.tla#';
    return [...rules.values()].filter(rule => rule.props.some(id => id.startsWith(prefix)))
      .map(rule => 'Related model evidence  ' + rule.details[0]);
  }
  const anchor = '#' + key;
  for (const [ruling, { file, section }] of rulings) {
    if (section.includes('](' + basename(file) + anchor + ')')) {
      return [`Related evidence  ${ruling}  ${local(file)}#${ruling.toLowerCase()}  ${local(file)}${anchor}`];
    }
  }
  return [];
}

export async function proofLookup() {
  const rulings = new Map();
  const { rules, citations, recipes, focused } = documentIndex(rulings);
  const files = filesUnder(join(root, 'tree'));
  const mutants = await mutantLocations(files);
  const { routes: launchers, models } = manualLaunchers(files, focused);
  const evidence = recordedRuns();
  const rows = new Map(), reverse = new Map(), related = new Map();
  for (const [i, line] of lines(table).entries()) {
    if (!i) continue;
    const [id, refs, profiles, , controls, disposition] = line.split('\t');
    const [module, property] = id.split('#');
    const owners = refs ? refs.split(', ') : [];
    const paired = owners.some(key => rules.get(key).props.includes(id));
    for (const key of owners) if (!rules.get(key).props.includes(id)) rules.get(key).props.push(id);
    const ruling = disposition.split(':')[0];
    if (ruling.startsWith('R-') && !rulings.has(ruling)) throw new Error(`Unknown ruling for ${id}: ${ruling}`);
    const authority = (ruling.startsWith('R-') ? local(rulings.get(ruling).file) : decisions) + '#' + ruling.toLowerCase();
    const result = [`${paired ? 'Model' : 'Standalone'}  ${id}  ${table}:${i + 1}`, `${disposition}  ${authority}`];
    for (const cfg of profiles.split(', ')) {
      const boundary = module === 'conformance/flight-collection-row-boundary/FlightCollectionRowBoundary.tla';
      const manual = isManualConfig(cfg) || boundary;
      const trace = cfg.endsWith('.trace.cfg');
      const kind = manual ? 'Manual' : trace ? 'Trace template' : cfg.includes('Caller') ? 'Caller' : 'Profile';
      result.push(`  ${kind}  ${cfg}${controls.split(', ').includes(cfg) ? ' (control)' : ''}`);
      for (const { run, property: target } of evidence.get(cfg) ?? []) {
        const label = paired && target && target !== property ? `Configuration association only for ${property} · ` : '';
        result.push('    ' + label + run);
        for (const owner of owners) append(related, owner.split('#')[0], `  ${cfg}  ${run}`);
      }
      for (const loc of recipes.get(cfg) ?? []) result.push('    Recipe  ' + loc);
      for (const command of launchers.get(cfg) ?? []) result.push('    Launcher  ' + command);
      if (manual && !boundary && !recipes.has(cfg) && !launchers.has(cfg)) {
        result.push('    Recipe  see LLP Verification and completion');
      }
      if (boundary) result.push('    Recipe  ' + local(rulings.get('R-093').file) + '#collection-row-boundary');
      if (!trace && !manual) {
        const selector = cfg.replace(/^tree\/(?:addons\/([\w-]+)\/)?/, (_, addon) =>
          addon ? `--addon ${addon} --only ` : '--only ');
        result.push('    pnpm check ' + selector);
      }
    }
    if (module === 'tree/l4/schedule-reduction/ScheduleReductionContract.tla') {
      const controls = {
        LocalDiamond: 'gate, history, wrong-local',
        CertifiedCommits: 'wrong',
        FixtureDrains: 'stall',
      };
      if (controls[property]) result.push(`  Focused shell controls for ${property}  ${controls[property]}  scripts/model/check-schedule-reduction.sh`);
    }
    for (const control of mutants.get(id) ?? []) result.push('  Mutant  ' + control);
    rows.set(id, { owners, result });
    append(reverse, basename(module, '.tla') + '#' + property, id);
  }
  return key => {
    if (flightCases.has(key)) {
      const entry = flightCases.get(key);
      const result = [`Flight  ${key}  scripts/${entry.script}`, 'pnpm flight --describe ' + key,
        'Checks  ' + Object.keys(entry.checks).join(', ')];
      if (!citations.has(key)) {
        result.push(...flightContext(key, models.get(key), rules, rulings), 'Unbound: no direct LLP recipe');
      }
      for (const [number, group] of citations.get(key) ?? []) {
        result.push(`LLP context  ${number}  ${group.guide}`, ...group.context);
        for (const loc of group.recipes) {
          const label = key === 'late-pipe-witness' ? (number === '0001' ? 'Usage example' : 'Direct model recipe') : 'Recipe';
          result.push(`  ${label}  ${loc}`);
        }
        if (group.recipes.length && related.has(number)) {
          result.push(`Separate model runs for LLP ${number}`);
          for (const run of new Set(related.get(number))) {
            if (number === '0094' && models.has(key)) {
              const direct = run.startsWith(`  tree/l4/flight-wire/${models.get(key)}.`);
              result.push((direct ? '  Case profile' : '  Related LLP profile') + run);
            } else result.push(run);
          }
        }
        if (group.historical.length) {
          result.push('Historical name matches only. Check the cited checkout, pin and arguments.');
          for (const loc of group.historical) result.push('  Historical script  ' + loc);
        }
      }
      return result;
    }
    if (/^tree\/(?:[\w-]+\/)+\w+\.tla#\w+$/.test(key)) {
      const [file, property] = key.split('#');
      try { key = relative(realpathSync(root), realpathSync(join(root, file))) + '#' + property; }
      catch (error) { if (error.code !== 'ENOENT') throw error; }
    }
    // Accept original full-path selectors without opening a file at that path.
    key = key.replace(/^docs\/support\/flight-collection-row-boundary\/FlightCollectionRowBoundary\.tla#/,
      'conformance/flight-collection-row-boundary/FlightCollectionRowBoundary.tla#');
    const rule = rules.get(key);
    const ids = rule ? [...new Set(rule.props)] : rows.has(key) ? [key] : reverse.get(key);
    if (!ids) return;
    const owners = rule ? [key] : [...new Set(ids.flatMap(id => rows.get(id).owners))];
    return [...new Set(owners.flatMap(owner => rules.get(owner).details)),
      ...(!owners.length ? ['Unbound: no paired LLP rule'] : []),
      ...(!ids.length ? ['Prose-only: no configured property'] : ids.flatMap(id => rows.get(id).result))];
  };
}
