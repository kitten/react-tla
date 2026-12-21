import {readConfig} from '../src/checker/parse-config.mjs';
import {checkedReplayStage, invalidEvidence, pristineWitness, rememberReplay, sameWordProfile} from '../src/checker/evidence.mjs';
import assert from 'node:assert/strict';
import { execFile, execFileSync, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import Module, { createRequire } from 'node:module';
import { constants, tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { moduleCode } from '../src/contracts/module-code.mjs';
import { checkCaptureEvents, isCapturedRows } from './release-capture.mjs';
import { replayValues, storeText } from './trace-tags.mjs';
import { completeWordCursor, finalReplayCounts, rejectedTamperedWord, releaseReactVersion } from './replay-validation.mjs';

const exec = promisify(execFile);
const builtReactStampMessage = 'Source checkout only · Run pnpm build react for the current pin';
const activeScratches = new Set();
const repoRoot = fileURLToPath(new URL('../', import.meta.url));
const sha40 = /^[0-9a-f]{40}$/;
const tlaIdentifier = /^[A-Za-z_]\w*$/;

export function runInherited({ executable, argv, cwd, env }, { unknownSignal } = {}) {
  const { error, status, signal } = spawnSync(executable, argv, { cwd, env, stdio: 'inherit' });
  return { error, status: status ?? (128 + (constants.signals[signal] ?? unknownSignal)) };
}

export function modelEngine(value, invalidMessage) {
  const engine = value || 'everystate';
  if (engine !== 'everystate') throw new Error(invalidMessage(engine));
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
  const { error, status, signal, stdout, stderr } = spawnSync(
    process.execPath,
    [script, ...args],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
  );
  if (error) throw error;
  if (status !== 0) {
    const lines = (stderr ?? '').split('\n').map(line => line.trim());
    if (status !== null && (lines.includes(builtReactStampMessage) || lines.includes(`Error: ${builtReactStampMessage}`))) {
      for (const dir of activeScratches) rmSync(dir, { recursive: true, force: true });
      activeScratches.clear();
      console.error(builtReactStampMessage);
      process.exit(status);
    }
    if (stderr) process.stderr.write(stderr);
    const reason = signal ? `terminated by signal ${signal}` : `exited with status ${status}`;
    throw new Error(`Command failed: ${process.execPath} ${[script, ...args].join(' ')} (${reason})`);
  }
  return JSON.parse(stdout);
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
  activeScratches.add(scratch);
  const clean = () => {
    activeScratches.delete(scratch);
    rmSync(scratch, { recursive: true, force: true });
  };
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
    for (const file of files) cpSync(new URL(file, base), join(scratch, basename(file)));
    const { source, config } = replay();
    writeFileSync(join(scratch, 'Replay.tla'), source);
    writeFileSync(join(scratch, 'Replay.cfg'), config);
    const result = checkModule('Replay.tla', 'Replay.cfg', scratch);
    assert.ok(completedModelCheck(result), failure + result.output);
  });
}

function cleanCompletion(run) {
  return run?.status === 0 && !run.error && !run.signal && typeof run.output === 'string' &&
    /^Model checking completed\. No error has been found\.?\r?$/m.test(run.output) && !firstCheckerError(run.output);
}

export function completedModelCheck(run) {
  if (invalidEvidence(run) || !cleanCompletion(run)) return false;
  const counts = finalReplayCounts(run.output);
  return Boolean(counts && counts.distinct > 0 && counts.generated >= counts.distinct);
}

