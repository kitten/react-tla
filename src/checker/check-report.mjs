import {invalidEvidence, auditedCaller, checkedConfigs, checkedSelection, correspondence, isolationMismatch, pristineWitness, sameWordProfile} from './evidence.mjs';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, lstatSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { completedModelCheck, reactTlaRevision as readRevision, recordedTraceOrigin } from '../../kit/host-replay.mjs';
import { checkerFinishes, completeWordCursor, finalReplayCounts, rejectedTamperedWord, releaseReactVersion, searchCountsAgree, searchResumed, temporalPhaseMatches } from '../../kit/replay-validation.mjs';
import { normalizeDeclaredPremises } from '../contracts/declared-premises.mjs';

const requireModule = createRequire(import.meta.url);
let specsModule;
let publicContractsModule;
const loadSpecs = () => (specsModule ??= requireModule('./specs.mjs'));
const loadPublicContracts = () => (publicContractsModule ??= requireModule('../contracts/public-contracts.mjs'));

// Standalone Flight checks take an explicit executable or an offline pnpm
// command. They don't load the suite's engine or module discovery settings.
export const offlineEverystate = ['pnpm', '--config.verify-deps-before-run=false', '--offline', 'exec', 'everystate'];

export function captureReplay(report, name, args, { mode, timeout, format, saveOnError }) {
  const run = spawnSync(process.execPath, args, {
    env: { ...process.env, NODE_ENV: mode }, encoding: 'utf8', timeout,
  });
  if (run.error && !saveOnError) throw run.error;
  writeFileSync(join(report, name + '.' + format), saveOnError ? run.stdout ?? '' : run.stdout);
  writeFileSync(join(report, name + '.err'), saveOnError ? run.stderr ?? '' : run.stderr);
  if (run.error) throw run.error;
  assert.equal(run.status, 0, run.stderr);
  return format === 'ndjson' ? run.stdout.trim().split('\n').map(line => JSON.parse(line)) : JSON.parse(run.stdout);
}

export function checkReplayLog(report, name, result, reject, lengths) {
  const { output } = result;
  writeFileSync(join(report, name + '.log'), output);
  assert(lengths.length && lengths.every(n => Number.isSafeInteger(n) && n > 0), 'Expected nonempty Flight words');
  if (reject) {
    const violation = parseViolation(result);
    assert.equal(violation?.property, 'Replay', output);
    assert(violation.states <= Math.max(...lengths) + 1, output);
    assert.match(headline(output), /^Error: Invariant Replay is violated(?:\.| by the initial state:)$/);
  } else {
    assert.ok(modelVerdict(result).pass, output);
    // Each fixture has its own initial state and one deterministic successor
    // per step, distinguished by its cursor even if every payload is equal.
    const states = lengths.reduce((sum, n) => sum + n + 1, 0);
    assert.deepEqual(stateCounts(output), { generated: states, distinct: states }, name + ' incomplete Flight replay');
  }
}

export function writeTrace(file, trace) {
  writeFileSync(file, trace.map(event => JSON.stringify(event)).join('\n') + '\n');
}

// A successful process exit alone cannot show that conform read every row.
function conformanceTrace(args, options, supplied) {
  const trace = args.indexOf('-trace');
  assert(trace >= 0 && trace === args.lastIndexOf('-trace'), 'Expected one conformance trace');
  const cwd = options?.cwd ?? '.';
  const file = resolve(cwd instanceof URL ? fileURLToPath(cwd) : cwd, args[trace + 1]);
  const text = readFileSync(file, 'utf8').trim();
  const rows = text.startsWith('[') ? JSON.parse(text) : text.split('\n').map(line => JSON.parse(line));
  if (supplied !== undefined) assert.deepEqual(rows, JSON.parse(JSON.stringify(supplied)), 'Trace file differs from supplied observations');
  const model = basename(args.at(-1), '.tla');
  // Legacy Flight recorders reserve index 0 for the unlogged initial
  // state. It contributes no observation before the first named action.
  const offset = model.startsWith('Flight') && rows[1]?.action &&
    JSON.stringify(rows[0]) === '{}' ? 1 : 0;
  const count = rows.length - offset;
  assert(count > 0, 'Expected a nonempty conformance trace');
  for (const [index, row] of rows.entries()) {
    if (index < offset) continue;
    // A logged initial snapshot can leave all fields open when followed
    // by an observed transition (Flight mixed object streams).
    if (!index && rows.length > 1 && model.startsWith('Flight') && JSON.stringify(row) === '{"state":{}}') continue;
    const state = row?.state;
    assert((typeof row?.action === 'string' && row.action.length) ||
      (state && typeof state === 'object' && !Array.isArray(state) && Object.keys(state).length),
      model + ': empty observation at index ' + index);
  }
  return {count, model};
}

function conformanceVerdict({count, model}, status, log) {
  const reports = log.split(/\r?\n/).map(line => line.trim()).filter(line => /^(?:Error:|Trace conforms:)/.test(line));
  assert.equal(reports.length, 1, log);
  if (status === 0) {
    const noun = count === 1 ? 'observation' : 'observations';
    assert.equal(reports[0], `Trace conforms: ${count} ${noun} matched; the recorded run is a behaviour of ${model}.`, log);
  } else {
    const refusal = reports[0].match(/^Error: Trace does not conform to (\w+): line [1-9]\d* \(observation ([1-9]\d*) of ([1-9]\d*)\) cannot be matched\.$/);
    assert(refusal && refusal[1] === model && Number(refusal[2]) <= count && Number(refusal[3]) === count, log);
  }
}

function conform(run, command, args, options, {logFile, trace} = {}) {
  const input = conformanceTrace(args, options, trace);
  const [bin, ...prefix] = Array.isArray(command) ? command : [command];
  const result = run(bin, [...prefix, 'conform', ...args], { encoding: 'utf8', ...options });
  const log = run === execFileSync ? String(result) : (result.stdout ?? '') + (result.stderr ?? '');
  if (logFile) writeFileSync(logFile, log);
  const status = run === execFileSync ? 0 : result.status;
  if (!result.error && !result.signal && (status === 0 || status === 20)) {
    conformanceVerdict(input, status, log);
  }
  return result;
}

