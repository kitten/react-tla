// Optional source-checkout replay of the Flight proof artifacts. See LLP 0176.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs, promisify } from 'node:util';
import { failedTarget, proofControls } from './flight-proof-controls.mjs';
import { checkBackend, proofEnvironment, unresolvedLocations, z3Command } from './proof-backend.mjs';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const cli = join(root, 'node_modules/tla-ts/dist/cli.js');
const folder = join(root, 'tree/l4/flight-wire');
const files = readdirSync(folder).filter(name => name.endsWith('.tla'));
const expected = {
  FlightEmptyItemProof: 11,
  FlightEntryTransportProof: 472,
  FlightItemLayoutProof: 155,
  FlightSubmittedBoundProof: 236,
  FlightSurplusClientLaws: 11,
  FlightSurplusClientProof: 1402,
  FlightSurplusDispatchBridgeProof: 96,
  FlightSurplusLayoutWordProof: 443,
  FlightSurplusLiveJoinProof: 14,
  FlightSurplusLiveRowProof: 72,
  FlightSurplusNextProof: 1236,
  FlightSurplusNoWriterBlocksProof: 239,
  FlightSurplusNoWriterRowProof: 130,
  FlightSurplusPlainClientProof: 151,
  FlightSurplusPlainCompositionProof: 136,
  FlightSurplusPlainRowProof: 94,
  FlightSurplusRecordClientProof: 142,
  FlightSurplusRecordJoinProof: 81,
  FlightSurplusScalarRecordProof: 134,
  FlightSurplusTextClientProof: 140,
  FlightSurplusTextJoinProof: 120,
  FlightSurplusTextProjectionProof: 19,
  FlightSurplusWordProof: 259,
  FlightSurplusYieldClientProof: 166,
  FlightTransportBindingProof: 636,
  FlightYieldJobsProof: 154,
};
const external = new Set([
  'FlightSurplusNoWriterBlocksProof',
  'FlightSurplusRecordClientProof',
  'FlightSurplusTextClientProof',
  'FlightSurplusTextJoinProof',
  'FlightSurplusYieldClientProof',
]);
const run = promisify(execFile);
const modules = files.filter(file => file.endsWith('Proof.tla') || file === 'FlightSurplusClientLaws.tla')
  .map(file => file.slice(0, -4));
assert.deepEqual(modules.sort(), Object.keys(expected).sort(), 'Review the Flight proof inventory');
// Stage only the reviewed closure. No local file can shadow a library module.
// Snapshot before validating so the proof manager gets the exact bytes checked.
const sources = [...modules, 'FlightEmptyItemCore', 'FlightEntryTransport', 'FlightItemLayout',
  'FlightIteratorFlushCore', 'FlightSurplusClient', 'FlightSurplusEntryRows', 'FlightSurplusNext',
  'FlightYieldJobs'].sort().map(name => {
    const file = name + '.tla';
    return [file, readFileSync(join(folder, file), 'utf8').replaceAll('\r\n', '\n')];
  });
const digest = createHash('sha256').update(JSON.stringify(sources)).digest('hex');
assert.equal(digest, '3e62cf74363f6500f7a4b2ca8a47ba60ae0ccb822cbffcd8a902b6f6c38dc0d2',
  'Review changed Flight proof statements, hypotheses and dependencies before updating the digest');
const { values } = parseArgs({ options: { controls: { type: 'boolean' } } });
const controls = values.controls ? proofControls(sources, modules) : [];
const env = proofEnvironment();
const scratch = join(root, '.scratch');
mkdirSync(scratch, { recursive: true });
const work = mkdtempSync(join(scratch, 'flight-proofs-'));

function stage(label, inputs) {
  const cwd = join(work, label);
  mkdirSync(cwd);
  for (const [file, source] of inputs) writeFileSync(join(cwd, file), source);
  return cwd;
}

async function check(cwd, file, args) {
  const { stdout, stderr } = await run(process.execPath,
    ['--stack-size=6000', cli, 'tlapm', '--strict', '--nofp', ...args, file],
    { cwd, env, maxBuffer: 16 * 1024 * 1024 }).finally(() => checkBackend(cwd));
  return stdout + '\n' + stderr;
}

const solverFor = name => external.has(name) ? ['--solver', z3Command] : [];

async function verify(name) {
  const cwd = stage(name, sources);
  const summary = await check(cwd, name + '.tla', ['--summary']);
  const count = expected[name];
  assert.equal(Number(/obligations_count = (\d+)/.exec(summary)?.[1]), count, name);
  const solver = solverFor(name);
  const result = await check(cwd, name + '.tla', ['--threads', '3', ...solver]);
  assert.equal(Number(/^\[INFO\]: All (\d+) obligations? proved\.$/m.exec(result)?.[1]), count, name);
  console.log('PASS', name, count, solver.length ? 'external Z3' : 'bundled solver');
}

async function verifyControl(control, index) {
  const { name, file, staged, theorem, start, end } = control;
  const cwd = stage('control-' + index, staged);
  const args = ['--threads', '1', '--toolbox', String(start), String(end), ...solverFor(file.slice(0, -4))];
  await assert.rejects(check(cwd, file, args), error => failedTarget(error, control, unresolvedLocations(cwd)),
    name + ' must leave an unproved obligation in ' + theorem);
  console.log('PASS', name, file, theorem, start, end);
}

async function verifyAll(items, width, verifyItem) {
  const pending = items.entries();
  const failures = [];
  async function worker() {
    for (const [index, item] of pending) {
      try {
        await verifyItem(item, index);
      } catch (error) {
        failures.push(new Error((item.name ?? item) + ' failed', { cause: error }));
      }
    }
  }
  await Promise.all(Array.from({ length: width }, worker));
  if (failures.length) throw new AggregateError(failures, 'Flight proof replay failed');
}

try {
  await verifyAll(modules, 4, verify);
  console.log('Checked', modules.length, 'proof modules and',
    Object.values(expected).reduce((total, n) => total + n, 0), 'obligations');
  if (controls.length) {
    await verifyAll(controls, 6, verifyControl);
    console.log('Checked', controls.length, 'proof controls');
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}
