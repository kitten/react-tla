import { basename, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { filesUnder, isManualConfig, moduleImports, read, readConfig } from '../checker/specs.mjs';

export const root = fileURLToPath(new URL('../../', import.meta.url));
export const fixtures = JSON.parse(read(join(root, 'src/models/data/fixtures.json')));
const folders = ['tree', 'public', 'llp/composition/tlc', 'src/models/replay/joint-runtime',
  'conformance/runner-evaluation-everystate', 'conformance/flight/flight-collection-row-boundary'];
const standard = new Set(['Naturals', 'Integers', 'Reals', 'Sequences', 'FiniteSets', 'Bags', 'TLC', 'TLCExt',
  'RealTime', 'Randomization', 'Json', 'IOUtils', 'Toolbox']);
const unique = items => [...new Set(items)];
const controls = new Map(Object.entries({
  'FlightR088.swap': 'Roles',
  'FlightEntryTransportLive.handoff': 'NoPressureHandoffWithUnreadPrefix',
  'FlightScalarIndependence.collapse': 'DistinguishPreserved',
  loose: 'Aligned', Spec: 'Drains', unready: 'Fits', Fits: 'Fits',
}));

export function acceptsObservations(fixture) {
  return fixture?.kind === 'witness' || fixture?.kind === 'joint';
}

function owner(path) {
  const name = basename(path, '.cfg');
  if (path.startsWith('llp/composition/')) {
    if (/^(?:link\d+|loose|Spec|FairSpec)$/.test(name)) return 'CommitPair';
    if (/^(?:reveal\d+|unready)$/.test(name)) return 'RevealPair';
    if (['Fits', 'Two'].includes(name)) return 'StorePair';
  }
  if (path.endsWith('/actual.cfg')) return 'FlightCollectionRowBoundary';
  return name.split('.')[0];
}

// These are adjacent finite examples, never proof substitutes. See LLP 0176.
function adjacent(name) {
  if (name === 'FlightIteratorFlushCore') return 'FlightIteratorHintsFlush';
  if (name === 'FlightSurplusClientLaws' || /^Flight.*Proof$/.test(name)) {
    if (name.includes('EmptyItem')) return 'FlightEmptyItemDemand';
    if (name.includes('ScalarRecord')) return 'FlightSurplusScalarRecordReturn';
    if (name.includes('Record')) return 'FlightSurplusRecordReturn';
    if (name.includes('Text')) return 'FlightSurplusTextReturn';
    if (/Yield|NoWriter/.test(name)) return 'FlightSurplusYield';
    if (/Plain|Layout/.test(name)) return 'FlightSurplusReturn';
    if (/EntryTransport|TransportBinding|SubmittedBound|DispatchBridge|Live/.test(name)) return 'FlightEntryTransportLive';
    return 'FlightSurplusNext';
  }
}

const sources = {
  HostCommit: '0015', HostRender: '0014', HostSchedule: '0013',
  GeneratedScheduleInput: '0013', GeneratedRefsInput: '0017',
  FlightSurplusScalarRecordReturn: '0155', FlightCollectionRowBoundary: '0096',
  InstancePrime: '0487', InstanceInner: '0487', QueueRuntimeTrace: '0461',
  LinkedRuntimeTrace: '0461', RootRuntimeTrace: '0462',
};

function dependencies(modules, entry) {
  const paths = new Set([entry.path]);
  const missing = new Set();
  for (const path of paths) {
    for (const name of modules.get(basename(path, '.tla')).imports) {
      if (modules.has(name)) paths.add(modules.get(name).path);
      else if (!standard.has(name)) missing.add(name);
    }
  }
  paths.delete(entry.path);
  return { dependencies: [...paths].sort(), missing: [...missing].sort() };
}

function build() {
  const exported = new Map(Object.entries(JSON.parse(read(join(root, 'package.json'))).exports)
    .filter(([, target]) => typeof target === 'string' && target.endsWith('.tla'))
    .map(([key, target]) => [target.slice(2), 'react-tla/' + key.slice(2)]));
  const contracts = new Map(JSON.parse(read(join(root, 'public/contract-catalogue.json'))).contracts
    .map(item => [item.path, item]));
  const rules = new Map();
  for (const line of read(join(root, 'conformance/bound-table.tsv')).split('\n').slice(1)) {
    const [key, references] = line.split('\t');
    const path = key.split('#')[0];
    if (!rules.has(path)) rules.set(path, new Set());
    for (const ref of references?.match(/\b\d{4}\b/g) ?? []) rules.get(path).add(ref);
  }

  const paths = folders.flatMap(folder => filesUnder(join(root, folder)))
    .filter(path => /\.(tla|cfg)$/.test(path))
    .map(path => relative(root, path).split(sep).join('/')).sort();
  const modules = new Map();
  const configs = new Map();
  for (const path of paths) {
    if (path.endsWith('.cfg')) {
      const name = owner(path);
      if (!configs.has(name)) configs.set(name, []);
      configs.get(name).push(path);
      continue;
    }
    const name = basename(path, '.tla');
    if (modules.has(name)) throw new Error('Ambiguous model ' + name);
    const text = read(join(root, path));
    const proof = adjacent(name);
    const refs = unique([...(rules.get(path) ?? []), ...text.matchAll(/\bLLP (\d{4})\b/g)]
      .map(ref => typeof ref === 'string' ? ref : ref[1]));
    if (sources[name]) refs.push(sources[name]);
    if (path.startsWith('llp/composition/')) refs.push('0459', '0468');
    if (proof) refs.push('0176');
    modules.set(name, { path, name, imports: unique(moduleImports(text)), llps: unique(refs), proof,
      obligations: proof ? [...text.matchAll(/^\s*(?:THEOREM|LEMMA)\s+(\w+)\s*==/gm)].map(m => m[1]) : [] });
  }

  const callers = new Map();
  for (const m of modules.values()) {
    Object.assign(m, dependencies(modules, m));
    m.profiles = configs.get(m.name) ?? (fixtures[m.name] ? [m.path] : []);
    if (!m.profiles.length) continue;
    for (const dependency of m.dependencies) {
      if (!callers.has(dependency)) callers.set(dependency, []);
      callers.get(dependency).push(m);
    }
  }

  const rows = paths.map(path => {
    const cfg = path.endsWith('.cfg');
    const name = basename(path).slice(0, -4);
    const m = modules.get(cfg ? owner(path) : name);
    if (!m) throw new Error('Missing model for ' + path);
    const imports = callers.get(m.path) ?? [];
    const fixture = fixtures[m.name];
    const proof = m.proof && modules.get(m.proof);
    const direct = cfg ? [path] : m.profiles;
    const profiles = direct.length ? direct : proof ? proof.profiles : imports.flatMap(item => item.profiles);
    const role = m.proof ? 'proof' : path.startsWith('conformance/runner-') ? 'diagnostic'
      : path.startsWith('llp/composition/') ? 'experiment' : path.startsWith('conformance/flight/') ? 'collection'
      : !direct.length ? 'helper' : fixture?.kind === 'joint' ? 'joint' : fixture?.kind === 'bounded' ? 'bounded'
      : fixture ? (m.profiles[0].endsWith('.trace.cfg') ? 'trace' : 'generated')
      : isManualConfig(direct[0]) ? 'manual' : path.startsWith('tree/addons/') ? 'addon' : 'ordinary';
    const specifier = exported.get(path) ?? (path.startsWith('tree/') ? 'react-tla/' + path : undefined);
    const aliases = [path, basename(path), name, 'model:' + path];
    if (specifier) aliases.push(specifier);
    if (path.startsWith('tree/')) aliases.push(path.slice(5));
    const contract = contracts.get(m.path);
    const llps = m.llps.length ? m.llps : unique(imports.flatMap(item => item.llps));
    const expected = role === 'proof' ? 'inspect' : role === 'diagnostic' ? 'diagnostic'
      : controls.get(name) ?? fixture?.expected ?? 'pass';
    const inputs = fixture?.inputs ?? [];
    const config = cfg && readConfig(read(join(root, path)));
    if (!proof && m.missing.some(dep => !inputs.includes(dep))) {
      throw new Error(path + ' unresolved imports: ' + m.missing.join(', '));
    }
    return {
      path, name, aliases: unique(aliases), role, module: m.path, profiles, llps,
      imports: m.imports, callers: imports.map(item => item.path), dependencies: m.dependencies,
      inputs, specifier, expected, fixture, properties: cfg ? [...config.properties.keys()] : [],
      bounds: cfg ? config.rest : [],
      exclusions: role === 'proof' ? ['No verifier or unbounded result is supplied by a finite example.']
        : role === 'diagnostic' ? ['Engine behavior only.']
        : acceptsObservations(fixture) ? ['Same-shape observations accepted. No fresh runtime capture or public assumption.']
        : fixture ? ['Fixed input only. No fresh runtime capture or public assumption.']
        : !cfg && contract?.publicLibraryInterface ? ['Only the listed relations under their declared premises.']
        : ['Inspection and model checking grant no library assumptions.'],
      admitted: !cfg && contract?.publicLibraryInterface === true,
      relations: !cfg && contract?.publicLibraryInterface ? contract.admittedRelations : [],
      ...(proof && { proof: { adjacent: proof.path, libraries: m.missing, obligations: m.obligations,
        provenance: 'llp/0176-flight-surplus-client-refinement.explainer.md', verification: 'source only' } }),
    };
  });
  const aliases = new Map();
  for (const row of rows) {
    for (const key of row.aliases) {
      if (!aliases.has(key)) aliases.set(key, []);
      aliases.get(key).push(row);
    }
  }
  return { rows, aliases };
}

// Accept earlier spellings at input boundaries only. A path advertised by
// the catalogue must always point into the installed package.
const moved = new Map([
  ['tree/l0/root-schedule/ScheduleBoundary.tla', 'tree/l0/scheduler/ScheduleBoundary.tla'],
  ['tree/l4/flight-wire/FlightClientContract.tla', 'tree/l4/flight-client/FlightClientContract.tla'],
  ['tree/l4/flight-wire/FlightServerContract.tla', 'tree/l4/flight-server/FlightServerContract.tla'],
]);
// Resolve historical evidence keys in both direct lookups and navigation walks.
for (const [from, to] of [['0001', '0485'], ['0002', '0479'], ['0003', '0486'], ['0004', '0487'], ['0478', '0487']]) {
  for (const prefix of ['', 'llp:', 'rule:']) moved.set(prefix + from, prefix + to);
}
for (const name of ['LinkedRuntimeTrace.tla', 'QueueRuntimeTrace.tla', 'RootRuntimeTrace.tla']) {
  moved.set('scripts/joint-runtime/' + name, 'src/models/replay/joint-runtime/' + name);
}
for (const name of ['FlightCollectionRowBoundary.tla', 'actual.cfg']) {
  for (const prefix of ['docs/support/', 'conformance/']) {
    moved.set(prefix + 'flight-collection-row-boundary/' + name,
      'conformance/flight/flight-collection-row-boundary/' + name);
  }
}

export function canonicalModelKey(key) {
  const prefix = key.startsWith('model:') ? 'model:' : '';
  const path = key.slice(prefix.length).split('#',1)[0];
  const current = moved.get(path);
  return current ? prefix + current + key.slice(prefix.length + path.length) : key;
}

let inventory;
export function modelCatalogue() {
  return structuredClone((inventory ??= build()).rows);
}

export function findModels(key) {
  key = canonicalModelKey(key);
  const aliases = (inventory ??= build()).aliases;
  const matches = aliases.get(key) ?? (key.startsWith('model:') ? aliases.get(key.slice(6)) : undefined);
  return structuredClone(matches ?? []);
}

export function model(key) {
  const matches = findModels(key);
  if (!matches.length) {
    throw new Error('Unknown model ' + key + '. Use a path or unambiguous alias from modelCatalogue() in react-tla/models.');
  }
  if (matches.length === 1) return matches[0];
  const module = matches.find(item => item.path.endsWith('.tla'));
  if (module && matches.every(item => item.module === module.path)) return module;
  throw new Error('Ambiguous model ' + key + '. Choose ' + matches.map(item => item.path).join(', '));
}

export function resolveModel(key) {
  return join(root, model(key).path);
}
