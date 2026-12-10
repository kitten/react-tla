// Checks the kept FIFO projection (WireProj), the per-run wire alignment
// (WireAlign) and the two-run wire correspondence (WireMatch) with the
// tlapm of tla-ts 0.0.20, the finite TLC checks first, and the negative
// controls. A proof passes when tlapm proves every obligation (see prove).
// A TLC check passes when it completes with no error, and a probe when the
// named invariant is violated. Each proof control edits one file once and
// must leave an obligation of the named theorem unproved (toolbox range,
// verdict read from the obligation statuses). Each TLC control must fail.
//
//   node wire-proj.mjs [--tla <tla-ts dir>] [--jobs N] [--cold] [--only name]
//
// --tla defaults to $TLA_TS, then to the tla-ts package of the repo.
import { spawn } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { availableParallelism, tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const { values: options } = parseArgs({
  options: {
    tla: { type: 'string' },
    jobs: { type: 'string', default: '4' },
    cold: { type: 'boolean', default: false },
    only: { type: 'string', multiple: true, default: [] },
  },
});
const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, '../../..');
const tla = options.tla ?? process.env.TLA_TS
  ?? dirname(createRequire(join(repo, 'package.json')).resolve('tla-ts/package.json'));
const cli = join(tla, 'dist/cli.js');
const version = JSON.parse(readFileSync(join(tla, 'package.json'), 'utf8')).version;
if (version !== '0.0.20') throw new Error(`tla-ts ${version}; expected 0.0.20`);

const live = ['FlightScalarRunWake', 'FlightScalarIndependence', 'FlightScalarSchedule',
  'FlightScalarCallerCompose', 'FlightSymbolReserveRefine', 'FlightScalarDecodeCompose',
  'FlightRefRelease'].map((name) => join(repo, 'tree/l4/flight-wire', `${name}.tla`));
const own = ['WireProjDef.tla', 'WireProj.tla', 'WireAlign.tla', 'WireMatch.tla', 'WakeKeys.tla', 'WireProjMC.tla',
  'WireProjMC.cfg', 'WireAlignMC.tla', 'WireAlignMC.nf2.cfg', 'WireAlignMC.nf3.cfg'].map((name) => join(here, name));
const modules = ['WireProj', 'WireAlign', 'WireMatch'];

// TLC: the finite checks, then reachability probes that must be violated.
const tlcChecks = [
  { name: 'wireproj-mc', spec: 'WireProjMC', cfg: 'WireProjMC.cfg' },
  { name: 'align-nf2', spec: 'WireAlignMC', cfg: 'WireAlignMC.nf2.cfg' },
  { name: 'align-nf3', spec: 'WireAlignMC', cfg: 'WireAlignMC.nf3.cfg' },
  { name: 'probe-imp-taken', spec: 'WireAlignMC', cfg: 'WireAlignMC.nf2.cfg', probe: 'NoImpTaken' },
  { name: 'probe-two-imports', spec: 'WireAlignMC', cfg: 'WireAlignMC.nf2.cfg', probe: 'NoTwoImps' },
];
const tlcControls = [
  { name: 'tlc-projection-unordered', spec: 'WireProjMC', cfg: 'WireProjMC.cfg', file: 'WireProjDef.tla',
    find: '  /\\ Inc(f, Len(sq))\n', replace: '' },
  { name: 'tlc-e3745-pops-imports-always', spec: 'WireAlignMC', cfg: 'WireAlignMC.nf2.cfg',
    file: 'FlightScalarRunWake.tla', find: `iq' = IF dlab = "imp" THEN Tail(iq) ELSE iq`, replace: `iq' = Tail(iq)` },
];