export function reachedTraceAcceptance(run, word) {
  if (invalidEvidence(run) || run?.status !== 12 || run.error || run.signal || typeof run.output !== 'string' ||
      /^Model checking completed\./m.test(run.output)) return false;
  // Full checker logs must establish a single, complete counterexample.
  // Abbreviated diagnostics from callers can omit the graph summary.
  const headers = run.output.match(/^(?:TLC2 Version .*everystate |everystate \S+ \(WebAssembly,)/gm);
  if (headers && (headers.length !== 1 || loadCheckReport().parseViolation(run)?.property !== 'NeverAccepted')) return false;
  const first = firstCheckerError(run.output);
  // The public diagnostic-only form has no caller-supplied word to compare.
  if (word === undefined) return /^Error: Invariant NeverAccepted is violated(?:\.| by the initial state:)$/.test(first);
  const { rows, cursor = 'cursor', cursorStart = 0, hidden = false } = word;
  if (!Number.isSafeInteger(rows) || rows < 0 || (cursorStart !== 0 && cursorStart !== 1)) return false;
  const errors = run.output.match(/^[ \t]*Error:.*$/gm) ?? [];
  if (errors.length !== (rows === 0 ? 1 : 2) || /^(?:Back to state|Stuttering)\b/m.test(run.output)) return false;
  if (rows === 0) {
    if (!headers && /^State /m.test(run.output)) return false;
    if (first !== 'Error: Invariant NeverAccepted is violated by the initial state:') return false;
    const bindings = [...run.output.matchAll(/^(?:\/\\ )?(\w+) = (.*)$/gm)]
      .filter(match => match[1] === cursor);
    return bindings.length === 1 && bindings[0][2] === String(cursorStart);
  }
  if (first !== 'Error: Invariant NeverAccepted is violated.') return false;
  // A queue replay may run hidden work between two input rows.
  const states = hidden ? [...run.output.matchAll(/^State \d+: .+$/gm)].length : rows + 1;
  return completeWordCursor(run.output, states, rows, cursor, cursorStart, { stopAtGoal: true });
}

export function firstCheckerError(output) {
  return output.match(/^[ \t]*Error:.*$/m)?.[0].trim();
}

export function traceAccepted(result, options = {}) {
  const { firstError = false } = options;
  if (reachedTraceAcceptance(result, 'rows' in options ? options : undefined)) return true;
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

// JSON escapes for backspace and UTF-16 code units lose their leading
// backslash in everystate source literals. Never check a different string.
function literal(value) {
  if (typeof value === 'string') {
    for (const character of value) {
      const code = character.codePointAt(0);
      if ((code < 32 && !'\n\r\t\f'.includes(character)) || (code >= 0xd800 && code <= 0xdfff))
        throw new TypeError('Unsupported character in TLA+ string literal');
    }
  }
  return JSON.stringify(value);
}

export const tlaHostValue = x => Array.isArray(x) ? '<<' + x.map(tlaHostValue).join(', ') + '>>'
  : typeof x === 'object' ? '[' + Object.entries(x).map(([k,v]) => k + ' |-> ' + tlaHostValue(v)).join(', ') + ']'
  : typeof x === 'boolean' ? (x ? 'TRUE' : 'FALSE') : literal(x);

export const tlaHostTuple = value => Array.isArray(value) ? '<<' + value.map(tlaHostTuple).join(', ') + '>>'
  : typeof value === 'boolean' ? (value ? 'TRUE' : 'FALSE') : literal(value);

export function tlaTraceValue(value) {
  if (Array.isArray(value)) return `<<${value.map(tlaTraceValue).join(', ')}>>`;
  if (typeof value === 'boolean') return value ? 'TRUE' : 'FALSE';
  if (typeof value === 'number' && Number.isSafeInteger(value)) return String(value);
  if (typeof value === 'string') return literal(value);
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
      if (/^Error: Invariant WellTyped is violated\b/m.test(result.output)) {
        throw new Error(`Trace was not well typed:\n${result.output}`);
      }
      return { accepted: traceAccepted(result, { rows: steps.length }), output: result.output };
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

function inspectRevision() {
  if (existsSync(join(repoRoot, '.git'))) {
    const env = { ...process.env };
    delete env.GIT_DIR;
    delete env.GIT_WORK_TREE;
    try {
      const status = execFileSync('git', ['status', '--porcelain'], { cwd: repoRoot, env, encoding: 'utf8' });
      if (status.length > 0) return { revision: null, dirty: true };
      const revision = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: repoRoot, env, encoding: 'utf8' }).trim();
      return { revision: sha40.test(revision) ? revision : null, dirty: false };
    } catch {
      return { revision: null, dirty: false };
    }
  }
  const manifestPath = join(repoRoot, 'package.json');
  if (existsSync(manifestPath)) {
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
    if (Object.hasOwn(manifest, 'gitHead') && typeof manifest.gitHead === 'string' && sha40.test(manifest.gitHead)) {
      return { revision: manifest.gitHead, dirty: false };
    }
  }
  const stamp = join(repoRoot, 'react-tla.sha');
  if (existsSync(stamp)) {
    const revision = readFileSync(stamp, 'utf8').replace(/\r?\n$/, '');
    if (sha40.test(revision)) return { revision, dirty: false };
  }
  return { revision: null, dirty: false };
}

export function reactTlaRevision() {
  return inspectRevision().revision;
}

// A recorded word makes no claim about the scheduler's other choices.
const traceCaveat = 'premises not applicable: trace replay';

// Only the original accepted result carries the kit's record of its origin.
// Ignore caller-supplied fields, including those on a copy of a genuine result.
const replayOrigins = new WeakMap();

function recordReplay(result) {
  replayOrigins.set(result, result.traceOrigin);
  result.claim.traceOrigin = result.traceOrigin;
  if (result.traceOrigin === 'supplied by caller') result.claim.caveats.push('trace origin not verified');
  return result;
}

export function recordedTraceOrigin(result) {
  if (invalidEvidence(result)) return 'supplied by caller';
  return replayOrigins.get(result) ?? 'supplied by caller';
}

export function replayLibraryTrace({
  model,
  config,
  rows,
  events, requiredEvents = [], codec, valueFields,
  checkModule,
  libraries = [],
  reactVersion,
  projection,
  reactTlaRevision: suppliedRevision,
  witnessName = 'Witness',
  prefix = 'react-tla-library-replay-',
  workers = 1,
} = {}) {
  if (typeof model !== 'string' || !tlaIdentifier.test(model)) {
    throw new TypeError('model must be a valid TLA+ module name');
  }
  if (typeof witnessName !== 'string' || !tlaIdentifier.test(witnessName)) {
    throw new TypeError('witnessName must be a valid TLA+ identifier');
  }
  if (typeof config !== 'string' || !config.trim()) {
    throw new TypeError('config must be a non-empty config file path');
  }
  if (typeof checkModule !== 'function') {
    throw new TypeError('checkModule must be a function');
  }
  if (!Array.isArray(libraries) && typeof libraries !== 'function') {
    throw new TypeError('libraries must be an array or resolver function');
  }
  if (!Number.isSafeInteger(workers) || workers < 1) {
    throw new TypeError('workers must be a positive integer');
  }

  const loadedReactVersion = typeof reactVersion === 'string' && reactVersion.length > 0 && reactVersion === reactVersion.trim()
    ? reactVersion
    : null;
  const { revision: detectedRevision, dirty } = inspectRevision();
  const explicitRevision = typeof suppliedRevision === 'string' && sha40.test(suppliedRevision)
    ? suppliedRevision
    : null;
  const revision = suppliedRevision !== undefined ? explicitRevision : detectedRevision;

  const traceOrigin = isCapturedRows(rows) ? 'captured in this process' : 'supplied by caller';
  const fail = (reason, extra = {}) => ({
    accepted: false,
    traceOrigin,
    claim: { traceOrigin: 'none', caveats: [traceCaveat] },
    reason,
    rows: Array.isArray(rows) ? rows.length : 0,
    lastKind: null,
    drainedCount: 0,
    reactVersion: loadedReactVersion,
    expectedReactVersion: releaseReactVersion,
    reactTlaRevision: revision,
    states: null,
    status: null,
    output: null,
    ...extra,
  });

  if (dirty) return fail('react-tla checkout has uncommitted changes', { reactTlaRevision: null });
  if (suppliedRevision !== undefined) {
    if (explicitRevision === null) return fail('reactTlaRevision must be a 40-character lowercase hex revision');
    if (detectedRevision !== null && explicitRevision !== detectedRevision) {
      return fail(`react-tla revision mismatch: ${explicitRevision} !== ${detectedRevision}`);
    }
  } else if (revision === null) {
    return fail('Missing react-tla revision');
  }

  if (loadedReactVersion === null) return fail('Missing loaded React version');
  if (loadedReactVersion !== releaseReactVersion) {
    return fail(`Unexpected React version ${loadedReactVersion} (expected ${releaseReactVersion})`);
  }

  if (!Array.isArray(rows) || rows.length === 0) {
    return fail('Replay trace must be a non-empty array ending with a "drained" row');
  }
  let drainedCount = 0;
  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i];
    if (typeof row !== 'object' || row === null || Array.isArray(row) ||
        !Object.prototype.propertyIsEnumerable.call(row, 'kind') ||
        typeof row.kind !== 'string' || row.kind.length === 0) {
      return fail(`Invalid observation row at index ${i}`);
    }
    if (row.kind === 'drained') drainedCount += 1;
  }
  const lastKind = rows[rows.length - 1].kind;
  if (lastKind !== 'drained') {
    return fail(`Replay trace must end with a "drained" row (got "${lastKind}")`, { lastKind, drainedCount });
  }

  const requirements = checkCaptureEvents({rows, events}, requiredEvents);
  if (!requirements.pass) return fail(requirements.reason, {lastKind, drainedCount});
  let values;
  try {
    values = replayValues({rows, codec, valueFields}, true);
  } catch (error) {
    return fail(error.message, {lastKind, drainedCount});
  }
  const configText = readFileSync(config, 'utf8');
  const code = moduleCode(configText);
  const {properties} = readConfig(code);
  const required = new Map([
    ['SelectorStoreTrace', ['ReplaySelectors']],
    ['CacheRouterTrace', ['ReplayRouter']],
    ['DevToolsHookTrace', ['Replay', 'CommitMetadata']],
  ]).get(model);
  const words = [...code.matchAll(/\bWord\s*<-\s*(\w+)/g)];
  if (words.length !== 1 || words[0][1] !== witnessName || !properties.size ||
      (required && (!/\bSPECIFICATION\s+TraceSpec\b/.test(code) ||
        required.some(name => properties.get(name) !== 'INVARIANT')))) {
    return fail('Expected a trace configuration binding Word to ' + witnessName +
      ' and checking the replay properties', {lastKind, drainedCount});
  }
  const witnessSource = tlaTraceValue(values.rows);

  return withScratch(prefix, scratch => {
    const file = join(scratch, 'LibraryReplay.tla');
    const cfg = join(scratch, 'LibraryReplay.cfg');
    const source = [
      '---- MODULE LibraryReplay ----',
      `EXTENDS ${model}`,
      `${witnessName} == ${witnessSource}`,
      'LibraryReplayBound == Word = ' + witnessName,
      'LibraryReplayPending == cursor # ' + rows.length,
      '====',
      '',
    ].join('\n');
    writeFileSync(file, source);
    const checkedConfig = configText + '\nINVARIANT LibraryReplayBound\n';
    writeFileSync(cfg, checkedConfig);
    const resolvedLibraries = typeof libraries === 'function' ? libraries(file) : libraries;
    const run = checkModule(file, cfg, scratch, workers, resolvedLibraries);
    const output = typeof run?.output === 'string' ? run.output : null;
    const status = typeof run?.status === 'number' ? run.status : null;
    const base = { lastKind, drainedCount, status, output };

    if (!run || typeof run !== 'object' || run.error || run.signal) {
      return fail('Checker did not complete normally', base);
    }
    if (!output || !cleanCompletion(run) ||
        !/Model checking completed\. No error has been found\./.test(output) ||
        /^\s*Error:/m.test(output) || !/^Finished in /m.test(output)) {
      const errorLine = output?.split('\n').map(line => line.trim()).find(line => line.startsWith('Error:'));
      const diagnostic = errorLine ?? (output ? `Checker exited with status ${status}` : 'Missing checker output');
      return fail(diagnostic, base);
    }
    const states = finalReplayCounts(output);
    if (!states || states.generated < states.distinct) {
      return fail('Checker output did not end with a drained queue (0 states left on queue)', base);
    }
    if (states.distinct < rows.length + 1) {
      return fail(`Incomplete trace replay: ${states.distinct} distinct states for ${rows.length} rows`, { ...base, states });
    }
    // A large search need not consume the supplied word. Ask for a
    // concrete path to its end under the same profile and bindings.
    const witnessConfig = join(scratch, 'LibraryReplayEnd.cfg');
    const pendingConfig = checkedConfig + 'INVARIANT LibraryReplayPending\n';
    writeFileSync(witnessConfig, pendingConfig);
    const acceptance = checkModule(file, witnessConfig, scratch, workers, resolvedLibraries);
    if (!checkedReplayStage(run, 'LibraryReplay', source, checkedConfig) ||
        !checkedReplayStage(acceptance, 'LibraryReplay', source, pendingConfig) ||
        pristineWitness(run, acceptance, 'LibraryReplayPending') === false) {
      return fail('Library cursor witness must use the staged replay profile', {...base, states});
    }
    if (!loadCheckReport().completeLibraryAcceptance(acceptance, rows.length)) {
      return fail('Incomplete library replay cursor path', {...base, states});
    }
    return rememberReplay(recordReplay({
      accepted: true,
      acceptance,
      traceOrigin,
      claim: { evidence: 'real trace replay', caveats: [traceCaveat] },
      rows: rows.length,
      lastKind,
      drainedCount,
      reactVersion: loadedReactVersion,
      expectedReactVersion: releaseReactVersion,
      reactTlaRevision: revision,
      states,
      status,
      output,
    }), {rows, model, run, word: witnessSource, projection,
      properties: [...properties.keys()]});
  });
}

