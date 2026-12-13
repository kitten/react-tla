import { requireFlightRunner } from './worker.mjs';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { boundProfiles } from '../flight-sync-iterable-bound.mjs';

requireFlightRunner(import.meta.url);

const [out, runner = 'everystate'] = process.argv.slice(2);
assert(out, 'usage: pnpm flight sync-iterable-bound -- <new report directory> [everystate binary]');
const reports = resolve(out);
mkdirSync(reports);
const name = 'FlightSyncIterableBound';
const base = new URL('../../tree/l4/flight-wire/' + name + '.tla', import.meta.url);
const seq = entries => '<<' + entries.join(', ') + '>>';
const symbols = entries => seq(entries.map(value => JSON.stringify(value)));
const profiles = boundProfiles.map(({ self, keys, recipe, expected, rows }) => {
  assert(Buffer.concat(rows).length < 4096);
  const ids = rows.map(row => {
    const hex = row.subarray(0, row.indexOf(58)).toString();
    return parseInt(hex, 16);
  });
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(ids.at(-1), 0);
  if (self) assert.equal(ids.at(-3), 1);
  return '[self |-> ' + (self ? 'TRUE' : 'FALSE') +
    ', keys |-> ' + symbols(keys) + ', recipe |-> ' + symbols(recipe) +
    ', expected |-> ' + symbols(expected) + ', rows |-> ' + seq(ids) + ']';
});
const spec = readFileSync(base, 'utf8').replace(/^Profiles == .*$/m, 'Profiles == ' + seq(profiles));
assert(!spec.includes('standalone checker'));

function run(label, fault, property, witness) {
  const dir = join(reports, label);
  mkdirSync(dir);
  const tla = join(dir, name + '.tla');
  writeFileSync(tla, witness ? spec.replace(/^=+$/m, 'Witness == ~(' + witness + ')\n$&') : spec);
  const checks = property ?
    [(property === 'Completes' ? 'PROPERTY ' : 'INVARIANT ') + property] :
    ['INVARIANTS Inventory Publication Reads', 'PROPERTY Completes'];
  writeFileSync(join(dir, name + '.cfg'),
    ['CHECK_DEADLOCK FALSE', 'SPECIFICATION Spec', 'CONSTANT Fault = "' + fault + '"', ...checks, ''].join('\n'));
  const result = spawnSync(runner, ['-workers', '1', tla],
    { encoding: 'utf8', timeout: 30_000, killSignal: 'SIGKILL' });
  const log = (result.stdout ?? '') + (result.stderr ?? '');
  writeFileSync(join(dir, 'check.log'), log);
  assert.ifError(result.error);
  assert.match(log, /everystate 0\.4\.7/);
  const temporal = property === 'Completes';
  assert.equal(result.status, property ? temporal ? 13 : 12 : 0, log);
  if (property) {
    const error = temporal ? 'Temporal property ' + property + ' was' : 'Invariant ' + property + ' is';
    assert.match(log, new RegExp('^Error: ' + error + ' violated', 'm'));
    console.log(label + ': ' + property + ' violation');
  } else {
    assert.match(log, new RegExp('Finished computing initial states: ' + profiles.length + ' distinct states'));
    assert.match(log, /Checking temporal properties for the complete state space/);
    assert.match(log, /Model checking completed\. No error has been found/);
    console.log(log.match(/^\d+ states generated, \d+ distinct states found, 0 states left on queue\./m)[0]);
  }
}

run('baseline', 'none');
for (const [fault, property] of [
  ['return', 'Inventory'], ['reverse', 'Inventory'], ['forget', 'Inventory'],
  ['early', 'Publication'], ['alias', 'Publication'], ['invent-home', 'Publication'],
  ['restart', 'Reads'], ['share-cursor', 'Reads'], ['starve', 'Completes'],
]) run(fault, fault, property);

for (const [label, condition] of [
  ['staged', 'P.self /\\ ~piped /\\ fifo # <<>>'],
  ['partial', 'P.self /\\ demand /\\ pos = Total - 1 /\\ value = <<>>'],
  ['early-drain', 'P.self /\\ ~eof /\\ at[2] = 1'],
  ['late-root', '~P.self /\\ eof /\\ ~demand'],
  ['late-drain', '~P.self /\\ eof /\\ value # <<>> /\\ at = <<0, 0>>'],
  ['independent', '~P.self /\\ at[2] > at[1]'],
]) run(label, 'none', 'Witness', condition);
