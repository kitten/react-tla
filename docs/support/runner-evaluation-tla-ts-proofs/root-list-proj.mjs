// Checks RootRow, RootListProj and RootWakeValue with tla-ts 0.0.20 and runs
// their negative controls. --wake-step selects the product value join.
// --return-action checks only the return-action interface. Both run controls
// sequentially. A proof passes when tlapm proves every obligation
// and the summary count equals the proved count with no missing or omitted
// proof. Each control edits one module once and must leave an obligation of
// the named theorem unproved. A control proves only the lines of that
// theorem (toolbox range), and the verdict is read from the obligation
// statuses, not from the exit status.
//
//   node root-list-proj.mjs [--tla <tla-ts dir>] [--jobs N] [--cold] [--only name] [--wake-step | --return-action]
//
// --tla defaults to $TLA_TS, then to the tla-ts package of the repo. Without
// --cold, each control starts from the fingerprint cache of the passing proof
// run. Controls run N at a time, each tlapm with an equal share of the cores.
// Each control has a 150 s limit and the complete run has a 600 s budget.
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
    'wake-step': { type: 'boolean', default: false },
    'return-action': { type: 'boolean', default: false },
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
const proofs = ['RootAccount', 'RootRow', 'RootListProj', 'ReleaseValue', 'RootFieldWrite', 'RootReleaseValue',
  'RootAsyncValue', 'RootWakeValue', 'WakeKeys'].map((name) => join(here, `${name}.tla`));

const wakeControls = [
  { name: 'joint-without-paired-snapshot', file: 'RootWakeStep.tla', module: 'RootWakeStep', theorem: 'JointWakeValue',
    find: '         MatchedWakeKeys(KK, bprow, sprow, bchead, schead),\n', replace: '' },
  { name: 'joint-without-key-identity', file: 'RootWakeStep.tla', module: 'RootWakeStep', theorem: 'JointWakeValue',
    find: '         \\A c \\in KK : vr[c] = c,\n', replace: '' },
  { name: 'removed-without-follower-frame', file: 'RootListProj.tla', module: 'RootWakeStep', theorem: 'RemovedWakeValue',
    find: 'BAlone == B!ClientStep /\\ UNCHANGED Sm!vars /\\ BOK',
    replace: 'BAlone == B!ClientStep /\\ BOK' },
];

const returnControls = [
  { name: 'joint-return-without-follower-id', file: 'RootListProj.tla', module: 'RootReturnAction', theorem: 'JointSelect',
    find: '/\\ srpc = "done"\n     /\\ bdrid \\in KI /\\ sdrid = sg[bdrid]',
    replace: '/\\ srpc = "done"\n     /\\ bdrid \\in KI' },
  { name: 'bg-alone-at-kept-return', file: 'RootListProj.tla', module: 'RootReturnAction', theorem: 'AloneSelect',
    find: '(brpc # "done" \\/ bdrid \\notin KI)', replace: 'TRUE' },
  { name: 'return-value-without-slot-map', file: 'RootReleaseValue.tla', module: 'RootReturnAction', theorem: 'ValueVocabulary',
    find: 'VA == \\A k \\in kept : sobj[F(pos[k])]', replace: 'VA == \\A k \\in kept : sobj[F(k)]' },
];

