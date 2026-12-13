import { readFileSync } from 'node:fs';
import { basename, dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadLLPs, llpRef, tlaRef } from './llps.mjs';
import { annotation, configuredSpecs, filesUnder, isManualConfig, readConfig } from './specs.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const fromRoot = (file) => relative(root, file);
const read = (file) => readFileSync(file, 'utf8');
const tree = join(root, 'tree');
const lp = loadLLPs(root);

const profiles = [];
const properties = new Map();
const rules = [];
const treeFiles = filesUnder(tree);
for (const spec of configuredSpecs(tree, treeFiles)) {
  const cfg = fromRoot(spec.cfg);
  const module = fromRoot(spec.tla);
  profiles.push({ cfg, module, traceTemplate: spec.trace,
    directives: spec.rest.map((line) => line.replace(/\\\*.*$/, '').trim()).filter(Boolean) });
  for (const [name, kind] of spec.properties) {
    const id = `${module}#${name}`;
    if (!properties.has(id)) {
      const note = annotation(spec.source, name);
      properties.set(id, { id,
        llps: [...note.matchAll(llpRef)].map(([, llp, anchor]) => anchor ? `${llp}#${anchor}` : llp),
        invariants: [...note.matchAll(/@invariant (INV-[A-Z]+)\b/g)].map(([, invariant]) => invariant),
        profiles: [] });
    }
    properties.get(id).profiles.push({ cfg, kind });
  }
}

for (const [llp, doc] of lp) {
  for (const [anchor, lines] of doc.rules) {
    const prose = lines.join('\n');
    const declared = [...new Set([...prose.matchAll(tlaRef)].map((match) => match[1]))];
    const rule = `${llp}#${anchor}`;
    rules.push({ rule, heading: lines[0], source: fromRoot(doc.file),
      proseOnly: /\bprose-only\b/i.test(prose), declared,
      standalone: declared.filter((ref) => !properties.has(ref)),
      rulingMentions: [...new Set(prose.match(/\bR-\d{3}\b/g) ?? [])] });
  }
}

const manualConfigs = treeFiles.filter(isManualConfig);
const extra = manualConfigs.concat(['docs/support', 'spike'].flatMap((dir) => filesUnder(join(root, dir))))
  .filter((path) => path.endsWith('.cfg')).map((path) => {
    const { properties, rest } = readConfig(read(path));
    const cfg = fromRoot(path);
    const stem = basename(path, '.cfg').split('.')[0];
    const candidates = isManualConfig(path)
      ? treeFiles.filter((file) => file === join(dirname(dirname(path)), stem + '.tla')).map(fromRoot)
      : filesUnder(dirname(path)).filter((file) => basename(file) === stem + '.tla').map(fromRoot);
    return { cfg, candidates, directives: rest.map((line) => line.replace(/\\\*.*$/, '').trim()).filter(Boolean),
      properties: Object.fromEntries(properties) };
  });

const rowBoundary = 'docs/support/flight-collection-row-boundary/';
const boundaryConfig = rowBoundary + 'actual.cfg';
const boundaryModel = rowBoundary + 'FlightCollectionRowBoundary.tla';
const identityProfile = boundaryConfig + '#identity';
const registeredProfile = boundaryConfig + '#registered';
const scalarFixture = 'tree/l4/flight-wire/manual-configs/FlightSurplusScalarRecordReturn.cfg';

const gateReports = filesUnder(join(root, 'conformance/reports'))
  .filter((path) => path.endsWith('.json')).map((path) => {
    const { build, checks } = JSON.parse(read(path));
    return { report: fromRoot(path), build, checks: checks.length };
  });

const sections = { profiles, properties: [...properties.values()], rules, extra, gateReports };

