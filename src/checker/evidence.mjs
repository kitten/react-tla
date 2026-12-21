import {readConfig} from './parse-config.mjs';
import {createHash} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import {existsSync, readFileSync} from 'node:fs';
import {basename, delimiter, dirname, join, resolve} from 'node:path';
import {jointBinding} from '../composition/joint-profiles.mjs';
import {moduleCode} from '../contracts/module-code.mjs';

// @ref LLP 0450#b1
// Metadata lives on the actual invocation. A copied result cannot attest to the files checked.
const runs = new WeakMap();
const witnessBases = new WeakMap();
const configurations = new WeakMap();
const captures = new WeakMap();
const replays = new WeakMap();
const hash = value => createHash('sha256').update(value).digest('hex');

function normalizedConfig(text) {
  // Preserve spaces inside string constants.
  return (text.match(/"(?:[^"\\]|\\.)*"|\\\*[^\n]*|\w+|<-|\S/g) ?? [])
    .filter(part => !part.startsWith('\\*')).join(' ');
}

export function libraryPaths(args) {
  const flag = '-DTLA-Library=';
  return args.filter(arg => arg.startsWith(flag)).flatMap(arg => arg.slice(flag.length).split(delimiter)).filter(Boolean);
}

// The entry module and all transitive imports share the same search path,
// even when the entry itself is found in a library.
export function moduleSearch(tla, cwd, libraries) {
  const dirs = [dirname(resolve(cwd ?? '.', tla)), ...libraries.map(dir => resolve(cwd ?? '.', dir))];
  return name => dirs.map(dir => join(dir, name + '.tla')).find(path => existsSync(path));
}

function withoutWitness(source) {
  const start = source.search(/-{4,}\s*MODULE\b/);
  if (start < 0) return;
  // The outer footer can precede an epilogue. Locate its line in the
  // code, then remove just the assertion from the original bytes.
  const body = source.slice(start);
  const code = moduleCode(body).split('\n');
  const extra = /^[ \t]*(\w+)[ \t]*==/.exec(code.at(-2) ?? '');
  if (!extra) return;
  const lines = body.split('\n');
  if (!/^[ \t]*={4,}/.test(lines[code.length - 1])) return;
  lines.splice(code.length - 2, 1);
  return {property: extra[1], digest: hash(source.slice(0, start) + lines.join('\n'))};
}

export function checkedFiles(tla, config, cwd, libraries, imports, readInput = readFileSync) {
  try {
    const find = moduleSearch(tla, cwd, libraries);
    const root = find(basename(tla, '.tla'));
    if (!root) return null;
    const sources = new Map();
    let joint, witnessBase;
    function visit(path) {
      if (sources.has(basename(path))) return;
      const source = readInput(path, 'utf8');
      sources.set(basename(path), hash(source));
      if (path === root) {
        // A caller may append a reachability assertion immediately before
        // the closing delimiter without modifying the model it observes.
        witnessBase = withoutWitness(source);
        const binding = jointBinding(basename(path, '.tla'), source);
        if (binding) joint = {group: binding.group, bound: binding.bound, observations: hash(binding.suffix)};
      }
      for (const dependency of imports(source)) {
        const file = find(dependency);
        if (file) visit(file);
      }
    }
    visit(root);
    const text = readInput(resolve(cwd ?? '.', config), 'utf8');
    const parsed = readConfig(text);
    const files = {...(joint ? {joint} : {}), properties: Object.fromEntries(parsed.properties), model: basename(root, '.tla'), sources: Object.fromEntries([...sources].sort()),
      config: hash(text), bounds: hash(normalizedConfig(parsed.rest.join('\n')))};
    configurations.set(files, parsed);
    if (witnessBase) witnessBases.set(files, witnessBase);
    return files;
  } catch {
    // Checker diagnostics still own missing inputs and unsupported command forms.
    return null;
  }
}

// Config and timing annotations can be added after an invocation. The
// diagnostic and replay evidence itself must still describe that invocation.
const snapshots = new WeakMap();
const diagnostic = run => [run?.status, run?.output, run?.error, run?.signal];

function replaySnapshot(result) {
  const checks = result.runs;
  return [
    result.accepted, result.rows, result.lastKind, result.drainedCount,
    result.reactVersion, result.expectedReactVersion, result.loadedReactVersion,
    result.reactTlaRevision, result.versionMatch, result.rejectedTampered,
    result.states?.generated, result.states?.distinct, result.verdict?.pass,
    result.cursor, result.cursorStart, diagnostic(result.acceptance),
    diagnostic(result), diagnostic(checks?.pristine), diagnostic(checks?.accepted),
    diagnostic(checks?.rejected),
    Object.entries(checks?.faults ?? {}).map(([key, run]) => [key, diagnostic(run)]),
  ];
}

