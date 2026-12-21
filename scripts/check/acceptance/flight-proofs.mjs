// Optional source-checkout replay of the Flight proof artifacts. See LLP 0176.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { z3Command } from './proof-backend.mjs';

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
const env = { ...process.env };
delete env.TLAPM_SMT_SOLVER;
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
const scratch = join(root, '.scratch');
mkdirSync(scratch, { recursive: true });
const work = mkdtempSync(join(scratch, 'flight-proofs-'));

async function verify(name) {
  const cwd = join(work, name);
  mkdirSync(cwd);
  for (const [file, source] of sources) writeFileSync(join(cwd, file), source);
  const check = async args => {
    const { stdout, stderr } = await run(process.execPath,
      ['--stack-size=6000', cli, 'tlapm', '--strict', '--nofp', ...args, name + '.tla'],
      { cwd, env, maxBuffer: 16 * 1024 * 1024 });
    return stdout + '\n' + stderr;
  };
  const summary = await check(['--summary']);
  const count = expected[name];
  assert.equal(Number(/obligations_count = (\d+)/.exec(summary)?.[1]), count, name);
  const solver = external.has(name) ? ['--solver', z3Command] : [];
  const result = await check(['--threads', '3', ...solver]);
  assert.equal(Number(/^\[INFO\]: All (\d+) obligations? proved\.$/m.exec(result)?.[1]), count, name);
  console.log('PASS', name, count, solver.length ? 'external Z3' : 'bundled solver');
}

try {
  const pending = modules.values();
  const failures = [];
  async function worker() {
    for (const name of pending) {
      try {
        await verify(name);
      } catch (error) {
        failures.push(new Error(name + ' failed', { cause: error }));
      }
    }
  }
  await Promise.all(Array.from({ length: 4 }, worker));
  if (failures.length) throw new AggregateError(failures, 'Flight proof replay failed');
  console.log('Checked', modules.length, 'proof modules and',
    Object.values(expected).reduce((total, n) => total + n, 0), 'obligations');
} finally {
  rmSync(work, { recursive: true, force: true });
}
