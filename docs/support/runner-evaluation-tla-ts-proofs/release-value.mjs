// Checks the released-value and async-root lemmas with the tlapm
// of tla-ts 0.0.20 and runs their negative controls. A proof passes when
// tlapm proves every obligation and the summary count equals the proved
// count with no missing or omitted proof. Each control edits one module
// once and must leave an obligation of the named theorem unproved. A
// control proves only the lines of that theorem (toolbox range), and the
// verdict is read from the obligation statuses, not from the exit status.
// ReleaseValueRun cites HSpec and RASpecCP: check-idp.mjs checks them.
//
//   node release-value.mjs [--tla <tla-ts dir>] [--jobs N] [--cold] [--only name]
//
// --tla defaults to $TLA_TS, then to the tla-ts package of the repo. Without
// --cold, each control starts from the fingerprint cache of the passing proof
// run. Controls run N at a time, each tlapm with an equal share of the cores.
// Each tlapm runs in its own process group and is killed after 300 s.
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
const proofs = ['RootAccount', 'IdpProvenance', 'IdpProducer', 'IdpClient', 'IdpRootAccount',
  'RootRow', 'RootListProj', 'ReleaseValue', 'RootFieldWrite', 'ReleaseValueRun', 'RootReleaseValue',
  'RootAsyncValue'].map((name) => join(here, `${name}.tla`));
const checked = ['ReleaseValue', 'ReleaseValueRun', 'RootReleaseValue', 'RootAsyncValue'];