export function invalidEvidence(result) {
  const saved = snapshots.get(result);
  // External diagnostics have no snapshot. An in-process invocation whose
  // inputs could not be read must never fall back to external grading.
  if (saved === undefined) return false;
  if (!runs.has(result) && !replays.has(result)) return true;
  return !isDeepStrictEqual(saved, replays.has(result)
    ? replaySnapshot(result) : diagnostic(result));
}

export function checkedSelection(run) {
  const files = runs.get(run);
  return files && new Map(Object.entries(files.properties));
}

// @ref LLP 0458#b2
// Keep the directives private. A supplied config may supplement the
// recorded configuration but cannot replace the checks actually run.
export function checkedConfigs(pristine, alternates) {
  return [pristine, ...alternates].flatMap(run => {
    const config = configurations.get(runs.get(run));
    return config ? [structuredClone(config)] : [];
  });
}

// @ref LLP 0483#check-your-own-library-model
// The audit may include other callers in the same directory. Match the
// entry and each local source it actually loaded, including helper files.
export function auditedCaller(run, sources, dependencies) {
  const checked = runs.get(run);
  if (!checked) return true;
  if (!sources.has(checked.model + '.tla')) return false;
  for (const [name, digest] of Object.entries(checked.sources)) {
    const source = dependencies.get(name) ?? sources.get(name);
    if (source === undefined || digest !== hash(source)) return false;
  }
  return true;
}

// A library or word replay knows exactly which wrapper and config it
// staged. An original checker invocation must have run those bytes.
export function checkedReplayStage(run, model, source, config, modules = {}) {
  const files = runs.get(run);
  return !invalidEvidence(run) && (!files || (files.model === model &&
    files.sources[model + '.tla'] === hash(source) && files.config === hash(config) &&
    Object.entries(modules).every(([name, content]) =>
      !Object.hasOwn(files.sources, basename(name)) || files.sources[basename(name)] === hash(content))));
}

// Render the tampered word into the entry module. The acceptance
// configuration and the observer's dependencies must remain unchanged.
export function sameWordProfile(accepted, rejected) {
  const base = runs.get(accepted);
  const other = runs.get(rejected);
  if (!base || !other) return true;
  const root = base.model + '.tla';
  return base.model === other.model && base.config === other.config &&
    isDeepStrictEqual(base.sources, {...other.sources, [root]: base.sources[root]});
}

export function pristineWitness(pristine, witness, property) {
  const base = runs.get(pristine);
  const other = runs.get(witness);
  if (!base || !other) return undefined;
  if (base.model !== other.model || base.bounds !== other.bounds ||
      other.properties[property] !== 'INVARIANT') return false;
  if (isDeepStrictEqual(base.sources, other.sources)) return true;
  const extra = witnessBases.get(other);
  return extra?.property === property &&
    isDeepStrictEqual(base.sources, {...other.sources, [other.model + '.tla']: extra.digest});
}

export function isolationMismatch([pristine, target, complement], property, section, selection) {
  const all = selection(pristine);
  const only = selection(target);
  const rest = selection(complement);
  if (all && (all.size < 2 || all.get(property) !== section))
    return 'pristine selection to include the target and an independent property';
  if (only && (only.size !== 1 || only.get(property) !== section))
    return 'target config to select only ' + property;
  if (rest) {
    all?.delete(property);
    if (!rest.size || rest.has(property) || (all && !isDeepStrictEqual(rest, all)))
      return 'complement to select all remaining pristine properties and no others';
  }
  const mutant = runs.get(target);
  const other = runs.get(complement);
  if (mutant && other && (mutant.model !== other.model || mutant.bounds !== other.bounds ||
      !isDeepStrictEqual(mutant.sources, other.sources)))
    return 'target and complement to check the same mutant and bounds';
}

export function rememberRun(result, files) {
  snapshots.set(result, diagnostic(result));
  if (files) runs.set(result, files);
  return result;
}

export function rememberCapture(rows, artifact, inputs) {
  captures.set(rows, {artifact, inputs: [...inputs]});
}

export function rememberReplay(result, {rows, model, word, projection, properties, run, tampered}) {
  const capture = captures.get(rows);
  snapshots.set(result, replaySnapshot(result));
  replays.set(result, {
    model, projection: projection ?? 'not stated', properties: [...properties],
    artifact: capture?.artifact ?? null, inputs: capture?.inputs ?? [], word: hash(word),
    files: runs.get(run) ?? null, revision: result.reactTlaRevision, reactVersion: result.reactVersion,
    distinctTamper: tampered === undefined ? null : tampered !== word,
  });
  return result;
}