export function execConformance(command, args, options) {
  return conform(execFileSync, command, args, options);
}

export function spawnConformance(command, args, options) {
  return conform(spawnSync, command, args, options);
}

export function checkConformance(command, args, options, expected, { logFile, trace } = {}) {
  const run = conform(spawnSync, command, args, options, {logFile, trace});
  assert.ifError(run.error);
  const log = run.stdout + run.stderr;
  assert.equal(run.status, expected, trace === undefined ? log : log + JSON.stringify(trace));
}

export function checkDemandTrace(checker, file, trace, args, spec, timeout, describe) {
  writeTrace(file, trace);
  try {
    execConformance(checker, [...args, '-trace', file, spec], { timeout });
  } catch (error) {
    throw new Error(`Trace failed (${describe()}): ${error.stdout ?? error.message}`, { cause: error });
  }
}

export function checkedTraceOutput(file, result, expected, diagnostic) {
  const log = (result.stdout ?? '') + (result.stderr ?? '');
  writeFileSync(file, log);
  assert.ifError(result.error);
  assert.equal(result.status, expected, diagnostic(log));
  return log;
}

export function checkVersion(bin, options) {
  const result = spawnSync(bin, ['-h'], { encoding: 'utf8', ...options });
  assert.ifError(result.error);
  assert.equal(result.signal, null, 'Interrupted everystate version check');
  assert.equal(result.status, 0, 'Failed everystate version check: ' + result.stderr);
  assert.match(result.stdout, /^everystate 0\.4\.13 /);
}

export function everystateArgs(file, { workers, coverage, config }) {
  const args = ['-workers', String(workers)];
  if (coverage) args.push('-coverage', '1');
  if (config) args.push('-config', config);
  return [...args, file];
}

export function runEverystate(command, file, { workers, coverage, config, ...options }) {
  const [bin, ...prefix] = Array.isArray(command) ? command : [command];
  const args = everystateArgs(file, { workers, coverage, config });
  return spawnSync(bin, [...prefix, ...args], { encoding: 'utf8', ...options });
}

export function writeCheckLog(dir, result) {
  const log = (result.stdout ?? '') + (result.stderr ?? '');
  writeFileSync(join(dir, 'check.log'), log);
  return log;
}

export function checkedLog(dir, result) {
  const log = writeCheckLog(dir, result);
  assert.ifError(result.error);
  return log;
}

export function assertListedViolation(status, log, expected, dir) {
  const match = headline(log).match(/^Error: (Invariant|Temporal propert(?:y|ies)) (.+) (?:is|was|were) violated\.$/);
  assert(match && !completed.test(log) && status === (match[1] === 'Invariant' ? 12 : 13) &&
    match[2].split(/,? and |, /).includes(expected), dir);
}

export const drained = /^\d+ states generated, \d+ distinct states found, 0 states left on queue\./m;
export const temporalCheck = /^Checking (?:(?:[2-9]|[1-9]\d+) branches of )?temporal properties for the complete state space/m;
export const completed = /Model checking completed\. No error has been found/;
export const namedViolation = (property, kinds = 'Invariant|Temporal property') =>
  new RegExp('^(?:(?![ \\t]*Error:)[^\\n]*\\n)*Error: (' + kinds + ') ' + property +
    ' (?:is|was) violated(?:\\.| by the initial state:)?(?:\\r?\\n|$)');

export function stageProfile(dir, name, source, config, helpers = {}) {
  mkdirSync(dir, { recursive: true });
  const files = [[name + '.tla', source], [name + '.cfg', config], ...Object.entries(helpers)];
  const pending = new Map();
  // Check the complete profile before adding files to an existing directory.
  for (const [filename, content] of files) {
    const path = join(dir, filename);
    const existing = lstatSync(path, { throwIfNoEntry: false });
    if (existing || pending.has(path)) {
      const bytes = pending.get(path) ?? (existing.isFile() && readFileSync(path));
      if (bytes && bytes.equals(Buffer.from(content))) continue;
      const error = new Error(`EEXIST: stageProfile cannot replace ${path}. Use a fresh directory for a different profile.`);
      throw Object.assign(error, { code: 'EEXIST', path });
    }
    pending.set(path, Buffer.from(content));
  }
  for (const [path, bytes] of pending) writeFileSync(path, bytes, { flag: 'wx' });
  return join(dir, name + '.tla');
}

export function reportProfile(dir, result, label, status, property, {
  temporal, kinds, actions = [], rejection = label + ' reached ' + property + ' violation',
} = {}) {
  const log = checkedLog(dir, result);
  assert.match(log, /everystate 0\.4\.13\b/);
  assert.equal(result.status, status, dir);
  if (property) {
    assert.match(log, namedViolation(property, kinds));
    assert.equal(parseViolation({ ...result, output: log })?.property, property, dir);
    console.log(rejection);
  } else {
    if (temporal) assert.match(log, temporal);
    assert(modelVerdict({ ...result, output: log }).pass, dir);
    for (const action of actions) assert.match(log, new RegExp('^<' + action + ' .*?>: [1-9][0-9]*:', 'm'));
    console.log(label + ' ' + log.match(drained)[0]);
  }
}

export function stageBound(dir, name, source, fault, property, witness, invariants) {
  const checks = property ? [(property === 'Completes' ? 'PROPERTY ' : 'INVARIANT ') + property]
    : ['INVARIANTS ' + invariants, 'PROPERTY Completes'];
  return stageProfile(dir, name, witness ? source.replace(/^=+$/m, 'Witness == ~(' + witness + ')\n$&') : source,
    ['CHECK_DEADLOCK FALSE', 'SPECIFICATION Spec', 'CONSTANT Fault = "' + fault + '"', ...checks, ''].join('\n'));
}