const requireHostHelper = createRequire(import.meta.url);
let checkReportModule;
const loadCheckReport = () => (checkReportModule ??= requireHostHelper('../src/checker/check-report.mjs'));

// Look through reachable replay helpers, including modules supplied
// in a library directory. An unused example alongside a model is harmless.
function usesPermissiveQueue(main, home, libraries) {
  const { moduleImports } = requireHostHelper('../src/checker/specs.mjs');
  const files = new Set([main]);
  let classSelection = false;
  let reservedPublication = false;
  for (const file of files) {
    const code = moduleCode(readFileSync(file, 'utf8'));
    if (basename(file) !== 'UpdateQueueClassSelection.tla' && /\bPublishReserved\b/.test(code)) reservedPublication = true;
    for (const name of moduleImports(code)) {
      if (name === 'UpdateQueueEnvironment') return true;
      if (name === 'UpdateQueueClassSelection') classSelection = true;
      for (const dir of [home, ...libraries]) {
        const path = join(dir, name + '.tla');
        if (existsSync(path)) {
          files.add(path);
          break;
        }
      }
    }
  }
  return classSelection && reservedPublication;
}

function validateObservationRows(rows, label) {
  if (!Array.isArray(rows) || rows.length === 0) {
    return { ok: false, reason: `${label} must be a non-empty array of observation rows`, drainedCount: 0, lastKind: null };
  }
  let drainedCount = 0;
  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i];
    if (typeof row !== 'object' || row === null || Array.isArray(row) ||
        !Object.prototype.propertyIsEnumerable.call(row, 'kind') ||
        typeof row.kind !== 'string' || row.kind.length === 0) {
      return { ok: false, reason: `Invalid observation row in ${label} at index ${i}`, drainedCount, lastKind: null };
    }
    if (row.kind === 'drained') drainedCount += 1;
  }
  return { ok: true, drainedCount, lastKind: rows[rows.length - 1].kind };
}

