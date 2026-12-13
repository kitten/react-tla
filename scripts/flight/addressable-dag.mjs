import { requireFlightRunner } from './worker.mjs';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import mutants from '../../tree/l4/flight-wire/addressable-dag.mutants.mjs';

requireFlightRunner(import.meta.url);

const [out, executable] = process.argv.slice(2);
assert(out && executable, 'usage: pnpm flight addressable-dag -- <new-report-dir> <native-everystate>');
const bin = resolve(executable);
const name = 'FlightAddressableDAG';
const base = new URL('../../tree/l4/flight-wire/' + name, import.meta.url);
const read = extension => readFileSync(new URL(base.href + extension), 'utf8');
const model = read('.tla'), cfg = read('.cfg');
const withoutChecks = cfg.replace(/^(INVARIANTS|PROPERTY) .*\n/gm, '');
mkdirSync(out);

function run(label, source, config, status = 0, property) {
  const cwd = resolve(out, label);
  mkdirSync(cwd);
  writeFileSync(join(cwd, name + '.tla'), source);
  writeFileSync(join(cwd, name + '.cfg'), config);
  const result = spawnSync(bin, ['-workers', '2', '-coverage', '1', name + '.tla'],
    { cwd, encoding: 'utf8', timeout: 30_000, killSignal: 'SIGKILL' });
  const log = (result.stdout ?? '') + (result.stderr ?? '');
  writeFileSync(join(cwd, 'check.log'), log);
  assert.ifError(result.error);
  assert.match(log, /everystate 0\.4\.7/);
  assert.equal(result.status, status, cwd);
  if (property) {
    assert.match(log, new RegExp('^Error: (Invariant|Temporal property) ' + property + ' (is|was) violated', 'm'));
    console.log(label + ' reached ' + property + ' violation');
  } else {
    assert.match(log, /Checking temporal properties for the complete state space/);
    assert.match(log, /Model checking completed\. No error has been found/);
    console.log(label + ' ' + log.match(/^\d+ states generated, \d+ distinct states found, 0 states left on queue\./m)[0]);
  }
}

run('floating', model, cfg);
run('rooted', model, cfg.replace('FALSE\nSPECIFICATION', 'TRUE\nSPECIFICATION'));
for (const { name: label, property, find, replace } of mutants) {
  assert.equal(model.split(find).length, 2, label);
  const temporal = property === 'Complete';
  run(label, model.replace(find, () => replace),
    withoutChecks + (temporal ? 'PROPERTY ' : 'INVARIANT ') + property + '\n', temporal ? 13 : 12, property);
}
for (const [label, condition] of [
  ['p-publishes-first-q-granted-first', 'First = 1 /\\ 3 \\in Granted /\\ 1 \\notin Granted'],
  ['q-publishes-first-p-granted-first', 'First = 2 /\\ 1 \\in Granted /\\ 3 \\notin Granted'],
  ['all-published-before-pipe', '~piped /\\ Len(word) = 3'],
  ['early-root-and-handle-demand', 'received = 1 /\\ demanded = Demands'],
  ['eof-before-any-demand', 'eof /\\ demanded = {}'],
]) {
  run(label, model.replace(/^=+$/m, 'Witness == ~(' + condition + ')\n' + '='.repeat(80)),
    withoutChecks + 'INVARIANT Witness\n', 12, 'Witness');
}
