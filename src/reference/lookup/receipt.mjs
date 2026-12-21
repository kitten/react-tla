import { createHash } from 'node:crypto';
import { join, relative } from 'node:path';
import { modelVerdict, stateCounts } from '../../checker/check-report.mjs';
import { ledgers } from '../verification/llps.mjs';
import { isManualConfig, moduleIndex, moduleLibraries, read } from '../../checker/specs.mjs';

// Bind new model-check receipts to the effective configuration and transitive TLA inputs.
// Older ledgers predate these fingerprints and remain attributed snapshots.
export function receiptInputs(root) {
  const tree = join(root, 'tree');
  const index = moduleIndex(tree);
  const engine = 'everystate@' + JSON.parse(read(join(root, 'package.json'))).dependencies.everystate;
  return ({ cfg, tla, properties }) => {
    const closure = [];
    moduleLibraries(tree, index, tla, closure);
    const files = [cfg, ...closure].map(path => relative(root, path).replaceAll('\\', '/')).sort();
    const inputs = files.map(file => [file, read(join(root, file))]);
    const sha256 = createHash('sha256').update(JSON.stringify(inputs)).digest('hex');
    return { engine, sha256, properties: [...properties.keys()] };
  };
}

// Ledgers are chronological. A later rerun supersedes the earlier bound for
// the same configuration, including profiles with identical module names.
export function recordedSearches(root) {
  const searches = new Map();
  for (const ledger of ledgers) {
    for (const line of read(join(root, 'conformance', ledger)).trim().split('\n')) {
      const row = JSON.parse(line);
      if (row.cfg.startsWith('tree/')) searches.set(row.cfg, row);
    }
  }
  return searches;
}

// A receipt can certify counts only for a profile we actually still run.
// The table also binds each property to every primary and alternate config.
export function checkedSearches(root, specs, addon) {
  const searches = recordedSearches(root);
  const local = file => relative(root, file).replaceAll('\\', '/');
  const selected = cfg => (addon ? cfg.startsWith('tree/addons/' + addon + '/')
    : cfg.startsWith('tree/') && !cfg.startsWith('tree/addons/')) &&
    !cfg.endsWith('.trace.cfg') && !isManualConfig(cfg);
  const declared = new Map();
  for (const line of read(join(root, 'conformance/bound-table.tsv')).trim().split('\n').slice(1)) {
    const [property, , profiles, , , , section] = line.split('\t');
    for (const cfg of profiles.split(', ')) {
      if (!selected(cfg)) continue;
      if (!declared.has(cfg)) declared.set(cfg, new Map());
      declared.get(cfg).set(property, section);
    }
  }
  const actual = new Map(specs.map(spec => [local(spec.cfg), spec]));
  for (const cfg of new Set([...searches.keys(), ...declared.keys(), ...actual.keys()])) {
    if (!selected(cfg)) continue;
    const spec = actual.get(cfg);
    if (!spec || !searches.has(cfg) || !declared.has(cfg))
      throw new Error(cfg + ': missing configuration, recorded search or property inventory');
    const expected = declared.get(cfg);
    const configured = new Map([...spec.properties].map(([key, kind]) => [local(spec.tla) + '#' + key, kind]));
    for (const property of new Set([...expected.keys(), ...configured.keys()])) {
      if (expected.get(property) !== configured.get(property))
        throw new Error(cfg + ': configured property differs from bound-table.tsv: ' + property);
    }
  }
  return searches;
}

export function searchVerdict(result, receipt) {
  const verdict = modelVerdict(result);
  if (!verdict.pass) return verdict;
  if (!receipt || receipt.verdict !== 'pass' || receipt.status !== 0)
    return { pass: false, expected: 'a recorded passing search for this configuration' };
  const counts = stateCounts(result.output);
  if (counts.generated === receipt.generated && counts.distinct === receipt.distinct) return verdict;
  return {
    pass: false,
    expected: `recorded bound of ${receipt.generated} generated, ${receipt.distinct} distinct states for ${receipt.cfg}`,
  };
}