export function checkBound(dir, result, property, { initial, rejection }) {
  const log = checkedLog(dir, result);
  assert.match(log, /everystate 0\.4\.13\b/);
  assert.equal(result.status, property ? property === 'Completes' ? 13 : 12 : 0, log);
  if (property) {
    const violation = parseViolation({ ...result, output: log });
    assert.equal(violation?.property, property, dir);
    assert.equal(violation.kind, property === 'Completes' ? 'Temporal property' : 'Invariant', dir);
    console.log(rejection);
  } else {
    assert.match(log, new RegExp('Finished computing initial states: ' + initial + ' distinct states'));
    assert.match(log, temporalCheck);
    assert(modelVerdict({ ...result, output: log }).pass, dir);
    console.log(log.match(drained)[0]);
  }
}

// Verdicts and progress lines for src/cli/model-check.mjs.
const lastMatch = (output, pattern) => [...output.matchAll(pattern)].at(-1);
const number = (text) => Number(text.replaceAll(',', ''));

// The final counts line, or the last progress line on an early violation.
export function stateCounts(output) {
  const match = lastMatch(output, /^(?:Progress\(\d+\)(?: at [^\r\n]+)?: )?([\d,]+) states generated, ([\d,]+) distinct states found/gm);
  return match ? { generated: number(match[1]), distinct: number(match[2]) } : {};
}

// The first error line, or the last non-empty line when there is none.
export function headline(output) {
  const lines = output.split('\n').map((line) => line.trim()).filter(Boolean);
  return lines.find((line) => /^Error:/.test(line)) ?? lines.at(-1) ?? '(no output)';
}

export function modelVerdict(run) {
  if (invalidEvidence(run)) return { pass: false, expected: 'unchanged checker result with recorded inputs' };
  if (completedModelCheck(run)) return { pass: true };
  return { pass: false, expected: 'exit 0, completion without errors and a nonempty, drained search' };
}

function isolatedVerdict(runs, property, section) {
  const [pristine, target, complement] = runs;
  const finished = run => typeof run?.output === 'string' && !run.error && !run.signal &&
    /^Finished in /m.test(run.output) && stateCounts(run.output).distinct > 0;
  const clean = run => finished(run) && modelVerdict(run).pass && completed.test(run.output) &&
    drained.test(run.output) && !/^\s*Error:/m.test(run.output);
  if (runs.length !== 3 || pristine === complement) {
    return { pass: false, expected: 'separate pristine, target and complement runs' };
  }
  if (!clean(pristine)) return { pass: false, expected: 'pristine model to pass' };

  // Initial-state violations finish without a graph summary. The parser
  // still requires the complete named counterexample and final exit.
  const violation = parseViolation(target);
  if (!violation || violation.property !== property || violation.section !== section) {
    return { pass: false, expected: 'a named violation of ' + property + ' alone with a trace' };
  }
  if (!clean(complement)) return { pass: false, expected: 'all remaining properties to pass on the mutant' };
  const expected = isolationMismatch(runs, property, section, controlSelection);
  if (expected) return { pass: false, expected };
  return { pass: true };
}

const finishedRun = run => typeof run?.output === 'string' && !run.error && !run.signal &&
  /^Finished in /m.test(run.output) && stateCounts(run.output).distinct > 0;

function finalCountsDrained(output) {
  const last = lastMatch(output, /([\d,]+) states generated, ([\d,]+) distinct states found(?:, ([\d,]+) states left on queue\.)?/g);
  if (last?.[3] !== '0') return false;
  return output.lastIndexOf('\n', last.index) + 1 === last.index;
}

const consumerPristineClean = run => finishedRun(run) && modelVerdict(run).pass &&
  completed.test(run.output) && finalCountsDrained(run.output) && !/^\s*Error:/m.test(run.output);

const stateBinding = /^(?:\/\\ )?\w+ = \S/;

// Repeated frames of a lasso or an action back-edge need only one state.
// Count only unambiguous scalar and tuple projections. A set or record
// may be reordered, and both engines can print 1..2 in the first frame
// and {1, 2} on the return edge. Drop such a column from every frame.
function visibleStates(frames) {
  const explicit = /^(?:"(?:[^"\\]|\\.)*"|TRUE|FALSE|<<|>>|[\d,\s-])+$/;
  const names = [...frames[0].keys()].filter(name =>
    frames.every(frame => explicit.test(frame.get(name))));
  const compact = value => value.replace(/"(?:[^"\\]|\\.)*"|\s+/g, token => token.startsWith('"') ? token : '');
  return new Set(frames.map(frame => JSON.stringify(names.map(name => compact(frame.get(name)))))).size;
}

function traceStateCount(output, banner, temporal, summaryIndex, wasm, capacity = Infinity) {
  const start = output.indexOf(banner) + banner.length;
  const finish = output.indexOf('\nFinished checking temporal properties in ', start);
  const end = finish < 0 ? summaryIndex : Math.min(finish, summaryIndex);
  // Frames and loop markers must belong to this specific diagnostic.
  const outside = /^(?:State\b|Back to state\b|Stuttering\b|(?:\/\\ )?\w+ = )/m;
  if (outside.test(output.slice(0, start)) || outside.test(output.slice(end))) return 0;
  const lines = output.slice(start, end).split(/\r?\n/);
  let count = 0;
  let closed = false;
  const frames = [];
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index];
    if (stateBinding.test(line)) return 0;
    if (line === 'Stuttering') {
      if (!wasm || !temporal || !count || closed) return 0;
      closed = true;
      continue;
    }
    if (/^Back to state\b/.test(line)) {
      const loop = (wasm ? /^Back to state ([1-9]\d*)$/ : /^Back to state ([1-9]\d*): <.+>$/).exec(line);
      if (!temporal || closed || !loop || Number(loop[1]) > count) return 0;
      closed = true;
      continue;
    }
    if (/^Stuttering\b/.test(line)) return 0;
    if (!/^State\b/.test(line)) continue;
    const state = /^State ([1-9]\d*): (.+)$/.exec(line);
    if (!state || Number(state[1]) !== count + 1 || closed) return 0;
    if (state[2] === 'Stuttering') {
      if (!temporal || count === 0 || stateBinding.test(lines[index + 1] ?? '')) return 0;
      closed = true;
      continue;
    }
    if (!/^<.+>$/.test(state[2]) || (state[2] === '<Initial predicate>') !== (count === 0)) return 0;
    const frame = new Map();
    while (index + 1 < lines.length) {
      const i = index + 1;
      const binding = /^(?:\/\\ )?(\w+) = (\S.*)$/.exec(lines[i]);
      if (!binding) break;
      const [, name, value] = binding;
      if (frame.has(name)) return 0;
      index++;
      // Everystate indents continuation lines of long tuples and records.
      while (/^[ \t]+\S/.test(lines[index + 1] ?? '')) index++;
      frame.set(name, index === i ? value : [value, ...lines.slice(i + 1, index + 1)].join('\n'));
    }
    if (!frame.size || (count && (frames[0].size !== frame.size ||
        [...frame.keys()].some(name => !frames[0].has(name))))) return 0;
    frames.push(frame);
    count++;
  }
  if (count > capacity && visibleStates(frames) > capacity) return 0;
  return temporal && !closed ? 0 : count;
}

