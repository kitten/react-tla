import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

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

export function checkReplayLog(report, name, { status, output }, reject) {
  writeFileSync(join(report, name + '.log'), output);
  if (reject) {
    assert.notEqual(status, 0, output);
    assert.match(output, /Invariant Replay is violated/);
  } else {
    assert.equal(status, 0, output);
    assert.match(output, /No error has been found/);
  }
}

export function writeTrace(file, trace) {
  writeFileSync(file, trace.map(event => JSON.stringify(event)).join('\n') + '\n');
}

function conform(run, command, args, options) {
  const [bin, ...prefix] = Array.isArray(command) ? command : [command];
  return run(bin, [...prefix, 'conform', ...args], { encoding: 'utf8', ...options });
}

export function execConformance(command, args, options) {
  return conform(execFileSync, command, args, options);
}

export function spawnConformance(command, args, options) {
  return conform(spawnSync, command, args, options);
}

export function checkConformance(command, args, options, expected, { logFile, trace } = {}) {
  const run = spawnConformance(command, args, options);
  assert.ifError(run.error);
  const log = run.stdout + run.stderr;
  if (logFile) writeFileSync(logFile, log);
  assert.equal(run.status, expected, trace === undefined ? log : log + JSON.stringify(trace));
}

export function checkDemandTrace(checker, file, trace, args, spec, timeout, describe) {
  writeTrace(file, trace);
  try {
    execConformance(checker, [...args, '-trace', file, spec], { timeout });
  } catch (error) {
    throw new Error(`Trace failed (${describe()}): ${error.stdout}`, { cause: error });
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
  assert.match(result.stdout, /^everystate 0\.4\.7 /);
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
  const match = log.match(/^Error: (?:Invariant|Temporal propert(?:y|ies)) (.+) (?:is|was|were) violated\./m);
  assert([12, 13].includes(status) && match?.[1].split(/,? and |, /).includes(expected), dir);
}

export const drained = /^\d+ states generated, \d+ distinct states found, 0 states left on queue\./m;
export const temporalCheck = /Checking temporal properties for the complete state space/;
export const completed = /Model checking completed\. No error has been found/;
export const namedViolation = (property, kinds = 'Invariant|Temporal property') =>
  new RegExp('^Error: (' + kinds + ') ' + property + ' (is|was) violated', 'm');

export function stageProfile(dir, name, source, config, helpers = {}) {
  mkdirSync(dir);
  const file = join(dir, name + '.tla');
  writeFileSync(file, source);
  for (const [path, text] of Object.entries(helpers)) writeFileSync(join(dir, path), text);
  writeFileSync(join(dir, name + '.cfg'), config);
  return file;
}

export function reportProfile(dir, result, label, status, property, {
  temporal, kinds, actions = [], rejection = label + ' reached ' + property + ' violation',
} = {}) {
  const log = checkedLog(dir, result);
  assert.match(log, /everystate 0\.4\.7/);
  assert.equal(result.status, status, dir);
  if (property) {
    assert.match(log, namedViolation(property, kinds));
    console.log(rejection);
  } else {
    if (temporal) assert.match(log, temporal);
    assert.match(log, completed);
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

export function checkBound(dir, result, property, { initial, rejection, iterable = false }) {
  const log = checkedLog(dir, result);
  assert.match(log, /everystate 0\.4\.7/);
  assert.equal(result.status, property ? property === 'Completes' ? 13 : 12 : 0, log);
  if (property) {
    const message = property === 'Completes'
      ? 'Temporal property ' + property + ' was violated' : 'Invariant ' + property + ' is violated';
    if (iterable) assert.match(log, new RegExp('^Error: ' + message, 'm'));
    else assert(log.includes(message), log);
    console.log(rejection);
  } else {
    assert.match(log, new RegExp('Finished computing initial states: ' + initial + ' distinct states'));
    assert.match(log, temporalCheck);
    if (iterable) assert.match(log, completed);
    console.log(log.match(drained)[0]);
  }
}

// Verdicts and progress lines for scripts/check.mjs.
const lastMatch = (output, pattern) => [...output.matchAll(pattern)].at(-1);
const number = (text) => Number(text.replaceAll(',', ''));

// The final counts line, or the last progress line on an early violation.
export function stateCounts(output) {
  const match = lastMatch(output, /([\d,]+) states generated, ([\d,]+) distinct states found/g);
  return match ? { generated: number(match[1]), distinct: number(match[2]) } : {};
}

// The first error line, or the last non-empty line when there is none.
export function headline(output) {
  const lines = output.split('\n').map((line) => line.trim()).filter(Boolean);
  return lines.find((line) => /^Error:/.test(line)) ?? lines.at(-1) ?? '(no output)';
}

export function modelVerdict({ status, output }) {
  if (status === 0 && output.includes('No error has been found')) return { pass: true };
  return { pass: false, expected: 'exit 0 and "No error has been found"' };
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

  const errors = finished(target) ? target.output.match(/^[ \t]*Error:.*$/gm) ?? [] : [];
  const violation = errors[0]?.match(/^Error: (Invariant|Action property|Temporal property) (\w+) (?:is|was) violated\.$/);
  const invariant = violation?.[1] === 'Invariant';
  const trace = violation?.[1] === 'Temporal property'
    ? 'Error: The following behavior constitutes a counter-example:'
    : 'Error: The behavior up to this point is:';
  if (!violation || violation[2] !== property || section !== (invariant ? 'INVARIANT' : 'PROPERTY') ||
      target.status !== (invariant ? 12 : 13) || errors.length !== 2 || errors[1] !== trace ||
      !/^State 1:/m.test(target.output) || completed.test(target.output)) {
    return { pass: false, expected: 'a named violation of ' + property + ' alone with a trace' };
  }
  if (!clean(complement)) return { pass: false, expected: 'all remaining properties to pass on the mutant' };
  return { pass: true };
}

export function mutantVerdict(result, property, section) {
  if (Array.isArray(result)) return isolatedVerdict(result, property, section);
  const { status, output } = result;
  const named = new RegExp(`Error: (?:Invariant|Action property|Temporal property) ${property}\\b[^\\n]*violated`);
  const unnamed = section === 'PROPERTY' &&
    /Error: (?:Action property line [^\n]+ is violated|Temporal properties were violated)/.test(output);
  if (status !== 0 && (named.test(output) || unnamed)) return { pass: true };
  return { pass: false, expected: `nonzero exit and a violation of ${property}` };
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
    `  rerun: node scripts/check.mjs --only '${key}' --timings`,
    `----- ${key} output -----`,
    output.trimEnd(),
    `----- end ${key} -----`,
  ].join('\n');
}
