import { createHash } from 'node:crypto';
import { copyFileSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { reachedTraceAcceptance, tlaTraceValue, withScratch } from '../../kit/host-replay.mjs';
import { deriveTraceTypes } from '../../harness/trace/trace-types.mjs';
import { checkerFinishes, searchCountsAgree, searchResumed } from '../../kit/replay-validation.mjs';
import { checkedSelection, invalidEvidence } from '../checker/evidence.mjs';
import { completed, headline, modelVerdict, parseViolation, stateCounts } from '../checker/check-report.mjs';
import { checkModuleAsync } from '../checker/checker.mjs';
import { read, readConfig } from '../checker/specs.mjs';
import { acceptsObservations, model, root } from './assets.mjs';
import { traceVerifier } from './replay/joint.mjs';

export { modelCatalogue, findModels, resolveModel } from './assets.mjs';

const joint = {
  LinkedRuntimeTrace: ['composition-queue/QueueComposition', 'CONSTANT Linked = TRUE'],
  QueueRuntimeTrace: ['composition-queue/QueueComposition', 'CONSTANT Linked = FALSE'],
  RootRuntimeTrace: ['composition-root/RootComposition', 'CONSTANTS\nWord <- ReplaceWord\nMaxAttempts = 2\nStoreValue = 0'],
};

function profile(key, selected) {
  const asset = model(key);
  if (asset.proof) throw new Error('Proof source only. Adjacent finite example: ' + asset.proof.adjacent);
  const path = selected === undefined
    ? asset.profiles.find(path => path === asset.module.replace(/\.tla$/, '.cfg')) ?? asset.profiles[0]
    : model(selected).path;
  if (!path || !asset.profiles.includes(path)) throw new Error('No matching executable profile for ' + asset.path);
  return model(path);
}

function inputFor(row) {
  const name = basename(row.module, '.tla');
  if (!row.fixture) throw new Error('No replay fixture for ' + row.path);
  const path = 'src/models/data/fixtures/' + name + '.json';
  const text = read(join(root, path));
  if (createHash('sha256').update(text).digest('hex') !== row.fixture.sha256) {
    throw new Error('Changed observation fixture ' + path);
  }
  const observations = JSON.parse(text);
  const fields = value => Array.isArray(value) ? 'sequence' : typeof value === 'object'
    ? Object.keys(value).sort().join(',') : typeof value;
  const schema = { model: name, kind: row.fixture.kind, shape: fields(observations),
    ...(Array.isArray(observations) && { items: [...new Set(observations.map(fields))] }) };
  return { ...row.fixture, schema, path, observations };
}

export function modelFixture(key) {
  return inputFor(profile(key));
}

function validate(value, sample) {
  if (Array.isArray(sample)) {
    if (!Array.isArray(value) || value.length !== sample.length) throw new TypeError('Expected the recorded sequence shape');
    for (let i = 0; i < sample.length; i++) validate(value[i], sample[i]);
  } else if (typeof sample === 'object') {
    if (!value || Object.getPrototypeOf(value) !== Object.prototype ||
        Object.keys(value).length !== Object.keys(sample).length) throw new TypeError('Unexpected observation fields');
    for (const key of Object.keys(sample)) validate(value[key], sample[key]);
  } else if (typeof value !== typeof sample || (typeof value === 'number' && !Number.isSafeInteger(value))) {
    throw new TypeError('Unexpected observation type');
  }
}

function replace(text, from, to) {
  if (text.split(from).length !== 2) throw new Error('Expected one template binding for ' + from);
  return text.replace(from, () => to);
}

// Keep the source template in the check. Only the runner's observation
// operators and the symbols that they bind come from the fixed capture.
function session(name, source, word) {
  if (name === 'TraceFlightServer') return replace(source, '\n====', '\nObservations == ' + word + '\nInternal == FALSE\n====');
  if (name === 'TraceFlightClient') {
    return replace(source.replace('CONSTANTS Words, Grey\n', ''), '\nTraceInit ==',
      '\nWords == ' + word + '\nGrey == FALSE\nTraceInit ==');
  }
  const template = replace(source, 'CONSTANTS Width, Tokens, Escapes, Budget, InputTokens, Words', 'CONSTANTS Width, Budget');
  const tokens = 'Tokens == {"$pear", "left", "$right"}\nEscapes == {"$pear", "$right"}\nInputTokens == <<"$pear", "left", "$right">>\n';
  return replace(replace(template, '\nW ==', '\n' + tokens + 'W =='), '\nInit ==', '\nWords == ' + word + '\nInit ==');
}

function bind(dir, row, input, config) {
  const name = basename(row.module, '.tla');
  let entry = name;
  const put = (module, source) => writeFileSync(join(dir, module + '.tla'), source);
  const source = read(join(root, row.module));
  const data = input?.observations;
  put(name, source);
  switch (input?.kind) {
    case 'module':
      put(input.inputs[0], data.observation);
      if (input.inputs.includes('TraceTypes')) put('TraceTypes', deriveTraceTypes().tla);
      config ??= data.config;
      break;
    case 'literal':
    case 'witness': {
      const hook = name === 'DevToolsHookTrace';
      if (hook) config = replace(config, 'Roots = {}', 'Roots = {"a", "b", "c", "fiber1", "fiber2", "fiber3", "fiber4"}');
      const witness = input.kind === 'literal' ? data : tlaTraceValue(data);
      entry = 'Probe';
      put(entry, '---- MODULE Probe ----\nEXTENDS ' + name + (hook ? ', TLC' : '') + '\nWitness == ' + witness + '\n====\n');
      break;
    }
    case 'session':
      put(name, session(name, source, data));
      break;
    case 'bounded':
      if (data.profiles) {
        const line = source.match(/^Profiles == .*$/m)?.[0];
        if (!line) throw new Error('Missing generated profile binding');
        put(name, replace(source, line, 'Profiles == ' + data.profiles));
      }
      config = data.config;
      break;
  }
  if (!config) throw new Error('Missing configuration for ' + row.path);
  return { config, entry };
}

function engineDiagnostic(output, first) {
  const diagnostic = 'In evaluation, the identifier microtasks is either undefined or not an operator.';
  const wasm = first === 'Error: error ' + diagnostic;
  if (!wasm && first !== 'Error: TLC threw an unexpected exception.') return false;
  const headers = [...output.matchAll(/^(?:TLC2 Version .*everystate |everystate \S+ \(WebAssembly,)/gm)];
  const errors = output.match(/^[ \t]*Error:.*$/gm) ?? [];
  if (errors.length !== (wasm ? 1 : 2) || (!wasm && errors[1] !== 'Error: The behavior up to this point is:')) return false;
  const frames = [...output.matchAll(/^State\b.*$/gm)];
  const summaries = [...output.matchAll(/^[ \t]*[\d,]+ states generated, .*$/gm)];
  if (frames.length !== 1 || frames[0][0] !== 'State 1: <Initial predicate>' ||
      summaries.length !== 1 || summaries[0][0] !== '1 states generated, 1 distinct states found, 0 states left on queue.') return false;
  const start = output.indexOf(first);
  const finish = checkerFinishes(output);
  if (headers.length !== 1 || headers[0].index >= start || headers[0][0].startsWith('everystate ') !== wasm ||
      finish?.length !== 1 || searchResumed(output, start) || output.indexOf(errors.at(-1)) >= frames[0].index ||
      frames[0].index >= summaries[0].index || !searchCountsAgree(output, 1, 1)) return false;
  if (!wasm && !output.slice(start, output.indexOf(errors[1])).split(/\r?\n/).includes(': ' + diagnostic)) return false;

  // InstancePrime.Init fixes all four variables. Neither engine emits a
  // loop or additional bindings anywhere else in this diagnostic.
  const prefix = output.slice(0, frames[0].index);
  if (/^[ \t]*(?:Back to state\b|Stuttering\b|(?:\/\\ )?\w+ = |The depth of )/m.test(prefix)) return false;
  const bindings = output.slice(frames[0].index + frames[0][0].length, summaries[0].index).split(/\r?\n/).filter(Boolean);
  const expected = new Set(['v', 'w', 'microtasks', 'mint'].map(name => '/\\ ' + name + ' = 0'));
  if (!bindings.every(line => expected.delete(line)) || expected.size) return false;
  const tail = output.slice(summaries[0].index + summaries[0][0].length, finish[0].index).trim();
  return tail === (wasm ? '' : 'The depth of the complete state graph search is 1.');
}

export function gradeModel(result, expected, search) {
  const { status, output } = result;
  const measured = stateCounts(output);
  const states = measured.distinct;
  const first = headline(output);
  const failure = first.match(/^Error: (Invariant|Action property|Temporal property) (\w+(?:!\w+)*) (?:is|was) violated(?:\.| by the initial state:)$/);
  const violation = failure?.[2];
  const failed = !invalidEvidence(result) && !result.error && !result.signal && !completed.test(output);
  const abbreviated = output.trim().split(/\r?\n/, 3);
  const shortTrace = abbreviated.length === 2 && !checkedSelection(result) &&
    abbreviated[0] === first && /^State 1: <[^>]+>$/.test(abbreviated[1]);
  const kind = expected === 'Drains' ? 'Temporal property' : 'Invariant';
  const coverage = search === undefined ||
    (search?.generated === measured.generated && search?.distinct === measured.distinct);
  const matched = expected === 'pass' ? coverage && modelVerdict(result).pass
    : expected === 'diagnostic' ? failed && status === 75 && engineDiagnostic(output, first)
    : failed && status === (kind === 'Invariant' ? 12 : 13) && failure?.[1] === kind && violation === expected &&
      (shortTrace || parseViolation(result)?.property === expected);
  const verdict = !matched ? 'unexpected' : expected === 'pass' ? 'passed' : expected === 'diagnostic' ? 'engine-diagnostic'
    : ['WitnessAbsent', 'NeverAccepted'].includes(expected) ? 'witness' : 'expected-violation';
  return { matched, verdict, expected, violation, states, status, output };
}

export async function runModel(key, options = {}) {
  const row = profile(key, options.profile);
  const name = basename(row.module, '.tla');
  const input = row.fixture && inputFor(row);
  const supplied = Object.hasOwn(options, 'observations');
  if (supplied) {
    if (!acceptsObservations(input)) throw new TypeError('This profile accepts fixed inputs only');
    validate(options.observations, input.observations);
    input.observations = options.observations;
  }
  if (input && (!input.observations || Object.keys(input.observations).length === 0)) throw new Error('No observations');
  if (options.collection && row.role !== 'collection') throw new TypeError('Select the collection boundary');
  let expected = row.expected;
  let properties = row.properties;
  let jointWitness;
  const result = await withScratch('react-tla-model-', async dir => {
    if (row.role === 'joint') {
      const [base, constants] = joint[name];
      properties = ['WitnessAbsent'];
      const checked = traceVerifier(base, name, constants)(input.observations, true);
      jointWitness = checked.witness;
      return checked.run;
    }
    for (const dep of row.dependencies) copyFileSync(join(root, dep), join(dir, basename(dep)));
    const raw = row.path.endsWith('.cfg') ? read(join(root, row.path)) : undefined;
    const bound = bind(dir, row, input, raw);
    let config = bound.config;
    if (row.role === 'collection' && options.collection && options.collection !== 'actual') {
      config = replace(config, 'INVARIANT Publication', 'INVARIANTS Publication Identity');
      if (options.collection === 'identity') expected = 'Identity';
      else if (options.collection === 'registered') config = replace(config, 'RegisterBare = FALSE', 'RegisterBare = TRUE');
      else throw new TypeError('Unknown collection profile');
    }
    properties = [...readConfig(config).properties.keys()];
    writeFileSync(join(dir, 'Check.cfg'), config);
    return checkModuleAsync(bound.entry + '.tla', 'Check.cfg', dir, 1);
  });
  // Passing replay fixtures have a fixed shape. Require their entire recorded
  // search even for caller-supplied observations with that same shape.
  const replay = input && input.kind !== 'bounded' && expected === 'pass';
  if (replay && !input.search) throw new Error('Missing replay counts for ' + name);
  const grade = gradeModel(result, expected, replay ? input.search : undefined);
  if (expected === 'NeverAccepted' && !input?.word) throw new Error('Missing replay cursor for ' + name);
  if ((expected === 'NeverAccepted' && !reachedTraceAcceptance(result, input.word)) ||
      (expected === 'WitnessAbsent' && !jointWitness)) {
    grade.matched = false;
    grade.verdict = 'unexpected';
  }
  return { ...grade, module: row.module, profile: row.path, properties,
    origin: supplied ? 'supplied' : input ? 'fixture' : 'model', fixture: input?.path };
}

export { gradeIncident, replayLadder, reproduceIncident } from './incidents.mjs';
