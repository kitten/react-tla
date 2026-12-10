// Checks the IdpProvenance proofs, RootAccount and their join, and the
// negative controls, with the
// tlapm prover of the pinned tla-ts 0.0.20. A module passes when tlapm
// exits 0, every obligation is proved and the summary reports the same count
// with no missing or omitted proof. Each control edits one staged file once
// and must make the named theorems fail. Nothing outside the scratch stage is
// written. Usage: node check-idp.mjs [--jobs N] [--only name ...]
// TLA_TS_CLI may name the dist/cli.js of an installed tla-ts 0.0.20.
import { spawn } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const { values: options } = parseArgs({
  options: {
    jobs: { type: 'string', default: '4' },
    only: { type: 'string', multiple: true, default: [] },
    keep: { type: 'boolean', default: false },
  },
});
const jobs = Number(options.jobs);
if (!Number.isInteger(jobs) || jobs < 1) throw new Error('--jobs takes a positive integer');

const here = dirname(fileURLToPath(import.meta.url));
const live = join(here, '../../../tree/l4/flight-wire');
const cli = process.env.TLA_TS_CLI
  ?? join(dirname(createRequire(join(here, '../../../package.json')).resolve('tla-ts/package.json')), 'dist/cli.js');
const version = JSON.parse(readFileSync(join(dirname(dirname(cli)), 'package.json'), 'utf8')).version;
if (version !== '0.0.20') throw new Error(`tla-ts ${version} at ${cli}, expected 0.0.20`);

const LIVE = ['FlightScalarRunWake', 'FlightScalarIndependence', 'FlightScalarCallerCompose',
  'FlightSymbolReserveRefine', 'FlightScalarDecodeCompose', 'FlightRefRelease', 'FlightScalarSchedule'];
const PROOFS = ['RootAccount', 'IdpProvenance', 'IdpProducer', 'IdpClient', 'IdpLink', 'IdpRootAccount'];
// IdpLink instances RootAccount and needs a larger stack (as in the record).
const STACK = { IdpLink: ['--stack-size=30000'] };
const LIMIT_MS = 300_000;
const header = /^(?:THEOREM|LEMMA|PROPOSITION|COROLLARY)\s+(\w+)\s*==/;

