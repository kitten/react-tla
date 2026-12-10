// Usage: TLA_TS_CLI=/path/to/tla-ts/dist/cli.js node check-root-row-live.mjs
import { spawn } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { availableParallelism, tmpdir } from 'node:os';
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
  'RootFieldWrite', 'RootRow', 'RootRowLive'];
const controls = [
  ['rp-no-reg', 'RootRow', 'HIRootRow', '{"imp", "reg", "read0"}', '{"imp", "read0"}'],
  ['rp-no-cp', 'RootRowLive', 'RPSpec', 'ASSUME CP\n  PROVE  Spec => []RP', 'ASSUME TRUE\n  PROVE  Spec => []RP'],
  ['no-capture-premise', 'RootRowLive', 'CapturedRowSpec', 'PROVE Spec /\\ [][Capture]_vars =>',
    'PROVE Spec =>'],
  ['beginrow-wrong-capture', 'FlightScalarRunWake', 'RowIdentityStep',
    "chead' = IF Head(wire).tag = \"imp\" THEN Head(iq) ELSE Head(rq)",
    "chead' = IF Head(wire).tag = \"imp\" THEN Head(iq) ELSE chead"],
  ['read-wrong-row', 'FlightScalarDecodeCompose', 'ClientIdentity', "prow' = crow[rid]", "prow' = <<>>"],
];
const scratch = mkdtempSync(join(tmpdir(), 'react-tla-root-row-live-'));

function stage(name) {
  const dir = join(scratch, name);
  mkdirSync(dir);
  for (const mod of live) copyFileSync(join(repo, 'tree/l4/flight-wire', mod + '.tla'), join(dir, mod + '.tla'));
  for (const mod of proofs) copyFileSync(join(here, mod + '.tla'), join(dir, mod + '.tla'));
  return dir;
}

function check(dir, ...flags) {
  const start = performance.now();
  return new Promise((resolve) => {
    const child = spawn(process.execPath,
      ['--stack-size=30000', cli, 'tlapm', '--threads', String(availableParallelism()), ...flags, 'RootRowLive.tla'],
      { cwd: dir, detached: true, env: { ...process.env, TMPDIR: dir, TLAPM_CACHE_DIR: join(dir, '.tlacache') } });
    let output = '';
    child.stdout.on('data', (data) => { output += data; });
    child.stderr.on('data', (data) => { output += data; });
    const timer = setTimeout(() => { try { process.kill(-child.pid, 'SIGKILL'); } catch {} }, 150_000);
    child.on('close', (status, signal) => {
      clearTimeout(timer);
      resolve({ status, signal, output, seconds: ((performance.now() - start) / 1000).toFixed(3) });
    });
  });
}

try {
  const base = stage('base');
  const baseline = await check(base);
  const proved = /All (\d+) obligations? proved/.exec(baseline.output)?.[1];
  if (baseline.status !== 0 || !proved) throw new Error(baseline.output + '\nBaseline ' + baseline.seconds + ' s');
  const summary = await check(base, '--summary');
  const count = /obligations_count = (\d+)/.exec(summary.output)?.[1];
  if (summary.status !== 0 || count !== proved || /(?:missing|omitted)_proofs_count = [1-9]/.test(summary.output)) {
    throw new Error(summary.output);
  }
  console.log('PASS RootRowLive ' + proved + '/' + count + ', proof ' + baseline.seconds + ' s, summary ' + summary.seconds + ' s');
  for (const [name, mod, theorem, before, after] of controls) {
    const dir = stage(name);
    const target = join(dir, mod + '.tla');
    const source = readFileSync(target, 'utf8');
    if (source.split(before).length !== 2) throw new Error(name + ' needs exactly one mutation site');
    writeFileSync(target, source.replace(before, () => after));
    const lines = readFileSync(join(dir, 'RootRowLive.tla'), 'utf8').split('\n');
    const start = lines.findIndex((line) => new RegExp('^(?:THEOREM|LEMMA) ' + theorem + ' ==').test(line));
    if (start < 0) throw new Error('Missing theorem ' + theorem);
    const next = lines.findIndex((line, i) => i > start && /^(?:THEOREM|LEMMA) /.test(line));
    const end = next < 0 ? lines.length : next;
    const run = await check(dir, '--toolbox', String(start + 1), String(end));
    const provedIds = new Set();
    const failedIds = new Map();
    for (const [, block] of run.output.matchAll(/@!!BEGIN\n([\s\S]*?)@!!END/g)) {
      if (!block.includes('@!!type:obligation\n')) continue;
      const id = /@!!id:(\d+)/.exec(block)?.[1];
      const line = Number(/@!!loc:(\d+)/.exec(block)?.[1]);
      if (/@!!status:(?:proved|trivial)\n/.test(block)) provedIds.add(id);
      if (/@!!status:failed\n/.test(block)) failedIds.set(id, line);
    }
    const failed = [...failedIds].filter(([id, line]) => !provedIds.has(id) && line > start && line <= end)
      .map(([, line]) => line);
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
