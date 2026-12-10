// Usage: TLA_TS_CLI=/path/to/tla-ts/dist/cli.js node check-root-row-live.mjs [module ...]
import { spawn } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, '../../..');
const cli = process.env.TLA_TS_CLI
  ?? join(dirname(createRequire(join(repo, 'package.json')).resolve('tla-ts/package.json')), 'dist/cli.js');
const { version } = JSON.parse(readFileSync(join(dirname(dirname(cli)), 'package.json'), 'utf8'));
if (version !== '0.0.20') throw new Error('Expected tla-ts 0.0.20, found ' + version);

const live = ['FlightScalarRunWake', 'FlightScalarIndependence', 'FlightScalarSchedule',
  'FlightScalarCallerCompose', 'FlightSymbolReserveRefine', 'FlightScalarDecodeCompose', 'FlightRefRelease'];
const proofs = ['IdpProvenance', 'IdpProducer', 'IdpClient', 'RootAccount', 'ReleaseValue',
  'RootFieldWrite', 'RootRow', 'RootCapture', 'RootRowLive', 'RootLiveAllocation',
  'RootTokenProvenance', 'RootAuthoredAllocation', 'ImportAllocatedRead', 'ImportQueueAllocation', 'ImportQueueHead',
  'ImportAllocation', 'ImportKeyRead', 'ReleaseValueRun', 'IdpRootAccount'];
const entries = ['RootRowLive', 'RootLiveAllocation'];
const requested = process.argv.slice(2);
if (requested.some((entry) => !entries.includes(entry))) throw new Error('Expected one of ' + entries.join(', '));
const selected = requested.length ? requested : entries;
const controls = [
  ['rp-no-reg', 'RootRow', 'HIRootRow', '{"imp", "reg", "read0"}', '{"imp", "read0"}'],
  ['rp-no-cp', 'RootRowLive', 'RPSpec', 'ASSUME CP\n  PROVE  Spec => []RP', 'ASSUME TRUE\n  PROVE  Spec => []RP'],
  ['no-frozen-text', 'RootRowLive', 'RowIdentityStep', 'TextKeep BY Frozen DEF TextKeep', 'TRUE OBVIOUS'],
  ['listener-wrong-row', 'FlightScalarDecodeCompose', 'ClientIdentity',
    '/\\ after\' = "D1040"\n            ELSE cpc\' = "ret" /\\ UNCHANGED <<own, after>>\n         /\\ UNCHANGED <<lab, fe, cval, obj, refs, hval, hdeps, iq, rq, rid, prow, pi, pv, hcur, a0, wake>>',
    '/\\ after\' = "D1040"\n            ELSE cpc\' = "ret" /\\ UNCHANGED <<own, after>>\n         /\\ prow\' = <<>>\n         /\\ UNCHANGED <<lab, fe, cval, obj, refs, hval, hdeps, iq, rq, rid, pi, pv, hcur, a0, wake>>'],
  ['beginrow-wrong-capture', 'FlightScalarRunWake', 'RowIdentityStep',
    "chead' = IF Head(wire).tag = \"imp\" THEN Head(iq) ELSE Head(rq)",
    "chead' = IF Head(wire).tag = \"imp\" THEN Head(iq) ELSE chead"],
  ['read-wrong-row', 'FlightScalarDecodeCompose', 'ClientIdentity', "prow' = crow[rid]", "prow' = <<>>"],
  ['no-stored-source', 'RootLiveAllocation', 'CapturedSourceToken',
    'HI, Complete, StoredSource, NEW j', 'HI, Complete, NEW j'],
  ['no-source-token', 'RootLiveAllocation', 'LiveReadOrigin',
    'RowIdentity, dpc = "P2821", SourceToken(pi)', 'RowIdentity, dpc = "P2821"'],
];
const stop = Date.now() + 600_000;
const scratch = mkdtempSync(join(tmpdir(), 'react-tla-root-row-live-'));

function stage(name) {
  const dir = join(scratch, name);
  mkdirSync(dir);
  for (const mod of live) copyFileSync(join(repo, 'tree/l4/flight-wire', mod + '.tla'), join(dir, mod + '.tla'));
  for (const mod of proofs) copyFileSync(join(here, mod + '.tla'), join(dir, mod + '.tla'));
  return dir;
}

