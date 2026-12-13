import { requireFlightRunner } from './worker.mjs';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import mutants from '../../tree/l4/flight-wire/sync-iterable.mutants.mjs';
import { profiles } from '../flight-sync-iterable-profiles.mjs';

requireFlightRunner(import.meta.url);

const [out] = process.argv.slice(2);
assert(out, 'usage: pnpm flight sync-iterable -- <new report directory>');
const reports = resolve(out);
mkdirSync(reports);
const name = 'FlightSyncIterable';
const base = new URL('../../tree/l4/flight-wire/' + name, import.meta.url);
const spec = readFileSync(new URL(base.href + '.tla'), 'utf8');
const cfg = readFileSync(new URL(base.href + '.cfg'), 'utf8');
const ends = profiles.map(({ rows }) => {
  let n = 0;
  return '<<' + rows.map(row => n += row.length).join(',') + '>>';
});
assert(spec.includes('ByteEnds == << ' + ends.join(', ') + ' >>[profile]'));

function run(label, source, config, property) {
  const cwd = join(reports, label);
  mkdirSync(cwd);
  writeFileSync(join(cwd, name + '.tla'), source);
  writeFileSync(join(cwd, name + '.cfg'), config);
  const result = spawnSync('pnpm', ['--config.verify-deps-before-run=false', '--offline',
    'exec', 'everystate', '-workers', '1', join(cwd, name + '.tla')],
  { encoding: 'utf8', timeout: 25_000, killSignal: 'SIGKILL' });
  const log = (result.stdout ?? '') + (result.stderr ?? '');
  writeFileSync(join(cwd, 'check.log'), log);
  assert.ifError(result.error);
  assert.match(log, /everystate 0\.4\.7/);
  const temporal = property === 'Completes';
  assert.equal(result.status, property ? temporal ? 13 : 12 : 0, log);
  if (property) {
    const error = temporal ? 'Temporal property ' + property + ' was' : 'Invariant ' + property + ' is';
    assert.match(log, new RegExp('^Error: ' + error + ' violated', 'm'));
    console.log(label + ' reached ' + property + ' violation');
  } else {
    assert.match(log, /Finished computing initial states: 6 distinct states/);
    assert.match(log, /Checking temporal properties for the complete state space/);
    assert.match(log, /Model checking completed\. No error has been found/);
    console.log(log.match(/^\d+ states generated, \d+ distinct states found, 0 states left on queue\./m)[0]);
  }
}

const only = property => cfg.replace(/^(INVARIANTS|PROPERTY) .+\n/gm, '') +
  (property === 'Completes' ? 'PROPERTY ' : 'INVARIANT ') + property + '\n';

run('baseline', spec, cfg);
for (const { name: label, property, find, replace } of mutants) {
  assert.equal(spec.split(find).length, 2, label);
  run(label, spec.replace(find, replace), only(property), property);
}

for (const [label, condition] of [
  ['publish-before-pipe', 'Self /\\ ~piped /\\ producer.rows # {}'],
  ['retained-outline', 'Self /\\ recipes = {1} /\\ demand /\\ value = EmptyValue'],
  ['partial-root-after-outline', 'Self /\\ recipes = {1} /\\ pos > ByteEnds[1]'],
  ...[true, false].flatMap(self => {
    const branch = self ? 'Self' : '~Self';
    const name = self ? 'self' : 'distinct';
    return [
      [name + '-early-drain', branch + ' /\\ ~eof /\\ reader.pass = 3'],
      [name + '-late-root', branch + ' /\\ eof /\\ ~demand'],
      [name + '-late-drain', branch + ' /\\ eof /\\ value # EmptyValue /\\ reader.trace = <<>>'],
    ];
  }),
]) {
  const witness = spec.replace(/^=+$/m, 'Witness == ~(' + condition + ')\n' + '='.repeat(75));
  run(label, witness, only('Witness'), 'Witness');
}