// Each control: the staged file, one exact edit, the module to prove and the
// theorems that must fail.
const MUTANTS = [
  { name: 'init-nci-zero', file: 'FlightScalarRunWake', module: 'IdpProvenance', expect: ['HInit'],
    find: '/\\ pc = "idle" /\\ ws = C!NoMap /\\ nci = 1', replace: '/\\ pc = "idle" /\\ ws = C!NoMap /\\ nci = 0' },
  { name: 'ids-zero-to-two', file: 'FlightScalarDecodeCompose', module: 'IdpProvenance', expect: ['SymHEnum'],
    find: 'Ids == 0 .. 3', replace: 'Ids == 0 .. 2' },
  { name: 'pool-not-finite', file: 'IdpProvenance', module: 'IdpProvenance', expect: ['SymsBound'],
    find: 'Cardinality(Pool) <= 3 /\\ IsFiniteSet(Pool)', replace: 'Cardinality(Pool) <= 3' },
  { name: 'l5373-no-record', file: 'FlightSymbolReserveRefine', module: 'IdpProducer', expect: ['SymSteps'],
    find: "/\\ ws' = [s \\in DOMAIN ws \\cup {v} |-> IF s = v THEN sid ELSE ws[s]]",
    replace: "/\\ ws' = ws" },
  { name: 'l5370-no-advance', file: 'FlightSymbolReserveRefine', module: 'IdpProducer', expect: ['SymSteps'],
    find: "/\\ nci' = nci + 1", replace: "/\\ nci' = nci" },
  { name: 'flushimp-reg-tag', file: 'FlightScalarRunWake', module: 'IdpProducer', expect: ['FlushImpShape'],
    find: 'Write("imp", Head(imp)', replace: 'Write("reg", Head(imp)' },
  { name: 'beginrow-swapped-queue', file: 'FlightScalarRunWake', module: 'IdpClient', expect: ['BeginRowStep'],
    find: 'chead\' = IF Head(wire).tag = "imp" THEN Head(iq) ELSE Head(rq)',
    replace: 'chead\' = IF Head(wire).tag = "imp" THEN Head(rq) ELSE Head(iq)' },
  { name: 'beginread-symbol-id', file: 'FlightScalarRunWake', module: 'IdpClient', expect: ['BeginReadStep'],
    find: "/\\ dlab' = \"read0\" /\\ drid' = Root", replace: "/\\ dlab' = \"read0\" /\\ drid' = 1" },
  { name: 'd1028-parse-symbol', file: 'FlightScalarDecodeCompose', module: 'IdpClient', expect: ['D1028Step'],
    find: "IF fn[rid] THEN cpc' = \"P1344\" /\\ own' = rid", replace: "IF fn[rid] THEN cpc' = \"P1344\" /\\ own' = 2" },
  { name: 'p2672-no-create', file: 'FlightScalarDecodeCompose', module: 'IdpClient', expect: ['P2672Step'],
    find: 'IN cs\' = [cs EXCEPT ![i] = IF @ = "none" THEN "pending" ELSE @]', replace: 'IN cs\' = cs' },
  { name: 'case-without-pending', file: 'IdpClient', module: 'IdpClient', expect: ['HIdp'],
    find: 'IdpCase == dpc = "P2695" => cs[prow[pi][2][2]] \\in {"resolved", "init", "pending"}',
    replace: 'IdpCase == dpc = "P2695" => cs[prow[pi][2][2]] \\in {"resolved", "init"}' },
  { name: 'rootaccount-idp-narrowed', file: 'RootAccount', module: 'IdpLink', expect: ['IdpIsIDP'],
    find: '/\\ dpc = "P2695" => cs[prow[pi][2][2]] \\in {"resolved", "init", "pending"}',
    replace: '/\\ dpc = "P2695" => cs[prow[pi][2][2]] \\in {"resolved", "init"}' },
  { name: 'join-idp-narrowed', file: 'RootAccount', module: 'IdpRootAccount', expect: ['IdpIsRA'],
    find: '/\\ dpc = "P2695" => cs[prow[pi][2][2]] \\in {"resolved", "init", "pending"}',
    replace: '/\\ dpc = "P2695" => cs[prow[pi][2][2]] \\in {"resolved", "init"}' },
  { name: 'join-without-cp', file: 'IdpRootAccount', module: 'IdpRootAccount', expect: ['RASpecCP'],
    find: 'ASSUME CP\n  PROVE  Spec => []RA', replace: 'ASSUME TRUE\n  PROVE  Spec => []RA' },
  { name: 'join-without-raspec', file: 'IdpRootAccount', module: 'IdpRootAccount', expect: ['RASpecCP'],
    find: 'Spec /\\ []IDP => []RA BY RASpec', replace: 'Spec /\\ []IDP => []RA BY PTL' },
];

const scratch = mkdtempSync(join(process.env.IDP_SCRATCH ?? tmpdir(), 'react-tla-idp-'));
const source = (name) => join(LIVE.includes(name) ? live : here, `${name}.tla`);

function stage(label, edit) {
  const dir = join(scratch, label);
  mkdirSync(dir);
  for (const name of [...LIVE, ...PROOFS]) copyFileSync(source(name), join(dir, `${name}.tla`));
  if (edit) {
    const file = join(dir, `${edit.file}.tla`);
    const text = readFileSync(file, 'utf8');
    if (text.split(edit.find).length !== 2) throw new Error(`${edit.name}: edit text must occur once`);
    writeFileSync(file, text.replace(edit.find, () => edit.replace));
  }
  return dir;
}