export function parseViolation(run) {
  return parseDiagnostic(run, run);
}

// A constrained successor can fail an invariant or action check even
// though it never enters the graph. Only the config actually checked
// can justify this exception. Its parsed directives already omit comments.
function canFilterTarget(original) {
  const [config] = checkedConfigs(original, []);
  return config?.rest.some(line => /\b(?:ACTION_)?CONSTRAINTS?\b/.test(
    line.replace(/"(?:[^"\\]|\\.)*"/g, '')));
}

function parseDiagnostic(run, original) {
  if (invalidEvidence(run)) return null;
  if (typeof run?.output !== 'string' || run.error || run.signal || completed.test(run.output)) return null;
  const ends = checkerFinishes(run.output);
  if (ends?.length !== 1) return null;
  const errors = run.output.match(/^[ \t]*Error:.*$/gm) ?? [];
  if (!errors.length || searchResumed(run.output, run.output.indexOf(errors[0]))) return null;
  const headers = [...run.output.matchAll(/^(?:TLC2 Version .*everystate |everystate \S+ \(WebAssembly,)/gm)];
  if (headers.length > 1 || (headers.length && headers[0].index > run.output.indexOf(errors[0]))) return null;
  const wasm = headers[0]?.[0].startsWith('everystate ');
  if (errors.length === 1 && run.status === 12) {
    const initial = errors[0].match(/^Error: Invariant (\w+(?:!\w+)*) is violated by the initial state:$/);
    if (!initial || /^(?:Progress\(|Finished computing initial states:|Stuttering\b(?! = )|Back to state\b|The depth of )/m.test(run.output)) return null;
    const start = run.output.indexOf(errors[0]);
    if (wasm) {
      // The bridge includes the initial frame and the unexpanded initial
      // queue. A later initial state can fail after earlier ones passed.
      const summary = /^([1-9]\d*) states generated, ([1-9]\d*) distinct states found, ([1-9]\d*) states left on queue\.$/m.exec(run.output);
      if (!summary || summary.index <= start || summary.index >= ends[0].index ||
          (run.output.match(/^[\d,]+ states generated, /gm) ?? []).length !== 1 ||
          !Number.isSafeInteger(Number(summary[1])) || Number(summary[1]) < Number(summary[2]) ||
          summary[2] !== summary[3] || traceStateCount(run.output, initial[0], false, summary.index, true) !== 1) return null;
      return { kind: 'Invariant', property: initial[1], section: 'INVARIANT', status: 12, states: 1 };
    }
    if (/^(?:State\b(?! = )|[\d,]+ states generated, )/m.test(run.output)) return null;
    if (start > ends[0].index || /^(?:\/\\ )?\w+ = /m.test(run.output.slice(0, start))) return null;
    const names = new Set();
    const lines = run.output.slice(start + errors[0].length, ends[0].index).trimEnd().split(/\r?\n/);
    for (const line of lines.slice(1)) {
      if (names.size && /^[ \t]+\S/.test(line)) continue;
      const binding = /^(?:\/\\ )?(\w+) = \S/.exec(line);
      if (!binding || names.has(binding[1])) return null;
      names.add(binding[1]);
    }
    return names.size
      ? { kind: 'Invariant', property: initial[1], section: 'INVARIANT', status: 12, states: 1 }
      : null;
  }
  const match = errors[0]?.match(/^Error: (Invariant|Action property|Temporal property) (\w+(?:!\w+)*) (?:is|was) violated\.$/);
  if (!match) return null;
  const [, kind, property] = match;
  const invariant = kind === 'Invariant';
  const banner = kind === 'Temporal property'
    ? 'Error: The following behavior constitutes a counter-example:'
    : 'Error: The behavior up to this point is:';
  if (run.status !== (invariant ? 12 : 13) || errors.length !== 2 || errors[1] !== banner) return null;
  const temporal = kind === 'Temporal property';
  const action = kind === 'Action property';
  const counts = [...run.output.matchAll(/^([\d,]+) states generated, ([\d,]+) distinct states found, ([\d,]+) states left on queue\.$/gm)];
  if (counts.length !== 1 || (run.output.match(/^[\d,]+ states generated, /gm) ?? []).length !== 1) return null;
  const [summary] = counts;
  if (summary.index < run.output.lastIndexOf('\nState ') || summary.index > ends[0].index) return null;
  const [generated, distinct, queued] = summary.slice(1).map(number);
  if (!summary.slice(1).every(text => /^(?:0|[1-9]\d*|[1-9]\d{0,2}(?:,\d{3})+)$/.test(text)) ||
      ![generated, distinct, queued].every(Number.isSafeInteger) || distinct < 1 ||
      generated < distinct || queued >= distinct) return null;
  if (temporal) {
    // Everystate periodically checks a partial graph. A completed lasso
    // found there is sufficient to refute liveness even with work queued.
    const before = run.output.slice(0, run.output.indexOf(errors[0])).trimEnd();
    const after = run.output.slice(run.output.lastIndexOf('\nState '), summary.index);
    if (!temporalPhaseMatches(before, after, distinct, queued, /^TLC2 Version .*everystate /m.test(before))) return null;
  }
  // The temporal graph excludes pending work. An action can fail on an
  // edge to a previously discovered state that is still queued.
  // Reserve one generation for a filtered target. A duplicate or
  // discarded generation already counted at Init cannot cover it.
  const filtered = !temporal && generated > distinct && canFilterTarget(original) &&
    searchCountsAgree(run.output, generated - 1, distinct, queued);
  const capacity = temporal ? distinct - queued : distinct + (filtered ? 1 : 0);
  const states = traceStateCount(run.output, banner, temporal, summary.index, wasm, capacity);
  // A temporal lasso can traverse the same prefix for several fairness
  // obligations. Its frame count can exceed the number of generations.
  if (states < (temporal ? 1 : 2) || (!temporal && generated < states)) return null;
  // A failing action may return to an already visited state. That final edge
  // adds a trace frame without increasing the distinct count or search depth.
  const minimum = action || filtered ? states - 1 : states;
  // Every step to a safety failure starts at a dequeued predecessor,
  // even if the final transition points back into the visited graph.
  // The fresh state that violates an invariant is checked before
  // enqueueing. An action can instead fail on a visited target.
  if (!temporal && distinct - queued < minimum) return null;
  if (!searchCountsAgree(run.output, generated, distinct, queued, temporal ? 1 : minimum)) return null;
  const depths = [...run.output.matchAll(/^The depth of the complete state graph search is (.+)$/gm)];
  // A native safety failure includes the graph depth. Keep accepting
  // abbreviated diagnostics supplied by callers without a checker header.
  if (depths.length > 1 || (!temporal && !depths.length && /^TLC2 Version .*everystate /m.test(run.output))) return null;
  if (depths.length) {
    const [depth] = depths;
    if (depth.index < summary.index || depth.index > ends[0].index || !/^[1-9]\d*\.$/.test(depth[1])) return null;
    const level = Number(depth[1].slice(0, -1));
    if (level > distinct || (!temporal && (level < minimum || level > states))) return null;
  }
  return { kind, property, section: invariant ? 'INVARIANT' : 'PROPERTY', status: run.status, states };
}

function parsePristineConfig(pristineConfig, reasons, label) {
  if (pristineConfig === undefined) return null;
  if (pristineConfig && typeof pristineConfig === 'object' &&
      Object.hasOwn(pristineConfig, 'properties') && pristineConfig.properties instanceof Map) {
    return pristineConfig.properties;
  }
  if (typeof pristineConfig !== 'string') {
    reasons.push(`${label} must be a config text string, .cfg file path, or readConfig() result`);
    return null;
  }
  let text = pristineConfig;
  if (!pristineConfig.includes('\n')) {
    if (existsSync(pristineConfig)) {
      text = readFileSync(pristineConfig, 'utf8');
    } else if (/\.cfg$/i.test(pristineConfig.trim())) {
      reasons.push(`${label} file not found: ${pristineConfig}`);
      return null;
    }
  }
  return loadSpecs().readConfig(text).properties;
}

// Share Git inspection across a synchronous batch without pinning later batches.
let batchRevision;
function claimRevision() {
  if (batchRevision === undefined) {
    batchRevision = readRevision();
    queueMicrotask(() => { batchRevision = undefined; });
  }
  return batchRevision;
}

function consumerBoundary(options, reasons, effectiveConfig) {
  const { modelFiles, declaredPremises, projection } = options;
  const skipBoundaryAudit = Object.hasOwn(options, 'skipBoundaryAudit') ? options.skipBoundaryAudit : false;
  const claim = { premises: [], notices: [], caveats: [], projection: 'not stated' };
  if (projection === 'every frame' || projection === 'drained') claim.projection = projection;
  else if (projection !== undefined) reasons.push('projection must be "every frame" or "drained"');

  if (typeof skipBoundaryAudit !== 'boolean') {
    reasons.push('skipBoundaryAudit must be a boolean');
  } else if (skipBoundaryAudit && modelFiles !== undefined) {
    reasons.push('skipBoundaryAudit: true cannot be combined with modelFiles');
  } else if (!skipBoundaryAudit && modelFiles === undefined) {
    reasons.push('Supply modelFiles for the boundary audit or set skipBoundaryAudit: true');
  }

  try {
    if (modelFiles === undefined) {
      claim.caveats.push('boundary not audited');
      claim.premises = [...normalizeDeclaredPremises(declaredPremises)].sort();
    } else if ((typeof modelFiles === 'string' && modelFiles.trim()) ||
        (Array.isArray(modelFiles) && modelFiles.length && modelFiles.every(file => typeof file === 'string' && file.trim()))) {
      const alternates = Array.isArray(options.alternates) ? options.alternates : [];
      const audit = loadPublicContracts().auditPublicBoundary(modelFiles, {
        declaredPremises, configs: [effectiveConfig, ...alternates.map(run => run?.config),
          ...checkedConfigs(options.pristine, alternates)],
      });
      const { sources, dependencies } = requireModule('../contracts/boundary-evidence.mjs').boundaryEvidence.get(audit);
      if (!auditedCaller(options.pristine, sources, dependencies)) {
        throw new Error('modelFiles must include the checked pristine caller and match its recorded sources and canonical dependencies');
      }
      claim.assumptions = audit.assumptions;
      claim.premises = audit.declaredPremises;
      claim.notices = audit.notices;
      if (audit.joint) claim.joint = audit.joint;
      for (const { id, reason } of audit.requiredPremises) reasons.push(`${id}: ${reason}`);
    } else {
      reasons.push('modelFiles must be a directory path or non-empty array of .tla file paths');
    }
  } catch (error) {
    reasons.push(`public boundary check failed: ${error.message}`);
  }
  if (claim.premises.includes('drainedProjectionOnly') && projection !== 'drained') {
    reasons.push('drainedProjectionOnly requires projection "drained"');
  }
  return claim;
}

function controlSelection(run) {
  const checked = checkedSelection(run);
  if (checked || !run || !Object.hasOwn(run, 'config') || run.config === undefined) return checked;
  return new Map(parsePristineConfig(run.config, [], 'control.config'));
}

function faultViolation(run, reasons) {
  const violation = parseViolation(run);
  const checked = controlSelection(run);
  if (violation && checked &&
      (checked.size !== 1 || checked.get(violation.property) !== violation.section)) {
    reasons?.push(`fault config must select only ${violation.property} as ${violation.section}`);
    return null;
  }
  return violation;
}

const propertyName = /^\w+(?:!\w+)*$/;

function completeWordControls({runs, verdict, rows, cursor, cursorStart}) {
  const accepted = parseViolation(runs?.accepted);
  if (!Array.isArray(verdict?.witnesses) || verdict.witnesses.length !== 1) return false;
  const [witness] = verdict.witnesses;
  const rejection = controlSelection(runs.rejected);
  if (!sameWordProfile(runs.accepted, runs.rejected) ||
      (rejection && rejection.get(accepted?.property) !== 'INVARIANT')) return false;
  if (accepted?.kind !== 'Invariant' || accepted.states <= rows ||
      pristineWitness(runs.pristine, runs.accepted, accepted.property) === false ||
      !completeWordCursor(runs.accepted.output, accepted.states, rows, cursor, cursorStart) ||
      accepted.property !== witness?.property || accepted.states !== witness.states ||
      accepted.status !== witness.status) return false;
  const properties = verdict?.properties;
  if (!Array.isArray(properties) || !properties.length || !runs.faults) return false;
  const faults = new Map();
  const array = Array.isArray(runs.faults);
  for (const [key, run] of array ? runs.faults.entries() : Object.entries(runs.faults)) {
    const fault = faultViolation(run);
    if (!fault || (!array && key !== fault.property)) return false;
    if (!faults.has(fault.property)) faults.set(fault.property, fault);
  }
  const seen = new Set([accepted.property]);
  const checked = controlSelection(runs.pristine);
  for (const property of properties) {
    if (typeof property?.name !== 'string' || !propertyName.test(property.name) || seen.has(property.name)) return false;
    seen.add(property.name);
    const fault = faults.get(property.name);
    if (checked && checked.get(property.name) !== fault?.section) return false;
    if (!fault || fault.property !== property.name || fault.kind !== property.kind ||
        fault.status !== property.status || fault.states !== property.states) return false;
  }
  return true;
}

export function completeLibraryAcceptance(run, rows) {
  const violation = parseViolation(run);
  return violation?.kind === 'Invariant' && violation.property === 'LibraryReplayPending' &&
    completeWordCursor(run.output, violation.states, rows, 'cursor', 0);
}

function replayEvidence(replay, reasons) {
  if (replay === undefined) return 'model only';
  if (invalidEvidence(replay)) {
    reasons.push('replay evidence changed after checking');
    return 'model only';
  }
  if (replay?.accepted === false) {
    reasons.push(`replay was not accepted: ${replay.reason ?? 'unknown reason'}`);
    return 'model only';
  }
  // Both helpers report a versioned, fully consumed word. Only the word
  // helper returns a nested verdict and a tampered-word control.
  const word = replay != null && Object.hasOwn(replay, 'verdict');
  const run = word ? replay.runs?.pristine : replay;
  const counts = consumerPristineClean(run) ? finalReplayCounts(run.output) : null;
  const complete = replay?.accepted === true && Number.isSafeInteger(replay.rows) && replay.rows > 0 &&
    replay.lastKind === 'drained' && Number.isSafeInteger(replay.drainedCount) &&
    replay.drainedCount > 0 && replay.drainedCount <= replay.rows &&
    replay.expectedReactVersion === releaseReactVersion && replay.reactVersion === releaseReactVersion &&
    typeof replay.reactTlaRevision === 'string' && /^[0-9a-f]{40}$/.test(replay.reactTlaRevision) &&
    counts && counts.distinct > replay.rows && replay.states?.generated === counts.generated &&
    replay.states.distinct === counts.distinct;
  const controlsPass = !word ? completeLibraryAcceptance(replay?.acceptance, replay?.rows) :
    (replay.verdict?.pass === true && replay.versionMatch === true &&
    replay.loadedReactVersion === releaseReactVersion && replay.rejectedTampered === true &&
    rejectedTamperedWord(replay.runs?.rejected, modelVerdict) && completeWordControls(replay));
  if (complete && controlsPass) return 'model + real trace replay';
  reasons.push('replay must be an accepted replayWordTrace or replayLibraryTrace result');
  return 'model only';
}

export function consumerVerdict(options = {}) {
  const {
    pristine,
    properties,
    faults,
    witnesses = [],
    minStates = 2,
    pristineConfig,
    replay,
    alternates = [],
  } = options;
  const reasons = [];
  const validMin = Number.isSafeInteger(minStates) && minStates >= 1;
  const requiredStates = validMin ? Math.max(2, minStates) : 2;
  if (!validMin) reasons.push('minStates must be a positive integer');

  const counts = typeof pristine?.output === 'string' ? stateCounts(pristine.output) : {};
  if (!consumerPristineClean(pristine)) {
    reasons.push('pristine run did not complete without error');
  } else if (counts.distinct < requiredStates) {
    reasons.push(`pristine run found ${counts.distinct} distinct ${counts.distinct === 1 ? 'state' : 'states'}, need at least ${requiredStates}`);
  }

  const normalizedProperties = [];
  const statements = new Map();
  if (!Array.isArray(properties) || properties.length === 0) {
    reasons.push('properties must be a non-empty array of property names');
  } else {
    const seen = new Set();
    for (const entry of properties) {
      const obj = entry !== null && typeof entry === 'object';
      const name = typeof entry === 'string' ? entry : (obj && Object.hasOwn(entry, 'name') ? entry.name : undefined);
      const section = typeof entry === 'string' ? undefined : (obj && Object.hasOwn(entry, 'section') ? entry.section : undefined);
      if (typeof name !== 'string' || !propertyName.test(name)) {
        reasons.push(`invalid property name: ${String(name)}`);
        continue;
      }
      if (section !== undefined && !['INVARIANT', 'PROPERTY'].includes(section)) {
        reasons.push(`invalid property section for ${name}: ${String(section)}`);
        continue;
      }
      if (seen.has(name)) {
        reasons.push(`duplicate property name: ${name}`);
        continue;
      }
      seen.add(name);
      if (obj && Object.hasOwn(entry, 'statement') && entry.statement !== undefined) {
        if (typeof entry.statement !== 'string' || !entry.statement.trim()) {
          reasons.push(`statement for ${name} must be a non-empty string`);
        } else {
          statements.set(name, entry.statement);
        }
      }
      normalizedProperties.push({ name, section });
    }
  }

  const checkedProperties = [];
  const faultSections = new Map();
  if (Array.isArray(faults)) {
    const parsedFaults = [];
    for (const [index, entry] of faults.entries()) {
      const run = entry !== null && typeof entry === 'object' && Object.hasOwn(entry, 'run') ? entry.run : entry;
      const violation = faultViolation(run, reasons);
      if (!violation) reasons.push(`fault run ${index} did not produce a single named property violation with a trace`);
      else parsedFaults.push(violation);
    }
    for (const { name, section } of normalizedProperties) {
      const match = parsedFaults.find(v => v.property === name && (section === undefined || v.section === section));
      if (!match) {
        reasons.push(`property ${name} was not violated by any fault run`);
      } else {
        faultSections.set(name, match.section);
        checkedProperties.push({ name, kind: match.kind, status: match.status, states: match.states });
      }
    }
  } else if (faults && typeof faults === 'object') {
    for (const { name, section } of normalizedProperties) {
      if (!Object.hasOwn(faults, name)) {
        reasons.push(`missing fault run for property ${name}`);
        continue;
      }
      const match = faultViolation(faults[name], reasons);
      if (!match || match.property !== name || (section !== undefined && match.section !== section)) {
        reasons.push(`fault run for ${name} did not violate ${name} alone with a trace. Use one fault run per property with a config that names only ${name}.`);
      } else {
        faultSections.set(name, match.section);
        checkedProperties.push({ name, kind: match.kind, status: match.status, states: match.states });
      }
    }
  } else {
    reasons.push('faults must be an array or map of checker runs');
  }

  function checkConfig(run, config, label) {
    const pristineProperties = parsePristineConfig(config, reasons, label === 'pristine' ? 'pristineConfig' : `${label}.config`);
    const checked = checkedSelection(run);
    if (checked) checkSelection(checked, label + ' checked');
    if (pristineProperties) checkSelection(pristineProperties, label);
  }

  function checkSelection(pristineProperties, label) {
    for (const { name, section } of normalizedProperties) {
      if (!pristineProperties.has(name)) {
        reasons.push(`${label} config did not declare property ${name}`);
        continue;
      }
      const declaredSection = pristineProperties.get(name);
      if (section !== undefined && declaredSection !== section) {
        reasons.push(`${label} config declared ${name} as ${declaredSection}, expected ${section}`);
      } else if (faultSections.has(name) && declaredSection !== faultSections.get(name)) {
        reasons.push(`${label} config declared ${name} as ${declaredSection}, but fault run violated it as ${faultSections.get(name)}`);
      }
    }
  }

  const effectiveConfig = pristineConfig !== undefined
    ? pristineConfig
    : (pristine && typeof pristine === 'object' && Object.hasOwn(pristine, 'config') ? pristine.config : undefined);
  checkConfig(pristine, effectiveConfig, 'pristine');
  if (!Array.isArray(alternates)) {
    reasons.push('alternates must be an array of pristine runs');
  } else {
    for (const [index, run] of alternates.entries()) {
      const label = `alternates[${index}]`;
      if (!consumerPristineClean(run)) reasons.push(`${label} did not complete without error`);
      else if (stateCounts(run.output).distinct < 2) reasons.push(`${label} needs at least 2 distinct states`);
      checkConfig(run, run?.config, label);
    }
  }

  const checkedWitnesses = [];
  const witnessMatches = [];
  if (!Array.isArray(witnesses)) {
    reasons.push('witnesses must be an array of checker runs');
  } else if (witnesses.length === 0) {
    reasons.push('witnesses must contain at least one multi-state reachability witness');
  } else {
    for (const [index, entry] of witnesses.entries()) {
      const wrapped = entry !== null && typeof entry === 'object' && Object.hasOwn(entry, 'run');
      const expectedName = wrapped
        ? (Object.hasOwn(entry, 'property') ? entry.property : Object.hasOwn(entry, 'name') ? entry.name : undefined)
        : undefined;
      const run = wrapped ? entry.run : entry;
      const violation = parseViolation(run);
      if (!violation || violation.kind !== 'Invariant' || violation.status !== 12) {
        reasons.push(`witness run ${index} did not exit 12 with an invariant violation trace`);
      } else if (expectedName !== undefined && violation.property !== expectedName) {
        reasons.push(`witness run ${index} violated ${violation.property}, expected ${expectedName}`);
      } else if (faultSections.has(violation.property)) {
        reasons.push(`witness run ${index} violates claimed property ${violation.property}. Supply a separate reachability invariant on the pristine model.`);
      } else if (violation.states <= 1) {
        reasons.push(`witness run ${index} (${violation.property}) trace has only ${violation.states} state, need more than 1`);
      } else {
        witnessMatches.push(pristineWitness(pristine, run, violation.property));
        checkedWitnesses.push({ property: violation.property, status: violation.status, states: violation.states });
      }
    }
  }

  if (witnessMatches.includes(false) && !witnessMatches.includes(true))
    reasons.push('At least one recorded witness must check the pristine model, its dependencies and its bound.');

  const boundary = consumerBoundary(options, reasons, effectiveConfig);

  const { reactPin, contracts } = requireModule('../../public/contract-catalogue.json');
  const nonGuarantees = Object.fromEntries(contracts
    .filter(entry => boundary.assumptions?.includes(entry.module) && entry.nonGuarantees?.length)
    .map(entry => [entry.module, [...entry.nonGuarantees]]));
  const reactTlaRevision = claimRevision();
  const evidence = replayEvidence(replay, reasons);
  // @ref LLP 0450#b1
  if (replay !== undefined || (Array.isArray(alternates) && alternates.length)) {
    boundary.correspondence = correspondence({...options, alternates: Array.isArray(alternates) ? alternates : []},
      normalizedProperties.map(p => p.name), boundary.projection, reactTlaRevision, effectiveConfig);
    if (Array.isArray(replay?.notices)) {
      for (const notice of replay.notices) {
        if (notice?.id === 'permissiveReplayEnvironment') boundary.notices.push({...notice});
      }
    }
  }
  const traceOrigin = evidence === 'model only' ? 'none' : recordedTraceOrigin(replay);
  const profiles = 1 + (Array.isArray(alternates) ? alternates.length : 0);
  if (evidence === 'model only') boundary.caveats.push('model only');
  if (traceOrigin === 'supplied by caller') boundary.caveats.push('trace origin not verified');
  if (profiles === 1) boundary.caveats.push('single profile');
  if (reactTlaRevision === null) boundary.caveats.push('react-tla revision unknown');

  const checkedNames = new Set(checkedProperties.map(p => p.name));
  const hasTemporal = checkedProperties.some(p => p.kind === 'Temporal property')
    || normalizedProperties.some(p => p.section === 'PROPERTY' && !checkedNames.has(p.name));
  const hasSafety = checkedProperties.some(p => p.kind !== 'Temporal property')
    || normalizedProperties.some(p => p.section !== 'PROPERTY' && !checkedNames.has(p.name));
  const claimKind = hasTemporal ? (hasSafety ? 'safety + progress' : 'progress') : 'safety';

  const pass = reasons.length === 0;
  const verdict = pass ? 'checked at bounds' : 'failed';
  const claim = {
    verdict,
    kind: claimKind,
    states: counts,
    ...boundary,
    evidence,
    traceOrigin,
    profiles,
    nonGuarantees,
    reactPin,
    reactTlaRevision,
    statements: Object.fromEntries(statements),
  };

  if (!pass) {
    return {
      pass: false,
      verdict,
      expected: reasons.join('; '),
      reasons,
      states: counts,
      minStates: requiredStates,
      properties: checkedProperties,
      witnesses: checkedWitnesses,
      claim,
    };
  }
  return {
    pass: true,
    verdict,
    states: counts,
    minStates: requiredStates,
    properties: checkedProperties,
    witnesses: checkedWitnesses,
    reasons: [],
    claim,
  };
}

export function mutantVerdict(result, property, section) {
  if (Array.isArray(result)) return isolatedVerdict(result, property, section);
  if (invalidEvidence(result)) return { pass: false, expected: 'unchanged checker result with recorded inputs' };
  const invariant = section === 'INVARIANT';
  let run = result;
  // A single-property workspace cfg can produce these two unnamed forms.
  // Normalize only the headline. The entire diagnostic still has to parse.
  if (section === 'PROPERTY' && typeof result.output === 'string') {
    const first = headline(result.output);
    const kind = first === 'Error: Temporal properties were violated.' ? 'Temporal property'
      : /^Error: Action property line [1-9]\d*, col [1-9]\d* to line [1-9]\d*, col [1-9]\d* of module \w+ is violated\.$/.test(first)
        ? 'Action property' : null;
    if (kind) {
      const checked = controlSelection(result);
      if (checked && (checked.size !== 1 || checked.get(property) !== section))
        return { pass: false, expected: 'an unnamed violation requires a config selecting only ' + property };
      run = { ...result, output: result.output.replace(first, 'Error: ' + kind + ' ' + property + ' is violated.') };
    }
  }
  const violation = parseDiagnostic(run, result);
  if (violation && violation.property === property && violation.section === section) return { pass: true };
  return { pass: false, expected: `exit ${invariant ? 12 : 13} and a violation of ${property}` };
}

// Collect results in input order, or call done in completion order.
// A reporting consumer receives task failures as { error } and keeps going.
export async function pool(items, width, task, done) {
  const results = done ? undefined : new Array(items.length);
  let cursor = 0;
  async function worker() {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      let result;
      try {
        result = await task(items[index], index);
      } catch (error) {
        if (!done) throw error;
        result = { error };
      }
      if (done) done(items[index], result, index);
      else results[index] = result;
    }
  }
  await Promise.all(Array.from({ length: Math.min(width, items.length) }, () => worker()));
  return results;
}

export function detail(result) {
  const { generated, distinct } = stateCounts(result.output ?? '');
  const parts = [`exit ${result.status ?? '-'}`];
  if (generated !== undefined) parts.push(`${generated} generated`, `${distinct} distinct`);
  if (result.seconds !== undefined) parts.push(`${result.seconds.toFixed(1)}s`);
  return parts.join(', ');
}

// A failure block: what was expected, what happened, how to rerun it, and
// the full checker output.
export function failureReport({ label, key, expected }, result) {
  const output = result.error ? String(result.error.stack ?? result.error) : result.output;
  return [
    `FAIL ${label}`,
    `  key: ${key}`,
    `  expected: ${expected}`,
    `  got: ${detail(result)}; ${headline(output)}`,
    `  rerun: node src/cli/model-check.mjs --only '${key}' --timings`,
    `----- ${key} output -----`,
    output.trimEnd(),
    `----- end ${key} -----`,
  ].join('\n');
}