// Live controls break a restated statement effect in RootRow. Product
// controls break the deletion argument in RootListProj.
const controls = [
  { name: 'p2357-slot-of-first-field', file: 'FlightScalarRunWake.tla', module: 'RootRow', theorem: 'FieldStep',
    find: 's |-> prow[pi][1]', replace: 's |-> prow[1][1]' },
  { name: 'wake-return-keeps-list', file: 'FlightScalarRunWake.tla', module: 'RootRow', theorem: 'RetKeeps',
    find: "refs' = [refs EXCEPT ![drid] = <<>>]", replace: "refs' = refs" },
  { name: 'p2672-creates-resolved', file: 'FlightScalarDecodeCompose.tla', module: 'RootRow', theorem: 'FieldStep',
    find: `IN cs' = [cs EXCEPT ![i] = IF @ = "none" THEN "pending"`,
    replace: `IN cs' = [cs EXCEPT ![i] = IF @ = "none" THEN "resolved"` },
  { name: 'e3745-resolves-pending', file: 'FlightScalarRunWake.tla', module: 'RootRow', theorem: 'ImpKeeps',
    find: 'IF cs[drid] = "none"', replace: 'IF cs[drid] \\in {"none", "pending"}' },
  { name: 't325-parses-other-id', file: 'FlightScalarDecodeCompose.tla', module: 'RootRow', theorem: 'RIStep',
    find: `cpc' = "P1344" /\\ own' = rid /\\ after' = "T370"`,
    replace: `cpc' = "P1344" /\\ own' = 1 /\\ after' = "T370"` },
  { name: 'kc-all-slots', file: 'RootListProj.tla', module: 'RootListProj', theorem: 'KCAppend',
    find: 'q[j].h = Root /\\ q[j].s[2] \\in kept}', replace: 'q[j].h = Root}' },
  { name: 'rowp-no-k2', file: 'RootListProj.tla', module: 'RootListProj', theorem: 'BField',
    find: '  /\\ \\A k \\in 1 .. Len(BR) : Key(k) \\in KI => \\E m \\in kept : m <= k /\\ Key(m) = Key(k)\n',
    replace: '' },
  { name: 'fprel-no-touched', file: 'RootListProj.tla', module: 'RootListProj', theorem: 'BField',
    find: '  /\\ \\A m \\in 1 .. bpi - 1 : bcs[Key(m)] \\in {"pending", "init"}\n  /\\ bdpc = "P2821"',
    replace: '  /\\ bdpc = "P2821"' },
  { name: 'bg-alone-at-kept-field', file: 'RootListProj.tla', module: 'RootListProj', theorem: 'BField',
    find: 'bpi \\in (1 .. Len(BR)) \\ kept\nSOK', replace: 'bpi \\in 1 .. Len(BR)\nSOK' },
  { name: 'rowp-unmapped-small-slot', file: 'RootListProj.tla', module: 'RootListProj', theorem: 'JField',
    find: 'SR[pos[k]][1] = <<"f", pos[k]>> /\\ SR[pos[k]][2][1]',
    replace: 'SR[pos[k]][2][1]' },
  { name: 'wake-alignment-without-id-match', file: 'RootListProj.tla', module: 'RootListProj', theorem: 'WakeSlotAlignment',
    find: 'bdrid \\in KI, sdrid = sg[bdrid]\n  PROVE AL',
    replace: 'bdrid \\in KI\n  PROVE AL' },
  { name: 'value-alignment-unmapped-slot', file: 'RootReleaseValue.tla', module: 'RootWakeValue', theorem: 'KeptWakeAL',
    find: 'Sm!RvListed(F(pos[k]))\n', replace: 'Sm!RvListed(F(k))\n' },
  { name: 'wake-value-without-matched-key', file: 'WakeKeys.tla', module: 'RootWakeValue', theorem: 'KeptWakeVR',
    find: 'bhead.key \\in keys /\\ shead.key = bhead.key', replace: 'bhead.key \\in keys' },
  { name: 'removed-wake-without-remz', file: 'RootListProj.tla', module: 'RootWakeValue', theorem: 'RemovedWakeNoKept',
    find: '/\\ PL /\\ RemZ /\\ CsK /\\ SlotProj\n  /\\ (bdpc', replace: '/\\ PL /\\ CsK /\\ SlotProj\n  /\\ (bdpc' },
  { name: 'bg-alone-kept-wake-return', file: 'RootListProj.tla', module: 'RootListProj', theorem: 'BOutside',
    find: '(brpc # "done" \\/ bdrid \\notin KI)', replace: 'TRUE' },
  { name: 'joint-import-any-key', file: 'RootListProj.tla', module: 'RootListProj', theorem: 'PStep',
    find: 'sdlab = "imp"\n     /\\ bdrid \\in KI /\\ sdrid = sg[bdrid]', replace: 'sdlab = "imp"\n     /\\ bdrid \\in KI' },
  { name: 'status-exact', file: 'RootListProj.tla', module: 'RootListProj', theorem: 'JRet',
    find: 'Cl(x) == IF x = "init" THEN "resolved" ELSE x', replace: 'Cl(x) == x' },
  { name: 'renaming-not-injective', file: 'RootListProj.tla', module: 'RootListProj', theorem: 'JRet',
    find: '  /\\ sg \\in [Ids -> Ids] /\\ sg[Root] = Root\n  /\\ \\A i, j \\in Ids : i # j => sg[i] # sg[j]\n\nLP',
    replace: '  /\\ sg \\in [Ids -> Ids] /\\ sg[Root] = Root\n\nLP' },
  { name: 'remout-keeps-woken-list', file: 'RootListProj.tla', module: 'RootListProj', theorem: 'LinkOutR',
    find: '  - (B!RootCount(brefs[d]) - KC(brefs[d]))\n', replace: '\n' },
  { name: 'cut-without-owed-reference', file: 'RootListProj.tla', module: 'RootListProj', theorem: 'DelCut',
    find: 'bdrid \\in KI, sdrid = sg[bdrid], RemOut(bdrid) > 0', replace: 'bdrid \\in KI, sdrid = sg[bdrid]' },
];

