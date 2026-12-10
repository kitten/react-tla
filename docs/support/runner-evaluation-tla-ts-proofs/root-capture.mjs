// Run with installed TLA_TS (0.0.20). Witnesses use the repo's model checker.
import { spawn } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkerCommand } from '../../../scripts/checker.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const live = join(here, '../../../tree/l4/flight-wire');
const tla = resolve(process.env.TLA_TS);
if (JSON.parse(readFileSync(join(tla, 'package.json'), 'utf8')).version !== '0.0.20') {
  throw new Error('Expected tla-ts 0.0.20');
}
const cli = join(tla, 'dist/cli.js');
const scratch = mkdtempSync(join(tmpdir(), 'root-capture-'));
const stop = Date.now() + 600_000;
async function run(dir, command, args) {
  if (Date.now() >= stop) throw new Error('Audit exceeded 600 s');
  return new Promise((done, reject) => {
    const child = spawn(command, args, {
      cwd: dir, detached: true, env: { ...process.env, TLAPM_CACHE_DIR: join(dir, '.cache') },
    });
    let output = '';
    let killed = false;
    const timer = setTimeout(() => {
      killed = true;
      try { process.kill(-child.pid, 'SIGKILL'); } catch {}
    }, Math.min(140_000, stop - Date.now()));
    child.stdout.on('data', (v) => { output += v; });
    child.stderr.on('data', (v) => { output += v; });
    child.on('error', reject);
    child.on('close', (code) => {
      clearTimeout(timer);
      if (killed) reject(new Error(`Timed out: ${args.join(' ')}\n${output.slice(-2000)}`));
      else done({ code, output });
    });
  });
}
const prove = (dir, ...args) => run(dir, process.execPath,
  ['--stack-size=30000', cli, 'tlapm', '--threads', '4', ...args, 'RootCapture.tla']);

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

const controls = [
  ['enqueue-empty-tokens', 'FlightScalarCallerCompose', 'Enqueue',
    'Append(reg, ObjRow(rid, rtoks))', 'Append(reg, ObjRow(rid, {}))'],
  ['flush-substitutes-tokens', 'FlightScalarRunWake', 'TransportCapture',
    'Write("reg", Head(reg), C!AbsRow(Head(reg)), RegJ(Head(reg)))',
    'Write("reg", Head(reg), C!AbsRow(C!ObjRow(Head(reg).id, {})), RegJ(Head(reg)))'],
  ['begin-substitutes-head', 'FlightScalarRunWake', 'RegularBegin',
    "THEN Head(iq) ELSE Head(rq)\n  /\\ drid' = chead'.id",
    "THEN Head(iq) ELSE [Head(rq) EXCEPT !.toks = {}]\n  /\\ drid' = chead'.id"],
];

try {
  const base = join(scratch, 'base');
  mkdirSync(base);

  for (const [dir, files] of [[live, ['FlightScalarRunWake', 'FlightScalarIndependence',
    'FlightScalarSchedule', 'FlightScalarCallerCompose', 'FlightSymbolReserveRefine',
    'FlightScalarDecodeCompose', 'FlightRefRelease']], [here, ['RootCapture', 'IdpClient',
    'IdpProducer', 'IdpProvenance']]]) {
    for (const file of files) cpSync(join(dir, file + '.tla'), join(base, file + '.tla'), { force: false });
  }
  const proof = await prove(base, '--toolbox', '0', '0');
  const total = Number(/@!!type:obligationsnumber\n@!!count:(\d+)/.exec(proof.output)?.[1]);
  const { proved, failed } = statuses(proof.output);
  const summary = await prove(base, '--summary');
  if (proof.code !== 0 || summary.code !== 0 || !total || total !== proved.size || failed.length ||
    /(?:missing|omitted)_proofs_count = [1-9]/.test(summary.output)) {
    throw new Error(`RootCapture: ${proved.size}/${total}, failed lines ${failed}\n${proof.output.slice(-2400)}\n${summary.output}`);
  }
  console.log(`PASS RootCapture: ${total} obligations`);
  const lines = readFileSync(join(base, 'RootCapture.tla'), 'utf8').split('\n');
  for (const [name, file, theorem, from, to] of controls) {
    const dir = join(scratch, name);
    cpSync(base, dir, { recursive: true, filter: (path) => !path.endsWith('/.cache') });
    const path = join(dir, file + '.tla');
    const source = readFileSync(path, 'utf8');
    if (source.split(from).length !== 2) throw new Error(`Ambiguous control ${name}`);
    writeFileSync(path, source.replace(from, () => to));
    const start = lines.findIndex((line) => line.startsWith(`LEMMA ${theorem} ==`)) + 1;
    const end = start + lines.slice(start).findIndex((line) => /^(LEMMA|THEOREM) /.test(line));
    const result = await prove(dir, '--toolbox', String(start), String(end));
    const rejected = statuses(result.output).failed.filter((line) => line >= start && line <= end);
    if (!rejected.length) throw new Error(`Control ${name} did not fail ${theorem}\n${result.output.slice(-2000)}`);
    console.log(`PASS ${name}: rejected at ${rejected.join(', ')}`);
  }

  const path = join(base, 'FlightScalarRunWake.tla');
  const source = readFileSync(path, 'utf8');
  const footer = /^={4,}\s*$/m;
  if (!footer.test(source)) throw new Error('Missing live module footer');
  writeFileSync(path, source.replace(footer, String.raw`
CaptureWitness ==
  /\ dpc = "start" /\ dlab = "reg" /\ drid = Root /\ rdone
  /\ chead = C!AbsRow(C!ObjRow(rid, rtoks))
  /\ craw = RegJ(C!ObjRow(rid, rtoks)) /\ EncRowH(chead) = craw
NoDistinctCapture == ~(CaptureWitness /\ craw[1][2] # craw[2][2])
NoSharedCapture == ~(CaptureWitness /\ craw[1][2] = craw[2][2])
====`));
  for (const witness of ['NoDistinctCapture', 'NoSharedCapture']) {
    writeFileSync(join(base, 'Witness.cfg'),
      `SPECIFICATION Spec\nCONSTANTS\n  NF = 2\n  Pool = {c1, c2}\nINVARIANT ${witness}\nCHECK_DEADLOCK FALSE\n`);
    const { executable, args } = checkerCommand('FlightScalarRunWake.tla', 'Witness.cfg', 4);
    const result = await run(base, executable, args);
    if (result.code !== 12 || !result.output.includes(`Invariant ${witness} is violated`)) {
      throw new Error(`No witness ${witness}\n${result.output.slice(-2400)}`);
    }
    console.log(`PASS ${witness}: reached regular BeginRow with captured text`);
  }
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