// Proof controls: the generic projection, restated live effects, the
// alignment premises and the product relation.
const controls = [
  { name: 'projection-unordered', file: 'WireProjDef.tla', module: 'WireProj', theorem: 'WRHeadK',
    find: '  /\\ Inc(f, Len(sq))\n', replace: '' },
  { name: 'projection-range-subset', file: 'WireProjDef.tla', module: 'WireProj', theorem: 'WRHeadK',
    find: '{f[j] : j \\in Idx(sq)} = KIdx(bq)', replace: '{f[j] : j \\in Idx(sq)} \\subseteq KIdx(bq)' },
  { name: 'import-row-other-key', file: 'FlightScalarRunWake.tla', module: 'WireAlign', theorem: 'ImpJKey',
    find: '{}, r.ref[2])', replace: '{}, r.ref[1])' },
  { name: 'e3745-pops-imports-always', file: 'FlightScalarRunWake.tla', module: 'WireAlign', theorem: 'ClientQ',
    find: `iq' = IF dlab = "imp" THEN Tail(iq) ELSE iq`, replace: `iq' = Tail(iq)` },
  { name: 'backpressure-skips-head', file: 'FlightScalarRunWake.tla', module: 'WireAlign', theorem: 'FlushImpQ',
    find: 'ELSE {Tail(imp)[k].id : k \\in DOMAIN Tail(imp)}', replace: 'ELSE {imp[k].id : k \\in DOMAIN imp}' },
  { name: 'no-p2695-premise', file: 'WireAlign.tla', module: 'WireAlign', theorem: 'ClientQ',
    find: 'ASSUME ClientStep, after \\in AfterS, CaseP', replace: 'ASSUME ClientStep, after \\in AfterS' },
  { name: 'no-after-invariant', file: 'WireAlign.tla', module: 'WireAlign', theorem: 'QKeep',
    find: '  /\\ after \\in {"none", "D1040", "T370"}\n', replace: '' },
  { name: 'begin-row-swaps-queues', file: 'FlightScalarRunWake.tla', module: 'WireAlign', theorem: 'BeginRowQ',
    find: `chead' = IF Head(wire).tag = "imp" THEN Head(iq) ELSE Head(rq)`,
    replace: `chead' = IF Head(wire).tag = "imp" THEN Head(rq) ELSE Head(iq)` },
  { name: 'e3745-wake-uses-other-row', file: 'FlightScalarRunWake.tla', module: 'WireAlign',
    theorem: 'ImportSnapshotKeep', find: `dpc' = "wake" /\\ prow' = RowH`,
    replace: `dpc' = "wake" /\\ prow' = D!SymRowJ(0)` },
  { name: 'import-rows-not-renamed', file: 'WireMatch.tla', module: 'WireMatch', theorem: 'BeginRowKept',
    find: 'Mt <- LAMBDA r, s : s.key = r.key /\\ s.id = sg[r.id]', replace: 'Mt <- LAMBDA r, s : s.key = r.key' },
  { name: 'no-key-id-bridge', file: 'WireMatch.tla', module: 'WireMatch', theorem: 'BeginRowKept',
    find: 'ASSUME Ty, WRel, WRelP, IKq, IKp, B!BeginRow, Sm!BeginRow', replace: 'ASSUME Ty, WRel, WRelP, IKp, B!BeginRow, Sm!BeginRow' },
  { name: 'wire-drops-regular-rows', file: 'WireMatch.tla', module: 'WireMatch', theorem: 'FlushRegKept',
    find: 'WW == INSTANCE WireProj WITH Kp <- LAMBDA e : e.tag = "reg" \\/ e.json[1][2][2] \\in KK',
    replace: 'WW == INSTANCE WireProj WITH Kp <- LAMBDA e : e.json[1][2][2] \\in KK' },
  { name: 'k4-kept-after-removed', file: 'WireMatch.tla', module: 'WireMatch', theorem: 'K4Removed',
    find: ',\n         \\A k \\in DOMAIN Tail(bimp) : Tail(bimp)[k].ref[2] \\notin KK\n', replace: '\n' },
  { name: 'k4-skip-not-renamed', file: 'WireMatch.tla', module: 'WireMatch', theorem: 'FlushImpKept',
    find: "sskip' = {sg[x] : x \\in bskip' \\cap KI}\n<1>.", replace: "sskip' = bskip' \\cap KI\n<1>." },
];

