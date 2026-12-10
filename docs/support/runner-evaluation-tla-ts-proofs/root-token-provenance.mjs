// TLA_TS is the path to an installed tla-ts 0.0.20 package.
import { spawn } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const live = join(here, '../../../tree/l4/flight-wire');
const tla = resolve(process.env.TLA_TS);
if (JSON.parse(readFileSync(join(tla, 'package.json'), 'utf8')).version !== '0.0.20') {
  throw new Error('Expected tla-ts 0.0.20');
}
const module = 'RootTokenProvenance.tla';
const files = [
  [live, ['FlightScalarRunWake', 'FlightScalarIndependence', 'FlightScalarSchedule',
    'FlightScalarCallerCompose', 'FlightSymbolReserveRefine', 'FlightScalarDecodeCompose', 'FlightRefRelease']],
  [here, ['RootTokenProvenance', 'RootAuthoredAllocation', 'ImportAllocatedRead',
    'ImportQueueAllocation', 'ImportQueueHead', 'ImportAllocation', 'ImportKeyRead',
    'ReleaseValueRun', 'ReleaseValue', 'RootFieldWrite', 'IdpRootAccount', 'RootAccount',
    'IdpClient', 'IdpProducer', 'IdpProvenance']],
];
const controls = [
  ['wrong-walk-label', 'FlightScalarRunWake', 'OtherTokenSource',
    'Begin("walk", "R3668")', 'Begin("create", "R3668")'],
  ['wrong-publish-id', 'FlightSymbolReserveRefine', 'SymbolSource',
    'IF s = v THEN sid ELSE ws[s]', 'IF s = v THEN sid + 1 ELSE ws[s]'],
  ['wrong-stored-token', 'FlightScalarCallerCompose', 'StoreSource',
    '{<<A!Order[rcur], tok>>}', '{<<A!Order[rcur], B!ById(0)>>}'],
];
const scratch = mkdtempSync(join(tmpdir(), 'root-token-provenance-'));
console.log(`Audit logs in ${scratch}`);
const stop = Date.now() + 600_000;

async function run(dir, label, ...args) {
  if (Date.now() >= stop) throw new Error('Audit exceeded 600 s');
  const result = await new Promise((done, reject) => {
    const child = spawn(process.execPath,
      ['--stack-size=30000', join(tla, 'dist/cli.js'), 'tlapm', '--threads', '4', ...args, module],
      { cwd: dir, detached: true, env: { ...process.env, TLAPM_CACHE_DIR: join(dir, '.cache') } });
    let output = '';
    const timer = setTimeout(() => {
      try { process.kill(-child.pid, 'SIGKILL'); } catch {}
    }, Math.min(145_000, stop - Date.now()));
    child.stdout.on('data', (v) => { output += v; });
    child.stderr.on('data', (v) => { output += v; });
    child.on('error', reject);
    child.on('close', (code, signal) => {
      clearTimeout(timer);
      done({ code, signal, output });
    });
  });
  writeFileSync(join(scratch, label + '.log'), result.output);
  if (result.signal) throw new Error(`${label} terminated by ${result.signal}`);
  return result;
}

function stage(label) {
  const dir = join(scratch, label);
  mkdirSync(dir);
  for (const [src, names] of files) {
    for (const name of names) copyFileSync(join(src, name + '.tla'), join(dir, name + '.tla'));
  }
  return dir;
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

const lines = readFileSync(join(here, module), 'utf8').split('\n');
const preservation = lines.findIndex((line) => line.startsWith('LEMMA StoredSourceFrame ==')) + 1;
if (!preservation) throw new Error('Missing preservation split');

const selected = new Set(process.argv.slice(2));
const wants = (label) => !selected.size || selected.has(label);
if (wants('base')) {
  const dir = stage('base');
  let total = 0;
  for (const [label, start, end] of [
    ['caller', 1, preservation - 1],
    ['preservation', preservation, lines.length],
  ]) {
    const proof = await run(dir, label, '--toolbox', String(start), String(end));
    const count = Number(/@!!type:obligationsnumber\n@!!count:(\d+)/.exec(proof.output)?.[1]);
    const { proved, failed } = statuses(proof.output);
    if (proof.code !== 0 || !count || count !== proved.size || failed.length) {
      throw new Error(`${label}: ${proved.size}/${count}, failed lines ${failed}`);
    }
    total += count;
    console.log(`PASS ${label}: ${count} obligations`);
  }
  const summary = await run(dir, 'summary', '--summary');
  const count = Number(/(?:^|\n)[ \t]*obligations_count = (\d+)/.exec(summary.output)?.[1]);
  if (summary.code !== 0 || total !== count ||
    /(?:missing|omitted)_proofs_count = [1-9]/.test(summary.output)) {
    throw new Error(`Summary: checked ${total}/${count}\n${summary.output.slice(-1000)}`);
  }
}
for (const [name, file, lemma, before, after] of controls) {
  if (!wants(name)) continue;
  const dir = stage(name);
  const path = join(dir, file + '.tla');
  const original = readFileSync(path, 'utf8');
  if (original.split(before).length !== 2) throw new Error(`Ambiguous mutation ${name}`);
  writeFileSync(path, original.replace(before, () => after));
  const start = lines.findIndex((line) => line.startsWith(`LEMMA ${lemma} ==`)) + 1;
  const end = start + lines.slice(start).findIndex((line) => /^(LEMMA|THEOREM) /.test(line)) - 1;
  const result = await run(dir, name, '--toolbox', String(start), String(end));
  const rejected = statuses(result.output).failed.filter((line) => line >= start && line <= end);
  if (!rejected.length) throw new Error(`Did not reject ${name} at ${lemma}`);
  console.log(`PASS ${name}: rejected at ${rejected.join(', ')}`);
}
