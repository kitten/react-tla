import { createHash } from 'node:crypto';
import { join, relative } from 'node:path';
import { modelVerdict, stateCounts } from '../../checker/check-report.mjs';
import { ledgers } from '../verification/llps.mjs';
import { moduleIndex, moduleLibraries, read } from '../../checker/specs.mjs';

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
