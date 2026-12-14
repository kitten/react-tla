import assert from 'node:assert/strict';
import { execFile, execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import Module from 'node:module';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { promisify } from 'node:util';

const exec = promisify(execFile);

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

export const tlaHostValue = x => Array.isArray(x) ? '<<' + x.map(tlaHostValue).join(', ') + '>>'
  : typeof x === 'object' ? '[' + Object.entries(x).map(([k,v]) => k + ' |-> ' + tlaHostValue(v)).join(', ') + ']'
  : typeof x === 'boolean' ? (x ? 'TRUE' : 'FALSE') : JSON.stringify(x);

export const tlaHostTuple = value => Array.isArray(value) ? '<<' + value.map(tlaHostTuple).join(', ') + '>>'
  : typeof value === 'boolean' ? (value ? 'TRUE' : 'FALSE') : JSON.stringify(value);