const jobs = Number(options.jobs);
if (!Number.isInteger(jobs) || jobs < 1) throw new Error('--jobs takes a positive integer');
const threads = String(Math.max(1, Math.floor(availableParallelism() / jobs)));

const header = /^(?:THEOREM|LEMMA)\s+(\w+)\s*==/;
function theoremLines(source, name) {
  const starts = source.split('\n').flatMap((line, index) => {
    const match = header.exec(line);
    return match ? [{ name: match[1], start: index + 1 }] : [];
  });
  const at = starts.findIndex((entry) => entry.name === name);
  if (at < 0) return undefined;
  return { start: starts[at].start, end: (starts[at + 1]?.start ?? source.split('\n').length + 1) - 1 };
}

function statuses(output) {
  const done = new Set();
  const tried = new Set();
  for (const [, block] of output.matchAll(/@!!BEGIN\n([\s\S]*?)@!!END/g)) {
    if (!block.includes('@!!type:obligation\n')) continue;
    const id = /@!!id:(\d+)/.exec(block)?.[1];
    const status = /@!!status:([a-z ]+)/.exec(block)?.[1];
    if (status === 'proved' || status === 'trivial') done.add(id);
    if (status === 'failed') tried.add(`${id}@${/@!!loc:(\d+)/.exec(block)?.[1]}`);
  }
  return { done, failed: [...new Set([...tried].filter((key) => !done.has(key.split('@')[0])).map((key) => key.split('@')[1]))] };
}

function run(dir, args) {
  return new Promise((done) => {
    const child = spawn(process.execPath, ['--stack-size=30000', cli, ...args], {
      cwd: dir, env: { ...process.env, TLAPM_CACHE_DIR: join(dir, '.tlacache') },
    });
    let output = '';
    child.stdout.on('data', (chunk) => { output += chunk; });
    child.stderr.on('data', (chunk) => { output += chunk; });
    child.on('close', (status) => done({ status, output }));
  });
}

// tla-ts 0.0.20 --summary can overcount obligations for some PICK steps,
// so the verdict is read per obligation in toolbox mode: every
// obligation of the module is proved or trivial, none failed, the count
// equals the toolbox total, and the summary has no missing or omitted proof.
async function prove(dir, module) {
  const started = Date.now();
  const proof = await run(dir, ['tlapm', '--toolbox', '0', '0', `${module}.tla`]);
  const summary = await run(dir, ['tlapm', '--summary', `${module}.tla`]);
  const total = /@!!type:obligationsnumber\n@!!count:(\d+)/.exec(proof.output)?.[1];
  const { done, failed: open } = statuses(proof.output);
  const gaps = [...summary.output.matchAll(/(missing|omitted)_proofs_count = (\d+)/g)].filter(([, , n]) => n !== '0');
  const ok = proof.status === 0 && total && String(done.size) === total && !open.length && !gaps.length;
  return { ok, seconds: Math.round((Date.now() - started) / 1000), proved: done.size, count: total,
    output: proof.output.slice(-3000) + summary.output };
}

async function tlc(dir, { spec, cfg, probe }) {
  let config = cfg;
  if (probe) {
    config = `probe-${probe}.cfg`;
    writeFileSync(join(dir, config), readFileSync(join(dir, cfg), 'utf8').replace(/INVARIANTS .*/, `INVARIANTS ${probe}`));
  }
  const started = Date.now();
  const result = await run(dir, ['-workers', threads, '-config', config, `${spec}.tla`]);
  const states = /(\d+) distinct states found/.exec(result.output)?.[1];
  const clean = /Model checking completed\. No error has been found\./.test(result.output);
  const violated = probe ? new RegExp(`Invariant ${probe} is violated`).test(result.output) : false;
  return { clean, violated, states, seconds: Math.round((Date.now() - started) / 1000), tail: result.output.slice(-1500) };
}

