import { createHash } from 'node:crypto';
import { join, relative } from 'node:path';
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
