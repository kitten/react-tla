import { readFileSync, writeFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tlaTraceValue, withScratch } from '../../../kit/host-replay.mjs';
import { parseValue } from '../engine/model-check.mjs';
import { parseViolation } from '../../checker/check-report.mjs';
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
    const run = checkModule(module, config, dir, 1, libraries);
    return { run, witness: jointWitness(run, probe, rows, inspect, invariant) };
  });
}

// LLP 0462. A single action can report cleanup and the corresponding
// publication or passive setup. Neither half is a separate model state.
function observedWord(frames, rows, prefix) {
  let observed = 0;
  for (const [index, frame] of frames.entries()) {
    const bindings = [...frame.matchAll(/^\/\\ observed = (.*)$/gm)];
    if (bindings.length !== 1 || !/^(0|[1-9]\d*)$/.test(bindings[0][1])) return false;
    const current = Number(bindings[0][1]);
    if (prefix && observed === rows.length) return false;
    if (current !== observed) {
      const op = rows[observed]?.[0];
      const pair = op === 'layout-clean' ? 'publish' : op === 'passive-clean' ? 'passive' : undefined;
      if (index === 0 || (pair && rows[observed + 1]?.[0] !== pair) ||
          current !== observed + (pair ? 2 : 1)) return false;
    }
    observed = current;
  }
  return observed === rows.length;
}

function tuple(value) {
  if (value?.functionClass !== 'tuple') throw new TypeError('Expected a sequence');
  return value.range;
}

// LinkedRuntimeTrace compares complete turn and publication sequences
// in the terminal state. It has no observation cursor.
function linkedWord(frame, [turns, words], inspect) {
  function binding(name) {
    const matches = frame.split(/^\/\\ /m).filter(line => line.startsWith(name + ' = '));
    if (matches.length !== 1) throw new Error('Missing or duplicate ' + name);
    return parseValue(matches[0].slice(name.length + 3));
  }
  try {
    const publications = tuple(binding('commits')).map(commit => {
      const ids = commit.domain.indexOf('ids');
      return tuple(commit.range[ids]);
    });
    return isDeepStrictEqual(publications, words) &&
      (!inspect || isDeepStrictEqual(tuple(binding('turns')).map(tuple), turns));
  } catch {
    return false;
  }
}

export function jointWitness(run, probe, rows, inspect, invariant = 'WitnessAbsent') {
  const violation = parseViolation(run);
  if (violation?.section !== 'INVARIANT' || violation.property !== invariant || violation.states < 2) return false;
  const trace = run.output.split(/^[\d,]+ states generated,/m)[0];
  const frames = trace.split(/^State \d+: .+$/m).slice(1);
  if (frames.length !== violation.states) return false;
  if (probe === 'LinkedRuntimeTrace') return linkedWord(frames.at(-1), rows, inspect);
  return observedWord(frames, rows, invariant === 'PrefixAbsent');
}
