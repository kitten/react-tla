// TLA_TS names a locally installed tla-ts 0.0.20 package. No install or model cut.
import { spawn } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const live = join(here, '../../../tree/l4/flight-wire');
const tla = resolve(process.env.TLA_TS);
if (JSON.parse(readFileSync(join(tla, 'package.json'), 'utf8')).version !== '0.0.20') {
  throw new Error('Expected installed tla-ts 0.0.20');
}
const scratch = mkdtempSync(join(tmpdir(), 'root-close-sync-'));
const deadline = Date.now() + 600_000;
const proof = 'RootCloseSync.tla';
const sources = ['FlightScalarRunWake', 'FlightScalarIndependence', 'FlightScalarSchedule',
  'FlightScalarCallerCompose', 'FlightSymbolReserveRefine', 'FlightScalarDecodeCompose',
  'FlightRefRelease'].map((name) => join(live, name + '.tla'));
sources.push(join(here, proof));

async function check(dir, ...args) {
  const limit = Math.min(145_000, deadline - Date.now());
  if (limit <= 0) throw new Error('RootCloseSync audit exceeded 600 s');
  return new Promise((done, reject) => {
    const child = spawn(process.execPath,
      ['--stack-size=30000', join(tla, 'dist/cli.js'), 'tlapm', '--threads', '4', ...args, proof],
      { cwd: dir, detached: true, env: { ...process.env, TLAPM_CACHE_DIR: join(dir, '.cache') } });
    let output = '';
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      try { process.kill(-child.pid, 'SIGKILL'); } catch {}
    }, limit);
    for (const stream of [child.stdout, child.stderr]) stream.on('data', (v) => { output += v; });
    child.on('error', reject);
    child.on('close', (code) => {
      clearTimeout(timer);
      if (timedOut) reject(new Error(`Timed out in ${dir}\n${output.slice(-1600)}`));
      else done({ code, output });
    });
  });
}

function statuses(output) {
  const total = Number(/@!!type:obligationsnumber\n@!!count:(\d+)/.exec(output)?.[1]);
  const proved = new Set(), failed = new Map();
  for (const [, block] of output.matchAll(/@!!BEGIN\n([\s\S]*?)@!!END/g)) {
    if (!block.includes('@!!type:obligation\n')) continue;
    const id = /@!!id:(\d+)/.exec(block)?.[1];
    const line = Number(/@!!loc:(\d+)/.exec(block)?.[1]);
    if (/@!!status:(?:proved|trivial)\n/.test(block)) proved.add(id);
    if (/@!!status:failed\n/.test(block)) failed.set(id, line);
  }
  return { total, proved, failed: [...failed].filter(([id]) => !proved.has(id)).map(([, line]) => line) };
}

function stage(name) {
  const dir = join(scratch, name);
  mkdirSync(dir);
  for (const source of sources) copyFileSync(source, join(dir, basename(source)));
  return dir;
}

const controls = [
  ['skip-raw-completion', 'FlightScalarCallerCompose', 'CallerSync',
    "rdone' = TRUE /\\ cpc' = \"ret\"", "rdone' = rdone /\\ cpc' = \"ret\""],
  ['commit-live-cursor', 'FlightScalarRunWake', 'ReturnSync',
    'IF ck.rcur > NF THEN rs\'', 'IF rcur > NF THEN rs\''],
  ['schedule-with-caller-active', 'FlightScalarRunWake', 'FlushEndSync',
    'Sched ==\n  /\\ cpc = "idle"\n', 'Sched ==\n'],
];

try {
  const base = stage('base');
  const result = await check(base, '--toolbox', '0', '0');
  const { total, proved, failed } = statuses(result.output);
  const summary = await check(base, '--summary');
  if (result.code !== 0 || summary.code !== 0 || !total || total !== proved.size || failed.length ||
      /(?:missing|omitted)_proofs_count = [1-9]/.test(summary.output)) {
    throw new Error(`RootCloseSync: ${proved.size}/${total}, failed lines ${failed}\n${result.output.slice(-1600)}\n${summary.output}`);
  }
  console.log(`PASS RootCloseSync: ${total} obligations`);

  const lines = readFileSync(join(base, proof), 'utf8').split('\n');
  for (const [name, module, target, from, to] of controls) {
    const dir = stage(name);
    const path = join(dir, module + '.tla');
    const source = readFileSync(path, 'utf8');
    if (source.split(from).length !== 2) throw new Error(`Ambiguous control ${name}`);
    writeFileSync(path, source.replace(from, () => to));
    const start = lines.findIndex((line) => new RegExp(`^(LEMMA|THEOREM) ${target} ==`).test(line));
    if (start < 0) throw new Error(`Missing control target ${target}`);
    const next = lines.findIndex((line, i) => i > start && /^(LEMMA|THEOREM) /.test(line));
    const end = next < 0 ? lines.length : next;
    const bad = await check(dir, '--toolbox', String(start + 1), String(end));
    const rejected = statuses(bad.output).failed.filter((line) => line > start && line <= end);
    if (!rejected.length) throw new Error(`Control ${name} did not fail ${target}\n${bad.output.slice(-1600)}`);
    console.log(`PASS ${name}: rejected ${target} at ${rejected.join(', ')}`);
  }
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
