import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tlaTraceValue, withScratch } from '../../../kit/host-replay.mjs';
import { checkModule } from '../../checker/checker.mjs';
import { moduleIndex, moduleLibraries } from '../../checker/specs.mjs';

const tree = fileURLToPath(new URL('../../../tree', import.meta.url));
let index;

export function traceVerifier(model, probe, constants) {
  const modelFile = join(tree, 'l2', model + '.tla');
  const libraries = [dirname(modelFile), ...moduleLibraries(tree, index ??= moduleIndex(tree), modelFile)];
  const module = probe + '.tla';
  const source = readFileSync(new URL('./joint-runtime/' + module, import.meta.url), 'utf8');
  return (rows, inspect, invariant = 'WitnessAbsent') => withScratch('joint-runtime-', dir => {
    if (!Array.isArray(rows) || !rows.length) throw new Error('A nonempty joint observation is required');
    const config = 'Trace.cfg';
    writeFileSync(join(dir, module), source.replace(
      'CONSTANTS Observations, Inspect', () =>
      `Observations == ${tlaTraceValue(rows)}\nInspect == ${inspect ? 'TRUE' : 'FALSE'}`,
    ));
    writeFileSync(join(dir, config), `INIT TraceInit
NEXT TraceNext
${constants}
CHECK_DEADLOCK FALSE
INVARIANT ${invariant}
`);
    return checkModule(module, config, dir, 1, libraries);
  });
}