function printBoundTable() {
  const ledgers = [
    'plan-12-bound-evidence.ndjson',
    'plan-13-bound-evidence.ndjson',
    'plan-14a-bound-evidence.ndjson',
    'plan-14b-bound-evidence.ndjson',
    'plan-14c-bound-evidence.ndjson',
    'plan-15-bound-evidence.ndjson',
    'plan-16-bound-evidence.ndjson',
  ];
  const rulings = new Set([...read(join(root, 'docs/support/rulings.md')).matchAll(/^## (R-\d+)\b/gm)]
    .map(match => match[1]));
  const known = new Set([...profiles, ...extra].map(({ cfg }) => cfg));
  known.add(identityProfile);
  known.add(registeredProfile);
  const evidence = new Map();
  const records = ledgers.flatMap((name) => read(join(root, 'docs/support', name)).trim().split('\n'));
  for (const line of records) {
    const record = JSON.parse(line);
    if (!known.has(record.cfg)) throw Error(`Unknown evidence: ${record.cfg}`);
    if (record.verdict === 'pass' && (record.status !== 0 || !Number.isInteger(record.distinct))) {
      throw Error(`Incomplete passing evidence: ${record.cfg}`);
    }
    if (record.ruling && !rulings.has(record.ruling)) throw Error(`Unknown ruling: ${record.cfg} ${record.ruling}`);
    evidence.set(record.cfg, record);
  }
  for (const { cfg, traceTemplate } of profiles) {
    if (!traceTemplate && evidence.get(cfg)?.verdict !== 'pass') throw Error(`Missing exhaustion: ${cfg}`);
    if (traceTemplate && evidence.get(cfg)?.verdict === 'pass') throw Error(`Trace template credited as exhaustion: ${cfg}`);
  }
  function addStandalone(cfg, module, configured, llps = []) {
    if (!evidence.has(cfg)) throw Error(`Missing standalone evidence: ${cfg}`);
    for (const [name, kind] of Object.entries(configured)) {
      const id = `${module}#${name}`;
      if (!properties.has(id)) properties.set(id, { id, llps, profiles: [] });
      properties.get(id).profiles.push({ cfg, kind });
    }
  }
  for (const { cfg, candidates, properties: configured } of extra) {
    if (!isManualConfig(cfg)) continue;
    if (candidates.length !== 1) throw Error(`Unresolved standalone module: ${cfg}`);
    addStandalone(cfg, candidates[0], configured, cfg === scalarFixture ? ['0155#b11'] : []);
  }
  const boundary = extra.find(({ cfg }) => cfg === boundaryConfig);
  addStandalone(boundaryConfig, boundaryModel, boundary.properties);
  const withIdentity = { ...boundary.properties, Identity: 'INVARIANT' };
  addStandalone(identityProfile, boundaryModel, withIdentity);
  addStandalone(registeredProfile, boundaryModel, withIdentity);
  const trace = new Set(profiles.filter((profile) => profile.traceTemplate).map(({ cfg }) => cfg));
  console.log('Property\tLLP rules\tConfigured profiles\tPassing profiles or fixture evidence\tControls and counterexamples\tDisposition');
  for (const property of properties.values()) {
    const all = property.profiles.map(({ cfg }) => cfg);
    const checked = all.filter((cfg) => evidence.get(cfg)?.verdict === 'pass' && cfg !== registeredProfile);
    const fixture = all.filter((cfg) => trace.has(cfg));
    const controls = all.filter((cfg) => cfg === registeredProfile ||
      evidence.get(cfg)?.property === property.id.split('#')[1]);
    const cutoff = property.id === 'tree/l4/flight-wire/FlightScalarIndependence.tla#DistinguishPreserved';
    const flight = /^tree\/l4\/(flight|form-progressive-enhancement\/|ordered-sequence\/|schedule-reduction\/)/.test(property.id);
    const runRulings = new Set(checked.map(cfg => evidence.get(cfg).ruling).filter(Boolean));
    if (runRulings.size > 1) throw Error(`Conflicting checked-bound rulings: ${property.id}`);
    const [recordedRuling] = runRulings;
    const family = recordedRuling ?? (/^tree\/l[012]\/class-/.test(property.id)
      ? (property.id.includes('/ClassShallow') ? 'R-132'
        : property.id.includes('/class-lifecycle/') ? 'R-131'
        : property.id.includes('/class-reconciler/') ? 'R-133' : 'R-130')
      : (flight ? 'R-128' : 'R-127'));
    const disposition = property.id.startsWith(boundaryModel + '#') ? 'R-093' : cutoff ? 'Q60: kind-wise injective renaming' :
      checked.length ? family :
        fixture.length ? 'R-129' : controls.length ? 'R-128: expected violation' : 'OPEN';
    if (disposition === 'OPEN') throw Error(`Unresolved property: ${property.id}`);
    const ruling = /^R-\d+/.exec(disposition)?.[0];
    if (ruling && !rulings.has(ruling)) throw Error(`Unknown disposition ruling: ${property.id} ${ruling}`);
    console.log([property.id, property.llps.join(', '), all.join(', '),
      [...checked, ...fixture].join(', '), controls.join(', '), disposition].join('\t'));
  }
}

if (process.argv.includes('--table')) {
  printBoundTable();
} else if (process.argv.includes('--summary')) {
  console.log(JSON.stringify(Object.fromEntries(Object.entries(sections).map(([name, list]) => [name, list.length]))));
} else {
  // One line per record keeps refreshes reviewable when individual configurations change.
  for (const [kind, records] of Object.entries(sections)) {
    for (const record of records) console.log(JSON.stringify({ kind, ...record }));
  }
}