function resolveFaultSpec(spec, goodWord, tamperedWord, defaultConfig, label) {
  if (typeof spec === 'function') {
    return { source: spec(goodWord, tamperedWord), config: defaultConfig, modules: {} };
  }
  if (typeof spec === 'string') {
    return { source: spec, config: defaultConfig, modules: {} };
  }
  if (spec && typeof spec === 'object' && Object.hasOwn(spec, 'source')) {
    const source = typeof spec.source === 'function' ? spec.source(goodWord, tamperedWord) : spec.source;
    if (typeof source !== 'string' || !source.trim()) {
      throw new TypeError(`${label} source must be a non-empty string`);
    }
    const config = Object.hasOwn(spec, 'config') ? spec.config : defaultConfig;
    const extraModules = Object.hasOwn(spec, 'modules') ? spec.modules : {};
    return { source, config, modules: extraModules };
  }
  throw new TypeError(`${label} must be a source string, render function, or { source, config?, modules? } object`);
}

export function replayWordTrace({
  model,
  renderModule,
  safetyConfig,
  acceptConfig,
  properties,
  faults,
  rows,
  events, requiredEvents = [], codec, valueFields,
  tamperedRows, tamperedCodec,
  checkModule,
  modules = {},
  libraries = [],
  reactVersion,
  projection,
  reactTlaRevision: suppliedRevision,
  acceptProperty = 'NeverAccepted',
  cursor = 'cursor', cursorStart = 1,
  minStates,
  prefix = 'react-tla-word-replay-',
  workers = 1,
} = {}, context) {
  if (typeof model !== 'string' || !tlaIdentifier.test(model)) {
    throw new TypeError('model must be a valid TLA+ module name');
  }
  if (typeof renderModule !== 'function') {
    throw new TypeError('renderModule must be a function');
  }
  if (typeof safetyConfig !== 'string' || !safetyConfig.trim()) {
    throw new TypeError('safetyConfig must be a non-empty config string');
  }
  if (typeof acceptConfig !== 'string' || !acceptConfig.trim()) {
    throw new TypeError('acceptConfig must be a non-empty config string');
  }
  if (!Array.isArray(properties) || properties.length === 0) {
    throw new TypeError('properties must be a non-empty array');
  }
  if (!Array.isArray(faults) && (typeof faults !== 'object' || faults === null)) {
    throw new TypeError('faults must be an array or object map of fault specifications');
  }
  if (typeof checkModule !== 'function') {
    throw new TypeError('checkModule must be a function');
  }
  if (typeof acceptProperty !== 'string' || !tlaIdentifier.test(acceptProperty)) {
    throw new TypeError('acceptProperty must be a valid TLA+ identifier');
  }
  if (typeof modules !== 'object' || modules === null || Array.isArray(modules)) {
    throw new TypeError('modules must be a plain object mapping filenames to file contents');
  }
  if (!Array.isArray(libraries) && typeof libraries !== 'function') {
    throw new TypeError('libraries must be an array or resolver function');
  }
  if (minStates !== undefined && (!Number.isSafeInteger(minStates) || minStates < 1)) {
    throw new TypeError('minStates must be a positive integer');
  }
  if (!Number.isSafeInteger(workers) || workers < 1) {
    throw new TypeError('workers must be a positive integer');
  }

  const loadedReactVersion = typeof reactVersion === 'string' && reactVersion.length > 0 && reactVersion === reactVersion.trim()
    ? reactVersion
    : null;
  const versionMatch = loadedReactVersion !== null && loadedReactVersion === releaseReactVersion;
  const { revision: detectedRevision, dirty } = inspectRevision();
  const explicitRevision = typeof suppliedRevision === 'string' && sha40.test(suppliedRevision)
    ? suppliedRevision
    : null;
  const revision = suppliedRevision !== undefined ? explicitRevision : detectedRevision;

  const traceOrigin = isCapturedRows(rows) ? 'captured in this process' : 'supplied by caller';
  const fail = (reason, extra = {}) => ({
    accepted: false,
    traceOrigin,
    reason,
    rows: Array.isArray(rows) ? rows.length : 0,
    lastKind: null,
    drainedCount: 0,
    reactVersion: loadedReactVersion,
    loadedReactVersion,
    expectedReactVersion: releaseReactVersion,
    versionMatch,
    reactTlaRevision: revision,
    states: null,
    verdict: null,
    notices: [],
    claim: null,
    rejectedTampered: false,
    runs: null,
    ...extra,
  });

  if (dirty) return fail('react-tla checkout has uncommitted changes', { reactTlaRevision: null });
  if (suppliedRevision !== undefined) {
    if (explicitRevision === null) return fail('reactTlaRevision must be a 40-character lowercase hex revision');
    if (detectedRevision !== null && explicitRevision !== detectedRevision) {
      return fail(`react-tla revision mismatch: ${explicitRevision} !== ${detectedRevision}`);
    }
  } else if (revision === null) {
    return fail('Missing react-tla revision');
  }

  if (loadedReactVersion === null) return fail('Missing loaded React version');
  if (!versionMatch) {
    return fail(`Unexpected React version ${loadedReactVersion} (expected ${releaseReactVersion})`);
  }

  const goodCheck = validateObservationRows(rows, 'Replay trace');
  if (!goodCheck.ok) {
    return fail(
      Array.isArray(rows) && rows.length === 0
        ? 'Replay trace must be a non-empty array ending with a "drained" row'
        : goodCheck.reason,
      { lastKind: goodCheck.lastKind, drainedCount: goodCheck.drainedCount },
    );
  }
  const { lastKind, drainedCount } = goodCheck;
  if (lastKind !== 'drained') {
    return fail(`Replay trace must end with a "drained" row (got "${lastKind}")`, { lastKind, drainedCount });
  }

  const tamperedCheck = validateObservationRows(tamperedRows, 'Tampered trace');
  if (!tamperedCheck.ok) {
    return fail(tamperedCheck.reason, { lastKind, drainedCount });
  }

  const { consumerVerdict, modelVerdict, stageProfile } = loadCheckReport();
  const requirements = checkCaptureEvents({rows, events}, requiredEvents);
  if (!requirements.pass) return fail(requirements.reason, {lastKind, drainedCount});
  let values;
  try {
    values = replayValues({rows, codec, valueFields, tamperedRows, tamperedCodec, store: context === storeText}, true);
  } catch (error) {
    return fail(error.message, {lastKind, drainedCount});
  }
  const goodWord = tlaTraceValue(values.rows);
  const tamperedWord = tlaTraceValue(values.tamperedRows);
  const requiredStates = Math.max(rows.length + 1, minStates ?? 2);

  return withScratch(prefix, scratch => {
    const permissive = Symbol('permissiveReplayEnvironment');
    const mismatchedStages = [];
    const runStage = (subdir, source, cfgText, extraModules = {}) => {
      const home = join(scratch, subdir);
      const helpers = { ...modules, ...extraModules };
      stageProfile(home, model, source, cfgText, helpers);
      const tlaFile = join(home, `${model}.tla`);
      const cfgFile = join(home, `${model}.cfg`);
      const resolvedLibraries = typeof libraries === 'function' ? libraries(tlaFile) : libraries;
      if (subdir === 'pristine' && usesPermissiveQueue(tlaFile, home, resolvedLibraries)) {
        return permissive;
      }
      const run = checkModule(tlaFile, cfgFile, home, workers, resolvedLibraries);
      if (!checkedReplayStage(run, model, source, cfgText, helpers)) mismatchedStages.push(subdir);
      return run;
    };

    const pristineSource = renderModule(goodWord);
    const tamperedSource = renderModule(tamperedWord);
    const pristine = runStage('pristine', pristineSource, safetyConfig);
    if (pristine === permissive) {
      const reason = 'Use UpdateQueueClassSelection!Publish (LLP 0010 B9 and LLP 0445 B2). Permissive queue replay cannot establish intermediate frames.';
      return fail(reason, { lastKind, drainedCount, notices: [{
        id: 'permissiveReplayEnvironment', contracts: ['UpdateQueueContract'], declared: false, reason,
      }] });
    }

    let faultRuns;
    if (Array.isArray(faults)) {
      faultRuns = faults.map((spec, index) => {
        const resolved = resolveFaultSpec(spec, goodWord, tamperedWord, safetyConfig, `faults[${index}]`);
        return runStage(`fault-${index}`, resolved.source, resolved.config, resolved.modules);
      });
    } else {
      faultRuns = {};
      let index = 0;
      for (const [key, spec] of Object.entries(faults)) {
        const resolved = resolveFaultSpec(spec, goodWord, tamperedWord, safetyConfig, `faults.${key}`);
        faultRuns[key] = runStage(`fault-${index}`, resolved.source, resolved.config, resolved.modules);
        index += 1;
      }
    }

    const accepted = runStage('accept', pristineSource, acceptConfig);
    const rejected = runStage('tampered', tamperedSource, acceptConfig);
    const rejectedTampered = rejectedTamperedWord(rejected, modelVerdict) &&
      !mismatchedStages.includes('accept') && !mismatchedStages.includes('tampered') &&
      sameWordProfile(accepted, rejected);

    const verdict = consumerVerdict({
      skipBoundaryAudit: true, // This grades one recorded word without a consumer model.
      pristine,
      properties,
      faults: faultRuns,
      witnesses: [{ name: acceptProperty, run: accepted }],
      minStates: requiredStates,
      pristineConfig: safetyConfig,
    });

    const { notices } = verdict.claim;
    verdict.claim.caveats = verdict.claim.caveats.map(caveat =>
      caveat === 'boundary not audited' ? traceCaveat : caveat);

    const runs = { pristine, faults: faultRuns, accepted, rejected };
    const base = {
      lastKind,
      drainedCount,
      states: verdict.states,
      verdict,
      claim: verdict.claim,
      notices,
      rejectedTampered,
      runs,
    };

    if (mismatchedStages.length) {
      return fail(`Checker did not use the staged replay profile for ${mismatchedStages.join(', ')}`, base);
    }
    if (!verdict.pass) return fail(verdict.expected, base);
    // The safety search may explore suffixes after a premature acceptance.
    // Internal work may hold the cursor without consuming an observation.
    const reached = verdict.witnesses[0].states;
    if (reached <= rows.length || !completeWordCursor(accepted.output, reached, rows.length, cursor, cursorStart)) {
      return fail(`Incomplete acceptance trace: ${reached} states for ${rows.length} rows, check the cursor path`, base);
    }
    if (!rejectedTampered) {
      return fail(`Tampered trace was not rejected (${acceptProperty} did not hold)`, base);
    }

    verdict.claim.evidence = 'real trace replay';
    verdict.claim.caveats = verdict.claim.caveats.filter(caveat => caveat !== 'model only');
    return rememberReplay(recordReplay({
      accepted: true,
      traceOrigin,
      rows: rows.length,
      cursor, cursorStart,
      lastKind,
      drainedCount,
      reactVersion: loadedReactVersion,
      loadedReactVersion,
      expectedReactVersion: releaseReactVersion,
      versionMatch: true,
      reactTlaRevision: revision,
      states: verdict.states,
      verdict,
      claim: verdict.claim,
      notices,
      rejectedTampered: true,
      runs,
    }), {rows, model, run: pristine, word: goodWord, projection,
      properties: verdict.properties.map(p => p.name), tampered: tamperedWord});
  });
}
