import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { runEverystate, stageBound, checkBound } from '../../../../src/checker/check-report.mjs';
import { boundProfiles } from './fixtures/sync-iterable-bound.mjs';

const [out, runner = 'everystate'] = process.argv.slice(2);
assert(out, 'usage: pnpm flight sync-iterable-bound -- <new report directory> [everystate binary]');
const reports = resolve(out);
mkdirSync(reports);
const name = 'FlightSyncIterableBound';
const base = new URL('../../../../tree/l4/flight-wire/' + name + '.tla', import.meta.url);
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
  const file = stageBound(dir, name, spec, fault, property, witness, 'Inventory Publication Reads');
  const result = runEverystate(runner, file, { workers: 1, timeout: 30_000, killSignal: 'SIGKILL' });
  checkBound(dir, result, property, {
    iterable: true, initial: profiles.length, rejection: label + ': ' + property + ' violation',
  });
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
