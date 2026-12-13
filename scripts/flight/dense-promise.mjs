import { requireFlightRunner } from './worker.mjs';
// LLP 0188 B1. Exhaust the fixed producer, delivery and observation system.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

requireFlightRunner(import.meta.url);

const model = fileURLToPath(new URL('../../tree/l4/flight-wire/FlightDensePromise.tla', import.meta.url));
const [out, checker = fileURLToPath(new URL(
  '../../node_modules/everystate/native/' + process.platform + '-' + process.arch + '/everystate',
  import.meta.url,
))] = process.argv.slice(2);
assert(out, 'usage: pnpm flight dense-promise -- <new-report-dir> [native-everystate]');
const bin = resolve(checker);
assert.match(spawnSync(bin, ['-h'], { encoding: 'utf8', timeout: 3000 }).stdout, /^everystate 0\.4\.7 /);
const reports = resolve(out);
mkdirSync(reports);
const base = readFileSync(model.replace(/\.tla$/, '.cfg'), 'utf8');

function run(label, cfg, expected, code = 0) {
  const dir = join(reports, label);
  mkdirSync(dir);
  copyFileSync(model, join(dir, 'FlightDensePromise.tla'));
  writeFileSync(join(dir, 'FlightDensePromise.cfg'), cfg);
  const result = spawnSync(bin, ['-workers', cfg.includes('SPECIFICATION Fair') ? '4' : 'auto',
    '-coverage', '1', 'FlightDensePromise.tla'],
  { cwd: dir, encoding: 'utf8', timeout: 60000, killSignal: 'SIGKILL' });
  const log = (result.stdout ?? '') + (result.stderr ?? '');
  writeFileSync(join(dir, 'check.log'), log);
  assert.ifError(result.error);
  assert.equal(result.status, code, dir);
  if (code === 0) {
    assert.match(log, /Model checking completed\. No error has been found/, dir);
    const summary = log.match(/^\d+ states generated, \d+ distinct states found, 0 states left on queue\./m);
    assert(summary, dir);
    console.log(label + ': ' + summary[0]);
  } else {
    assert.match(log, new RegExp('^Error: (Invariant|Temporal property) ' + expected + ' (is|was) violated', 'm'), dir);
    console.log(label + ': detected ' + expected);
  }
}

const fair = readFileSync(model.replace(/\.tla$/, '.alt.cfg'), 'utf8');
run('safety', base);
run('service', fair);
for (const [fault, property] of [
  ['edge-debt', 'Ledger'], ['omit-edge', 'BufferedEdge'],
  ['declare-edge', 'Undeclared'], ['add-debt', 'Ledger'], ['wrong-role', 'Fifo'], ['early-end', 'Fifo'], ['copy-handle', 'Alias'],
  ['wrong-role', 'Observation'], ['wrong-result', 'Observation'], ['drop-on-eof', 'Observation'],
]) {
  run(fault + '-' + property, base.replace('"none"', JSON.stringify(fault))
    .replace(/^INVARIANTS .*$/m, 'INVARIANT ' + property), property, 12);
}
run('unowed', fair.replace('"none"', '"unowed"'), 'Complete', 13);
