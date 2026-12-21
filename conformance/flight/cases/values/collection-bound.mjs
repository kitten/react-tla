// LLP 0096 B3. Retain full logs and counterexamples outside the checkout.
import {assertFlightProfile} from '../../../../src/flight/shared/profile-verdict.mjs';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { runEverystate, checkedLog, drained, temporalCheck, stageProfile, checkVersion } from '../../../../src/checker/check-report.mjs';

const [out, checker] = process.argv.slice(2);
assert(out && checker, 'usage: pnpm flight collection-bound -- <new-report-dir> <native-everystate>');
const bin = resolve(checker);
checkVersion(bin, { timeout: 3000 });
const reports = resolve(out);
const name = 'FlightCollectionBound';
const folder = new URL('../../../../tree/l4/flight-wire/', import.meta.url);
const read = extension => readFileSync(new URL(name + extension, folder), 'utf8');
mkdirSync(reports);
const model = read('.tla');
const config = read('.cfg');

for (const [fault, property] of [
  ['none', null],
  ['early', 'Publication'],
  ['merge', 'ResultsMatch'],
  ['map-order', 'ResultsMatch'],
  ['set-order', 'ResultsMatch'],
  ['split', 'ResultsMatch'],
  ['destination', 'ResultsMatch'],
  ['reconstruct', 'ResultsMatch'],
]) {
  const cwd = join(reports, fault);
  stageProfile(cwd, name, model, config.replace('Fault = "none"', 'Fault = "' + fault + '"'));
  const r = runEverystate(bin, name + '.tla', {
    workers: 4, coverage: true, cwd, timeout: 30_000, killSignal: 'SIGKILL',
  });
  const log = checkedLog(cwd, r);
  assertFlightProfile(r, log, config, property, cwd);
  assert.equal(r.status, property ? 12 : 0, log);
  if (property) {
    console.log(fault + ' detected by ' + property);
  } else {
    assert.match(log, /Finished computing initial states: 4 distinct states/);
    assert.match(log, temporalCheck);
    const summary = log.match(drained);
    assert(summary, log);
    console.log(summary[0]);
  }
}
