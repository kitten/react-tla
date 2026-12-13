import { requireFlightRunner } from './worker.mjs';
// LLP 0096 B3. Retain full logs and counterexamples outside the checkout.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

requireFlightRunner(import.meta.url);

const [out, checker] = process.argv.slice(2);
assert(out && checker, 'usage: pnpm flight collection-bound -- <new-report-dir> <native-everystate>');
const bin = resolve(checker);
assert.match(spawnSync(bin, ['-h'], { encoding: 'utf8', timeout: 3000 }).stdout, /^everystate 0\.4\.7 /);
const reports = resolve(out);
const name = 'FlightCollectionBound';
const folder = new URL('../../tree/l4/flight-wire/', import.meta.url);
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
  mkdirSync(cwd);
  writeFileSync(join(cwd, name + '.tla'), model);
  writeFileSync(join(cwd, name + '.cfg'), config.replace('Fault = "none"', 'Fault = "' + fault + '"'));
  const r = spawnSync(bin, ['-workers', '4', '-coverage', '1', name + '.tla'],
    { cwd, encoding: 'utf8', timeout: 30_000, killSignal: 'SIGKILL' });
  const log = (r.stdout ?? '') + (r.stderr ?? '');
  writeFileSync(join(cwd, 'check.log'), log);
  assert.ifError(r.error);
  assert.equal(r.status, property ? 12 : 0, log);
  if (property) {
    assert.match(log, new RegExp('^Error: Invariant ' + property + ' is violated', 'm'));
    console.log(fault + ' detected by ' + property);
  } else {
    assert.match(log, /Finished computing initial states: 4 distinct states/);
    assert.match(log, /Checking temporal properties for the complete state space/);
    assert.match(log, /Model checking completed\. No error has been found/);
    const summary = log.match(/^\d+ states generated, \d+ distinct states found, 0 states left on queue\./m);
    assert(summary, log);
    console.log(summary[0]);
  }
}