// Live controls break a statement that the value facts read. Proof
// controls remove a premise or a clause that a theorem needs.
const controls = [
  { name: 'l2215-no-fill', file: 'FlightRefRelease.tla', module: 'ReleaseValueRun', theorem: 'RvWake',
    find: "fill' = [fill EXCEPT ![Item(i)] = Sym]", replace: "fill' = fill" },
  { name: 'l2016-releases-null', file: 'FlightRefRelease.tla', module: 'ReleaseValueRun', theorem: 'RvWake',
    find: "oval' = [oval EXCEPT ![h] = hv[h]]", replace: "oval' = [oval EXCEPT ![h] = Null]" },
  { name: 'p1237-keeps-hval', file: 'FlightScalarRunWake.tla', module: 'ReleaseValueRun', theorem: 'RvParse',
    find: `IN /\\ hval' = IF hcur THEN [hval EXCEPT ![own] = "obj"] ELSE hval`,
    replace: `IN /\\ hval' = hval` },
  { name: 'wakeret-first-slot', file: 'FlightScalarRunWake.tla', module: 'ReleaseValue', theorem: 'RvRet',
    find: 'wl[j].h = Root /\\ wl[j].s = s /\\ wfill[j] = D!R!Sym',
    replace: 'wl[j].h = Root /\\ wl[1].s = s /\\ wfill[j] = D!R!Sym' },
  { name: 'wakeret-releases-null', file: 'FlightScalarRunWake.tla', module: 'ReleaseValue', theorem: 'RvRet',
    find: 'ELSE IF WakeRel(j) THEN D!OvalV(woval[j], c) ELSE cval[j]',
    replace: 'ELSE IF WakeRel(j) THEN D!NullV ELSE cval[j]' },
  { name: 'p2695-key-shift', file: 'FlightScalarDecodeCompose.tla', module: 'ReleaseValue', theorem: 'RvKeyP2695',
    find: "cval' = [cval EXCEPT ![i] = SymV(crow[i][1][2][2])]",
    replace: "cval' = [cval EXCEPT ![i] = SymV(crow[i][1][2][1])]" },
  { name: 'fill-no-done-clause', file: 'ReleaseValue.tla', module: 'ReleaseValue', theorem: 'RvRet',
    find: '    /\\ rpc = "done" => \\A j \\in DOMAIN wl : wfill[j] = D!R!Sym\n', replace: '' },
  { name: 'rvspec-without-ra', file: 'ReleaseValueRun.tla', module: 'ReleaseValueRun', theorem: 'RvSpec',
    find: '<1>3. Spec => []RA BY RASpecCP', replace: '<1>3. Spec => []RA BY PTL' },
  { name: 'no-pair-alignment', file: 'RootReleaseValue.tla', module: 'RootReleaseValue', theorem: 'JRetValue',
    find: '         AL, VR, VA\n', replace: '         VR, VA\n' },
  { name: 'no-value-renaming', file: 'RootReleaseValue.tla', module: 'RootReleaseValue', theorem: 'JRetValue',
    find: '         AL, VR, VA\n', replace: '         AL, VA\n' },
  { name: 'alignment-one-way', file: 'RootReleaseValue.tla', module: 'RootReleaseValue', theorem: 'JRetValue',
    find: 'AL == \\A k \\in kept : B!RvListed(F(k)) <=>',
    replace: 'AL == \\A k \\in kept : B!RvListed(F(k)) =>' },
  { name: 'ren-identity', file: 'RootReleaseValue.tla', module: 'RootReleaseValue', theorem: 'RenSym',
    find: 'Ren(x) == IF x.k = "sym" THEN [k |-> "sym", c |-> vr[x.c]] ELSE x', replace: 'Ren(x) == x' },
  { name: 'removed-wake-kept-ref', file: 'RootReleaseValue.tla', module: 'RootReleaseValue', theorem: 'BRetRemoved',
    find: '         NoKept, VA\n', replace: '         VA\n' },
  { name: 'cursor-misaligned', file: 'RootReleaseValue.tla', module: 'RootReleaseValue', theorem: 'JNullValue',
    find: 'bdpc = "P2357", sdpc = "P2357", bpi \\in kept, spi = pos[bpi], PVA',
    replace: 'bdpc = "P2357", sdpc = "P2357", bpi \\in kept, PVA' },
  { name: 'pos-not-injective', file: 'RootReleaseValue.tla', module: 'RootReleaseValue', theorem: 'JNullValue',
    find: '  /\\ \\A m, n \\in kept : m # n => pos[m] # pos[n]\n', replace: '' },
  { name: 'p2821-no-key-renaming', file: 'RootReleaseValue.tla', module: 'RootReleaseValue', theorem: 'JRefValue',
    find: 'scs[sprow[spi][2][2]] = "init",\n         Sm!D!KeyOf(sprow[spi][2][2]) = vr[B!D!KeyOf(bprow[bpi][2][2])]',
    replace: 'scs[sprow[spi][2][2]] = "init"' },
  { name: 'end-before-last-kept', file: 'RootReleaseValue.tla', module: 'RootReleaseValue', theorem: 'JEndValue',
    find: 'PVA,\n         \\A k \\in kept : k < bpi', replace: 'PVA' },
  { name: 'async-bg-end-no-follower-frame', file: 'RootReleaseValue.tla', module: 'RootReleaseValue',
    theorem: 'BEndFirst', find: '         UNCHANGED spv\n  PROVE  BgEnded\'',
    replace: '         TRUE\n  PROVE  BgEnded\'' },
  { name: 'async-bg-end-no-premise', file: 'RootReleaseValue.tla', module: 'RootReleaseValue',
    theorem: 'BEndSecond', find: 'bdpc = "P1237", SmEnded, UNCHANGED sobj',
    replace: 'bdpc = "P1237", UNCHANGED sobj' },
  { name: 'async-loop-exit-loses-values', file: 'FlightScalarDecodeCompose.tla',
    module: 'RootAsyncValue', theorem: 'EnterReady',
    find: `THEN cpc' = "P1237" /\\ UNCHANGED <<cs, pv, pi>>`,
    replace: `THEN cpc' = "P1237" /\\ pv' = <<>> /\\ UNCHANGED <<cs, pi>>` },
  { name: 'async-removed-wake-writes-kept', file: 'FlightScalarRunWake.tla',
    module: 'RootAsyncValue', theorem: 'bGapClient',
    find: 'wl[j].h = Root /\\ wl[j].s = s /\\ wfill[j] = D!R!Sym',
    replace: 'wl[j].h = Root /\\ wfill[j] = D!R!Sym' },
  { name: 'async-sm-wake-can-return-alone', file: 'RootListProj.tla',
    module: 'RootAsyncValue', theorem: 'SmFirstStep',
    find: '\\/ sdpc = "wake" /\\ srpc # "done"', replace: '\\/ sdpc = "wake"' },
];