export function correspondence({pristine, alternates, replay, replayMapping, modelFiles}, properties, projection, revision, config) {
  const warnings = [];
  const bounds = new Map();
  const outputs = new Map();
  const files = [pristine, ...alternates].map((run, i) => {
    const recorded = invalidEvidence(run) ? undefined : runs.get(run);
    // Unattributed equal output is suspicious but cannot establish which bound ran.
    if (typeof run?.output === 'string' && run.output) {
      const fingerprint = hash(run.status + '\n' + run.output);
      const previous = outputs.get(fingerprint);
      if (previous && (!recorded || !previous.recorded))
        warnings.push('Duplicate solver output in profiles ' + previous.index + ' and ' + (i + 1) +
          ' (unverified copy or coincident output)');
      if (!previous) outputs.set(fingerprint, {index: i + 1, recorded});
    }
    const cfg = i ? run?.config : config;
    const text = typeof cfg === 'string' && cfg.endsWith('.cfg') && existsSync(cfg) ? readFileSync(cfg,'utf8') : cfg;
    const declared = typeof text === 'string' ? readConfig(text) : text;
    const rest = declared?.rest;
    const synthetic = Array.isArray(rest) ? normalizedConfig(rest.join('\n')) : null;
    // The generator substitutes the actual bound in the module. Keep
    // comparing the config separately, including all its other directives.
    const configKey = recorded?.bounds ?? (synthetic === null ? null : hash(synthetic));
    const key = recorded?.joint
      ? hash(JSON.stringify([configKey, recorded.joint.group, recorded.joint.bound]))
      : configKey;
    if (!recorded) warnings.push('Unverified model files for profile ' + (i + 1));
    if (recorded) {
      for (const property of properties) {
        const checked = recorded.properties[property];
        if (!Object.hasOwn(recorded.properties, property) || checked !== declared?.properties?.get?.(property))
          warnings.push('Unverified property ' + property + ' in profile ' + (i + 1));
      }
    }
    if (recorded && synthetic !== null && hash(synthetic) !== configKey)
      warnings.push('Declared configuration differs from checked profile ' + (i + 1));
    if (key && bounds.has(key)) warnings.push('Duplicate profile bounds ' + (i + 1) + ' and ' + bounds.get(key));
    else if (key) bounds.set(key, i + 1);
    return recorded ?? null;
  });
  if (files[0]) {
    const name = files[0].model + '.tla';
    const root = Array.isArray(modelFiles) ? modelFiles.find(file => typeof file === 'string' && basename(file) === name)
      : typeof modelFiles === 'string' ? join(modelFiles, name) : undefined;
    if (modelFiles) {
      let digest;
      try { if (root) digest = hash(readFileSync(root)); } catch { /* reported below */ }
      if (digest !== files[0].sources[name])
        warnings.push('Audited module differs from checked model or could not be located');
    }
    function comparableSources(file) {
      // Normalize only a recognized generated header. Retain all the
      // dependency hashes and the caller's complete observation suffix.
      return JSON.stringify(file.joint ? {...file.sources, [file.model + '.tla']: file.joint.observations} : file.sources);
    }
    for (const [index, other] of files.entries()) {
      if (other && comparableSources(other) !== comparableSources(files[0]))
        warnings.push('Different model sources in profile ' + (index + 1));
    }
  }
  const trace = invalidEvidence(replay) ? undefined : replays.get(replay);
  const mappings = [];
  if (replay !== undefined) {
    if (!trace) warnings.push('Unverified replay manifest');
    if (trace?.distinctTamper === null) warnings.push('No tampered word supplied');
    if (trace?.distinctTamper === false) warnings.push('Tampered word encodes identically to the original');
    for (const property of properties) {
      const map = replayMapping?.[property];
      const missing = [];
      if (!files[0] || map?.model !== files[0].model) missing.push('model');
      if (!trace?.files || map?.observer !== trace.model) missing.push('observer');
      if (!trace?.properties.includes(map?.property) || !trace.files ||
          !Object.hasOwn(trace.files.properties, map.property) ||
          !files[0] || !Object.hasOwn(files[0].properties, property)) missing.push('property');
      if (!trace || projection === 'not stated' || projection !== trace.projection) missing.push('projection');
      if (!trace?.inputs.length || JSON.stringify(map?.inputs) !== JSON.stringify(trace.inputs)) missing.push('input schedule');
      if (!trace?.artifact || trace.artifact !== map?.artifact) missing.push('artifact');
      if (!revision || revision !== trace?.revision) missing.push('revision');
      if (missing.length) warnings.push('Unmatched replay for ' + property + ' (' + missing.join(', ') + ')');
      mappings.push({property, replayProperty: map?.property ?? null, status: missing.length ? 'unmatched' : 'caller mapping'});
    }
  }
  return {files: structuredClone(files), distinctBounds: bounds.size, replay: structuredClone(trace ?? null), mappings, warnings};
}
