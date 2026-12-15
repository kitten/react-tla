import assert from 'node:assert/strict';
import { execFile, execFileSync, spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import Module, { createRequire } from 'node:module';
import { constants, tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const exec = promisify(execFile);

export function runInherited({ executable, argv, cwd, env }, { unknownSignal } = {}) {
  const { error, status, signal } = spawnSync(executable, argv, { cwd, env, stdio: 'inherit' });
  return { error, status: status ?? (128 + (constants.signals[signal] ?? unknownSignal)) };
}

export function modelEngine(value, invalidMessage) {
  const engine = value || 'everystate';
  if (engine !== 'everystate' && engine !== 'legacy') throw new Error(invalidMessage(engine));
  return engine;
}

export async function observeText(script, args, mode, { timeout = 15000, env } = {}) {
  const { stdout } = await exec(process.execPath, [script, ...args], {
    env: { ...process.env, NODE_ENV: mode, ...env }, timeout,
  });
  return stdout;
}

export async function observeJson(script, args, mode, options) {
  return JSON.parse(await observeText(script, args, mode, options));
}

export function observeTextSync(script, args, mode, timeout) {
  return execFileSync(process.execPath, [script, ...args], {
    env: { ...process.env, NODE_ENV: mode }, timeout, encoding: 'utf8',
  });
}

export function replayJsonSync(script, args) {
  return JSON.parse(execFileSync(process.execPath, [script, ...args], { encoding: 'utf8' }));
}

export function replayDOMVariants(url) {
  for (const build of ['main', 'release']) {
    for (const variant of ['development', 'production']) {
      process.stdout.write(observeTextSync(fileURLToPath(url), [build, variant], variant, 20000));
    }
  }
}

export function domHostRequires(source) {
  const published = createRequire(new URL('../harness/package.json', import.meta.url));
  const require = source === 'main'
    ? createRequire(new URL('../.react/source/build/node_modules/react/package.json', import.meta.url))
    : published;
  return { published, require };
}

export function assertDOMStamps({ readPinOnce = false } = {}) {
  const read = path => readFileSync(new URL(path, import.meta.url), 'utf8').trim();
  const pin = readPinOnce ? read('../react.sha') : undefined;
  for (const stamp of ['built', 'dom']) {
    assert.equal(read(`../.react/${stamp}.sha`), pin ?? read('../react.sha'));
  }
}

export function installHostDOM(published, ...args) {
  const { JSDOM } = published('jsdom');
  const { window } = new JSDOM(...args);
  Object.assign(globalThis, { window, document: window.document });
  return window;
}

// Compile without caching at the pinned filename so sibling imports resolve normally.
export function compileHostBundle(filename, source) {
  const bundle = new Module(filename);
  bundle.filename = filename;
  bundle.paths = Module._nodeModulePaths(dirname(filename));
  bundle._compile(source, filename);
  return bundle.exports;
}

export function latch() {
  let resolve;
  const promise = new Promise(r => { resolve = r; });
  return { promise, resolve };
}

export function withScratch(prefix, run) {
  const scratch = mkdtempSync(join(tmpdir(), prefix));
  const clean = () => rmSync(scratch, { recursive: true, force: true });
  let result;
  try {
    result = run(scratch);
  } catch (error) {
    clean();
    throw error;
  }
  if (result instanceof Promise) return result.finally(clean);
  clean();
  return result;
}

export function stageModelFiles(scratch, base, files) {
  for (const file of files) {
    writeFileSync(join(scratch, basename(file)), readFileSync(new URL(file, base)));
  }
}

export function checkHostObservation(base, checkModuleAsync, { prefix, model, definitions, verdict }) {
  return withScratch(prefix, async scratch => {
    const trace = 'Trace' + model + '.tla';
    const config = 'Trace' + model + '.trace.cfg';
    stageModelFiles(scratch, base, [model + 'Contract.tla', trace, config]);
    const observation = model + 'Observation';
    writeFileSync(join(scratch, observation + '.tla'),
      `---- MODULE ${observation} ----\n${definitions()}\n====\n`);
    return verdict(await checkModuleAsync(trace, config, scratch));
  });
}

export function mapHostTraceWindows(trace, {
  event, expectedSteps, startOp, endOp, grey, outside,
}, sample) {
  const raw = trace.filter(e => e.event === event)
    .map(({ seq, step, op, payload }) => ({ seq, step, op, value: JSON.parse(payload) }));
  const begins = raw.filter(e => e.op === startOp);
  const ends = raw.filter(e => e.op === endOp);
  const steps = expectedSteps();
  assert.deepEqual(begins.map(e => e.step), steps);
  assert.deepEqual(ends.map(e => e.step), steps);
  if (!grey) assert.ok(!trace.some(e => e.event.startsWith('react:')));
  let consumed = 0;
  const samples = ends.map((end, i) => {
    const begin = begins[i];
    assert.ok((i === 0 || ends[i - 1].seq < begin.seq) && begin.seq < end.seq,
      'Expected disjoint step windows in request order');
    const within = e => e.seq > begin.seq && e.seq < end.seq;
    const entries = raw.filter(within);
    consumed += entries.length + 2;
    return sample(begin, end, entries, i, within);
  });
  assert.equal(consumed, raw.length, outside);
  return samples;
}

export function checkHostOfferReplay(prefix, base, files, replay, checkModule, failure) {
  return withScratch(prefix, scratch => {
    for (const file of files) cpSync(new URL(file, base), join(scratch, file));
    const { source, config } = replay();
    writeFileSync(join(scratch, 'Replay.tla'), source);
    writeFileSync(join(scratch, 'Replay.cfg'), config);
    const { status, output } = checkModule('Replay.tla', 'Replay.cfg', scratch);
    assert.ok(completedModelCheck({ status, output }), failure + output);
  });
}

export function completedModelCheck({ status, output }) {
  return status === 0 && output.includes('No error has been found');
}

export function reachedTraceAcceptance({ status, output }) {
  return status !== 0 && output.includes('Invariant NeverAccepted is violated');
}

export function firstCheckerError(output) {
  return output.split('\n').find(line => line.startsWith('Error:'));
}

export function traceAccepted(result, { firstError = false } = {}) {
  if (result.status === 12 && reachedTraceAcceptance(result)) return true;
  if (completedModelCheck(result)) return false;
  throw new Error(firstError ? firstCheckerError(result.output) ?? result.output : result.output);
}

export const hostTraceConfig = [
  'INIT HostInit',
  'NEXT HostNext',
  'CHECK_DEADLOCK FALSE',
  'INVARIANTS WellTyped NeverAccepted',
  '',
].join('\n');

export function hostTraceAccepted(result, label) {
  if (result.status === 'invariant-violation' && result.violation?.name === 'NeverAccepted') return true;
  if (result.status === 'success') return false;
  throw new Error(`${label} checker ${result.status}: ${result.failure?.message ?? result.violation?.name}`);
}

export function modelTraceAccepted(result) {
  if (result.status === 'success') return false;
  assert.equal(result.status, 'invariant-violation', JSON.stringify(result.failure));
  assert.equal(result.violation.name, 'NeverAccepted');
  return true;
}

export const tlaHostValue = x => Array.isArray(x) ? '<<' + x.map(tlaHostValue).join(', ') + '>>'
  : typeof x === 'object' ? '[' + Object.entries(x).map(([k,v]) => k + ' |-> ' + tlaHostValue(v)).join(', ') + ']'
  : typeof x === 'boolean' ? (x ? 'TRUE' : 'FALSE') : JSON.stringify(x);

export const tlaHostTuple = value => Array.isArray(value) ? '<<' + value.map(tlaHostTuple).join(', ') + '>>'
  : typeof value === 'boolean' ? (value ? 'TRUE' : 'FALSE') : JSON.stringify(value);

export function tlaTraceValue(value) {
  if (Array.isArray(value)) return `<<${value.map(tlaTraceValue).join(', ')}>>`;
  if (typeof value === 'boolean') return value ? 'TRUE' : 'FALSE';
  if (typeof value === 'number' && Number.isSafeInteger(value)) return String(value);
  if (typeof value === 'string') return JSON.stringify(value);
  return `[${Object.entries(value).map(([name, entry]) => `${name} |-> ${tlaTraceValue(entry)}`).join(', ')}]`;
}

export function fixtureTraceChecks(base, model, blank, checker) {
  const fields = Object.keys(blank);
  const trace = `Trace${model}`;

  function normalize(step) {
    const record = { ...blank, ...step };
    return Object.fromEntries(fields.map(name => [name, record[name]]));
  }

  function observation(steps) {
    return [
      `---- MODULE ${model}Observation ----`,
      'EXTENDS Sequences',
      `Steps == ${tlaTraceValue(steps.map(normalize))}`,
      'Goal == Len(Steps)',
      '====',
      '',
    ].join('\n');
  }

  function checkFixture(steps) {
    return withScratch(`react-tla-${model.toLowerCase()}-`, scratch => {
      for (const file of [model + '.tla', trace + '.tla']) {
        cpSync(new URL(file, base), join(scratch, file));
      }
      writeFileSync(join(scratch, model + 'Observation.tla'), observation(steps));
      cpSync(new URL(trace + '.trace.cfg', base), join(scratch, 'Trace.cfg'));
      const result = checker.checkModule(trace + '.tla', 'Trace.cfg', scratch);
      if (/Invariant WellTyped is violated/.test(result.output)) {
        throw new Error(`Trace was not well typed:\n${result.output}`);
      }
      return { accepted: reachedTraceAcceptance(result), output: result.output };
    });
  }

  return { normalize, observation, checkFixture };
}

export function runFixtureChecks(fixtures, checkFixture) {
  let failed = 0;
  for (const fixture of fixtures) {
    const { accepted, output } = checkFixture(fixture.steps);
    if (!accepted) {
      failed += 1;
      console.error(`FAIL ${fixture.id}\n${output}`);
    } else {
      const states = output.match(/(\d+) states generated/)?.[1] ?? '?';
      console.log(`PASS ${fixture.id} (${states} states, NeverAccepted violated)`);
    }
  }
  if (failed) process.exitCode = 1;
}