const jobs = Number(options.jobs);
if (!Number.isInteger(jobs) || jobs < 1) throw new Error('--jobs takes a positive integer');
const threads = String(Math.max(1, Math.floor(availableParallelism() / jobs)));

const header = /^(?:THEOREM|LEMMA)\s+(\w+)\s*==/;
// Each theorem spans its header line to the line before the next header.
function theoremLines(source, name) {
  const starts = source.split('\n').flatMap((line, index) => {
    const match = header.exec(line);
    return match ? [{ name: match[1], start: index + 1 }] : [];
  });
  const at = starts.findIndex((entry) => entry.name === name);
  if (at < 0) return undefined;
  return { start: starts[at].start, end: (starts[at + 1]?.start ?? source.split('\n').length + 1) - 1 };
}

// Obligation IDs that some prover proved or that are trivial, and those
// that every attempt failed.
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

function tlapm(dir, args) {
  return new Promise((done) => {
    const child = spawn(process.execPath, ['--stack-size=30000', cli, 'tlapm', ...args], {
      cwd: dir, env: { ...process.env, TLAPM_CACHE_DIR: join(dir, '.tlacache') }, detached: true,
    });
    const timer = setTimeout(() => { try { process.kill(-child.pid, 'SIGKILL'); } catch {} }, 300_000);
    let output = '';
    child.stdout.on('data', (chunk) => { output += chunk; });
    child.stderr.on('data', (chunk) => { output += chunk; });
    child.on('close', (status) => { clearTimeout(timer); done({ status, output }); });
  });
}

async function prove(dir, module) {
  const started = Date.now();
  const run = await tlapm(dir, ['--threads', threads, `${module}.tla`]);
  const summary = await tlapm(dir, ['--summary', `${module}.tla`]);
  const proved = /\[INFO\]: All (\d+) obligations? proved\./.exec(run.output);
  const count = /obligations_count = (\d+)/.exec(summary.output);
  const gaps = [...summary.output.matchAll(/(missing|omitted)_proofs_count = (\d+)/g)].filter(([, , n]) => n !== '0');
  const ok = run.status === 0 && proved && count && count[1] === proved[1] && !gaps.length;
  return { ok, seconds: Math.round((Date.now() - started) / 1000), proved: proved?.[1], count: count?.[1],
    output: run.output + summary.output };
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

const scratch = mkdtempSync(join(tmpdir(), 'release-value-'));
let failed = false;
try {
  const base = join(scratch, 'base');
  mkdirSync(base);
  for (const file of [...live, ...proofs]) cpSync(file, join(base, file.split('/').pop()));
  for (const module of checked) {
    const result = await prove(base, module);
    if (!result.ok) {
      failed = true;
      console.error(`FAIL ${module}\n${result.output}`);
    } else {
      console.log(`PASS ${module}: ${result.proved} obligations proved, summary ${result.count}, ${result.seconds} s`);
    }
  }
  const selected = controls.filter(({ name }) => !options.only.length || options.only.includes(name));
  const results = await pool(selected, jobs, async (control) => {
    const dir = join(scratch, control.name);
    cpSync(base, dir, { recursive: true });
    if (options.cold) rmSync(join(dir, '.tlacache'), { recursive: true, force: true });
    const target = join(dir, control.file);
    const source = readFileSync(target, 'utf8');
    if (source.split(control.find).length !== 2) return { control, error: 'expected one source match' };
    writeFileSync(target, source.replace(control.find, () => control.replace));
    const range = theoremLines(readFileSync(join(dir, `${control.module}.tla`), 'utf8'), control.theorem);
    if (!range) return { control, error: `no theorem ${control.theorem}` };
    const started = Date.now();
    const run = await tlapm(dir, ['--threads', threads, '--toolbox', String(range.start), String(range.end),
      `${control.module}.tla`]);
    const { done, failed } = statuses(run.output);
    return { control, done: done.size, failed, tail: run.output.slice(-1500),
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