const jobs = Number(options.jobs);
if (!Number.isInteger(jobs) || jobs < 1) throw new Error('--jobs takes a positive integer');
const returnAction = options['return-action'];
if (returnAction && options['wake-step']) throw new Error('Choose one proof mode');
const focused = returnAction || options['wake-step'];
const width = focused ? 1 : jobs;
const cores = Math.max(1, Math.floor(availableParallelism() / jobs));
const threads = String(returnAction ? Math.min(6, cores) : cores);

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

const deadline = Date.now() + 600_000;
function tlapm(dir, args, limit = returnAction ? 165_000 : focused ? 150_000 : 240_000) {
  return new Promise((done) => {
    if (Date.now() >= deadline) return done({ status: null, signal: 'deadline', output: '' });
    const child = spawn(process.execPath, ['--stack-size=30000', cli, 'tlapm', ...args], {
      cwd: dir, env: { ...process.env, TLAPM_CACHE_DIR: join(dir, '.tlacache') }, detached: true,
    });
    const timer = setTimeout(() => { try { process.kill(-child.pid, 'SIGKILL'); } catch {} },
      Math.min(limit, deadline - Date.now()));
    let output = '';
    child.stdout.on('data', (chunk) => { output += chunk; });
    child.stderr.on('data', (chunk) => { output += chunk; });
    child.on('close', (status, signal) => { clearTimeout(timer); done({ status, signal, output }); });
  });
}

async function prove(dir, module) {
  const started = Date.now();
  const run = await tlapm(dir, [...(returnAction ? ['--threads', threads] : []), `${module}.tla`]);
  if (focused && run.signal) return { ok: false,
    output: `prover stopped (${run.signal}) after ${Math.round((Date.now() - started) / 1000)} s\n${run.output}` };
  const summary = await tlapm(dir, ['--summary', `${module}.tla`]);
  const proved = /\[INFO\]: All (\d+) obligations? proved\./.exec(run.output);
  const count = /obligations_count = (\d+)/.exec(summary.output);
  const gaps = [...summary.output.matchAll(/(missing|omitted)_proofs_count = (\d+)/g)].filter(([, , n]) => n !== '0');
  const ok = run.status === 0 && summary.status === 0 && proved && count && count[1] === proved[1] && !gaps.length;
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

const scratch = mkdtempSync(join(tmpdir(), 'root-list-proj-'));
let failed = false;
try {
  const base = join(scratch, 'base');
  mkdirSync(base);
  if (focused) proofs.push(join(here, 'RootWakeStep.tla'));
  if (returnAction) {
    proofs.push(...['RootCommittedPair', 'RootReturnAction'].map((name) => join(here, `${name}.tla`)));
  }
  for (const file of [...live, ...proofs]) cpSync(file, join(base, file.split('/').pop()));
  for (const module of returnAction ? ['RootReturnAction'] : options['wake-step'] ? ['RootWakeStep'] : ['RootRow', 'RootListProj', 'RootWakeValue']) {
    const result = await prove(base, module);
    if (!result.ok) {
      failed = true;
      console.error(`FAIL ${module}\n${result.output}`);
    } else {
      console.log(`PASS ${module}: ${result.proved} obligations proved, summary ${result.count}, ${result.seconds} s`);
    }
  }
  const selected = (returnAction ? returnControls : options['wake-step'] ? wakeControls : controls)
    .filter(({ name }) => !options.only.length || options.only.includes(name));
  const results = await pool(selected, width, async (control) => {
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
      `${control.module}.tla`], 150_000);
    if (run.signal) return { control, error: `prover stopped (${run.signal}) after ${Math.round((Date.now() - started) / 1000)} s` };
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