function check(dir, entry, ...flags) {
  if (Date.now() >= stop) throw new Error('Audit exceeded 600 s');
  const start = performance.now();
  return new Promise((resolve) => {
    const child = spawn(process.execPath,
      ['--stack-size=30000', cli, 'tlapm', '--threads', '4', ...flags, entry + '.tla'],
      { cwd: dir, detached: true, env: { ...process.env, TMPDIR: dir, TLAPM_CACHE_DIR: join(dir, '.tlacache') } });
    let output = '';
    child.stdout.on('data', (data) => { output += data; });
    child.stderr.on('data', (data) => { output += data; });
    const timer = setTimeout(() => { try { process.kill(-child.pid, 'SIGKILL'); } catch {} }, Math.min(150_000, stop - Date.now()));
    child.on('close', (status, signal) => {
      clearTimeout(timer);
      resolve({ status, signal, output, seconds: ((performance.now() - start) / 1000).toFixed(3) });
    });
  });
}

function statuses(output) {
  const proved = new Set(), failed = new Map();
  for (const [, block] of output.matchAll(/@!!BEGIN\n([\s\S]*?)@!!END/g)) {
    if (!block.includes('@!!type:obligation\n')) continue;
    const id = /@!!id:(\d+)/.exec(block)?.[1];
    const line = Number(/@!!loc:(\d+)/.exec(block)?.[1]);
    if (/@!!status:(?:proved|trivial)\n/.test(block)) proved.add(id);
    if (/@!!status:failed\n/.test(block)) failed.set(id, line);
  }
  return { proved, failed: [...failed].filter(([id]) => !proved.has(id)).map(([, line]) => line) };
}

try {
  const base = stage('base');
  for (const entry of selected) {
    const baseline = await check(base, entry, '--toolbox', '0', '0');
    const total = Number(/@!!type:obligationsnumber\n@!!count:(\d+)/.exec(baseline.output)?.[1]);
    const { proved, failed } = statuses(baseline.output);
    if (baseline.status !== 0 || !total || total !== proved.size || failed.length) {
      throw new Error(entry + ': ' + proved.size + '/' + total + ', failed lines ' + failed +
        ', proof ' + baseline.seconds + ' s\n' + baseline.output.slice(-2400));
    }
    const summary = await check(base, entry, '--summary');
    const count = Number(/obligations_count = (\d+)/.exec(summary.output)?.[1]);
    if (summary.status !== 0 || count !== total || /(?:missing|omitted)_proofs_count = [1-9]/.test(summary.output)) {
      throw new Error(entry + ': checked ' + total + '/' + count + '\n' + summary.output.slice(-1000));
    }
    console.log('PASS ' + entry + ' ' + total + '/' + count + ', proof ' + baseline.seconds + ' s, summary ' + summary.seconds + ' s');
  }
  for (const [name, mod, theorem, before, after] of controls) {
    const entry = mod === 'RootLiveAllocation' ? mod : 'RootRowLive';
    if (!selected.includes(entry)) continue;
    const dir = stage(name);
    const target = join(dir, mod + '.tla');
    const source = readFileSync(target, 'utf8');
    if (source.split(before).length !== 2) throw new Error(name + ' needs exactly one mutation site');
    writeFileSync(target, source.replace(before, () => after));
    const lines = readFileSync(join(dir, entry + '.tla'), 'utf8').split('\n');
    const start = lines.findIndex((line) => new RegExp('^(?:THEOREM|LEMMA) ' + theorem + ' ==').test(line));
    if (start < 0) throw new Error('Missing theorem ' + theorem);
    const next = lines.findIndex((line, i) => i > start && /^(?:THEOREM|LEMMA) /.test(line));
    const end = next < 0 ? lines.length : next;
    const run = await check(dir, entry, '--toolbox', String(start + 1), String(end));
    const failed = statuses(run.output).failed.filter((line) => line > start && line <= end);
    if (run.signal || failed.length === 0) {
      console.error('FAIL ' + name + ' (' + run.seconds + ' s)\n' + run.output.slice(-4000));
      process.exitCode = 1;
    } else {
      console.log('PASS ' + name + ' breaks ' + theorem + ' at ' + failed.join(', ') + ' (' + run.seconds + ' s)');
    }
  }
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