async function pool(items, width, task) {
  const results = new Array(items.length);
  let cursor = 0;
  async function worker() {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      results[index] = await task(items[index]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(width, items.length) }, () => worker()));
  return results;
}

function edit(dir, { file, find, replace }) {
  const target = join(dir, file);
  const source = readFileSync(target, 'utf8');
  if (source.split(find).length !== 2) return 'expected one source match';
  writeFileSync(target, source.replace(find, () => replace));
  return undefined;
}

const scratch = mkdtempSync(join(tmpdir(), 'wire-proj-'));
let failed = false;
const only = (name) => !options.only.length || options.only.includes(name);
try {
  const base = join(scratch, 'base');
  mkdirSync(base);
  for (const file of [...live, ...own]) cpSync(file, join(base, file.split('/').pop()));
  for (const check of tlcChecks.filter(({ name }) => only(name))) {
    const result = await tlc(base, check);
    const ok = check.probe ? result.violated : result.clean;
    if (!ok) failed = true;
    const verdict = check.probe ? `${check.probe} violated` : `${result.states} distinct states, no error`;
    console[ok ? 'log' : 'error'](`${ok ? 'PASS' : 'FAIL'} ${check.name}: ${ok ? verdict : result.tail}, ${result.seconds} s`);
  }
  for (const module of modules) {
    const result = await prove(base, module);
    if (!result.ok) {
      failed = true;
      console.error(`FAIL ${module}\n${result.output.slice(-4000)}`);
    } else {
      console.log(`PASS ${module}: ${result.proved} of ${result.count} obligations proved, ${result.seconds} s`);
    }
  }
  const tlcResults = await pool(tlcControls.filter(({ name }) => only(name)), jobs, async (control) => {
    const dir = join(scratch, control.name);
    cpSync(base, dir, { recursive: true });
    const error = edit(dir, control);
    if (error) return { control, error };
    return { control, ...(await tlc(dir, control)) };
  });
  for (const { control, error, clean, seconds } of tlcResults) {
    if (error || clean) {
      failed = true;
      console.error(`FAIL ${control.name}: ${error ?? 'TLC still passes'}`);
    } else {
      console.log(`PASS ${control.name} fails TLC, ${seconds} s`);
    }
  }
  const results = await pool(controls.filter(({ name }) => only(name)), jobs, async (control) => {
    const dir = join(scratch, control.name);
    cpSync(base, dir, { recursive: true });
    if (options.cold) rmSync(join(dir, '.tlacache'), { recursive: true, force: true });
    const error = edit(dir, control);
    if (error) return { control, error };
    const range = theoremLines(readFileSync(join(dir, `${control.module}.tla`), 'utf8'), control.theorem);
    if (!range) return { control, error: `no theorem ${control.theorem}` };
    const started = Date.now();
    const result = await run(dir, ['tlapm', '--threads', threads, '--toolbox', String(range.start), String(range.end),
      `${control.module}.tla`]);
    const { done, failed: open } = statuses(result.output);
    return { control, done: done.size, failed: open, tail: result.output.slice(-1500),
      seconds: Math.round((Date.now() - started) / 1000) };
  });
  for (const { control, error, done, failed: open, tail, seconds } of results) {
    if (error) {
      failed = true;
      console.error(`FAIL ${control.name}: ${error}`);
    } else if (!open.length) {
      failed = true;
      console.error(`FAIL ${control.name}: ${control.module}!${control.theorem} still proves (${done} obligations), ${seconds} s\n${tail}`);
    } else {
      console.log(`PASS ${control.name} breaks ${control.module}!${control.theorem} at line ${open.join(', ')}, ${done} proved, ${seconds} s`);
    }
  }
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
if (failed) process.exitCode = 1;