// The child runs in its own process group, so a timeout stops only it.
function tlapm(dir, module, args) {
  return new Promise((done) => {
    const started = Date.now();
    const child = spawn(process.execPath, [...(STACK[module] ?? []), cli, 'tlapm', ...args, `${module}.tla`],
      { cwd: dir, detached: true, env: { ...process.env, TMPDIR: dir } });
    let output = '';
    child.stdout.on('data', (chunk) => { output += chunk; });
    child.stderr.on('data', (chunk) => { output += chunk; });
    const timer = setTimeout(() => { try { process.kill(-child.pid, 'SIGKILL'); } catch {} }, LIMIT_MS);
    child.on('close', (status, signal) => {
      clearTimeout(timer);
      done({ status, signal, output, seconds: (Date.now() - started) / 1000 });
    });
  });
}

function theorems(text) {
  const starts = text.split('\n').flatMap((line, index) => {
    const match = header.exec(line);
    return match ? [{ name: match[1], start: index + 1 }] : [];
  });
  return starts.map((entry, index) => ({ ...entry, end: (starts[index + 1]?.start ?? Infinity) - 1 }));
}

function failedTheorems(dir, module, output) {
  const spans = theorems(readFileSync(join(dir, `${module}.tla`), 'utf8'));
  const locus = new RegExp(`File "\\./${module}\\.tla", line (\\d+), [^\\n]*\\n\\[ERROR\\]: Could not prove`, 'g');
  const failed = new Set();
  for (const [, line] of output.matchAll(locus)) {
    const hit = spans.find(({ start, end }) => start <= Number(line) && Number(line) <= end);
    failed.add(hit ? hit.name : `line ${line}`);
  }
  return failed;
}

async function proveLive(dir, module) {
  const run = await tlapm(dir, module, []);
  const proved = /All (\d+) obligations? proved/.exec(run.output)?.[1];
  const summary = await tlapm(dir, module, ['--summary']);
  const count = /obligations_count = (\d+)/.exec(summary.output)?.[1];
  const gaps = /missing_proofs_count|omitted_proofs_count/.test(summary.output);
  const ok = run.status === 0 && proved !== undefined && proved === count && !gaps && summary.status === 0;
  return { ok, line: `${ok ? 'PASS' : 'FAIL'} ${module}: ${proved ?? '?'} proved, summary ${count ?? '?'}`
    + `${gaps ? ', missing or omitted proofs' : ''} (${run.seconds.toFixed(1)} s)` };
}

async function control(mutant) {
  const dir = stage(mutant.name, mutant);
  const run = await tlapm(dir, mutant.module, []);
  const failed = failedTheorems(dir, mutant.module, run.output);
  const ok = run.status !== 0 && !run.signal && mutant.expect.every((name) => failed.has(name));
  const names = [...failed].sort().join(', ') || 'none';
  return { ok, line: `${ok ? 'PASS' : 'FAIL'} ${mutant.name}: ${mutant.module} exit ${run.status ?? run.signal},`
    + ` failed ${names}; expected ${mutant.expect.join(', ')} (${run.seconds.toFixed(1)} s)` };
}

async function pool(tasks) {
  const results = [];
  let next = 0;
  const worker = async () => {
    while (next < tasks.length) {
      const index = next++;
      results[index] = await tasks[index]();
      console.log(results[index].line);
    }
  };
  await Promise.all(Array.from({ length: Math.min(jobs, tasks.length) }, worker));
  return results;
}

const started = Date.now();
const selected = (name) => options.only.length === 0 || options.only.includes(name);
const names = [...PROOFS, ...MUTANTS.map(({ name }) => name)];
const unknown = options.only.filter((name) => !names.includes(name));
if (unknown.length) throw new Error(`--only matched no check: ${unknown.join(', ')}`);
const liveDir = stage('live');
const tasks = [
  ...PROOFS.filter(selected).map((module) => () => proveLive(liveDir, module)),
  ...MUTANTS.filter(({ name }) => selected(name)).map((mutant) => () => control(mutant)),
];
const results = await pool(tasks);
const failures = results.filter(({ ok }) => !ok).length;
console.log(`${failures === 0 ? 'OK' : `${failures} FAILED`}: ${results.length} checks,`
  + ` ${((Date.now() - started) / 1000).toFixed(1)} s, tla-ts ${version}`);
if (!options.keep) rmSync(scratch, { recursive: true, force: true });
process.exitCode = failures === 0 ? 0 : 1;
