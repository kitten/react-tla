// LLP 0188 B1. Exhaust the fixed producer, delivery and observation system.
import {assertFlightProfile} from '../../../../src/flight/shared/profile-verdict.mjs';
import assert from 'node:assert/strict';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runEverystate, checkedLog, drained, checkVersion } from '../../../../src/checker/check-report.mjs';

const model = fileURLToPath(new URL('../../../../tree/l4/flight-wire/FlightDensePromise.tla', import.meta.url));
const [out, checker = fileURLToPath(new URL(
  '../../../../node_modules/everystate/native/' + process.platform + '-' + process.arch + '/everystate',
  import.meta.url,
))] = process.argv.slice(2);
assert(out, 'usage: pnpm flight dense-promise -- <new-report-dir> [native-everystate]');
const bin = resolve(checker);
checkVersion(bin, { timeout: 3000 });
const reports = resolve(out);
mkdirSync(reports);
const base = readFileSync(model.replace(/\.tla$/, '.cfg'), 'utf8');

function run(label, cfg, expected, code = 0) {
  const dir = join(reports, label);
  mkdirSync(dir);
  copyFileSync(model, join(dir, 'FlightDensePromise.tla'));
  writeFileSync(join(dir, 'FlightDensePromise.cfg'), cfg);
  const result = runEverystate(bin, 'FlightDensePromise.tla', {
    workers: cfg.includes('SPECIFICATION Fair') ? 4 : 'auto', coverage: true,
    cwd: dir, timeout: 60_000, killSignal: 'SIGKILL',
  });
  const log = checkedLog(dir, result);
  assertFlightProfile(result, log, cfg, expected, dir);
  assert.equal(result.status, code, dir);
  if (code === 0) {
    const summary = log.match(drained);
    assert(summary, dir);
    console.log(label + ': ' + summary[0]);
  } else {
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
