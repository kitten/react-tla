import { requireFlightRunner } from './worker.mjs';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import mutants from '../../tree/l4/flight-wire/native-byte-producer.mutants.mjs';

requireFlightRunner(import.meta.url);

const [out, executable] = process.argv.slice(2);
assert(out && executable, 'usage: pnpm flight native-byte-producer -- <new-report-dir> <native-everystate>');
const bin = resolve(executable);
const name = 'FlightNativeByteProducer';
const base = new URL('../../tree/l4/flight-wire/' + name, import.meta.url);
const read = extension => readFileSync(new URL(base.href + extension), 'utf8');
const model = read('.tla'), cfg = read('.cfg'), alt = read('.alt.cfg');
const withoutChecks = config => config.replace(/^(INVARIANTS|PROPERTIES) .*\n/gm, '');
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
    assert.match(log, new RegExp('^Error: (Invariant|Temporal property|Action property) ' + property + ' (is|was) violated', 'm'));
    console.log(label + ' reached ' + property + ' violation');
  } else {
    assert.match(log, /Checking .*temporal properties for the complete state space/);
    assert.match(log, /Model checking completed\. No error has been found/);
    console.log(label + ' ' + log.match(/^\d+ states generated, \d+ distinct states found, 0 states left on queue\./m)[0]);
  }
}

run('three-plus-two', model, cfg);
run('one-plus-three', model, alt);
for (const profile of ['single', 'three-windows']) {
  run(profile, model, cfg.replace('"three-plus-two"', '"' + profile + '"'));
}
for (const { name: label, property, find, replace, config } of mutants) {
  assert.equal(model.split(find).length, 2, label);
  const temporal = ['Complete', 'ReadShape'].includes(property);
  run(label, model.replace(find, () => replace),
    withoutChecks(config ? alt : cfg) + (temporal ? 'PROPERTY ' : 'INVARIANT ') + property + '\n',
    temporal ? 13 : 12, property);
}
for (const [label, condition] of [
  ['publish-before-pipe', '~piped /\\ Len(word) = 5'],
  ['read-before-row-complete', 'received = 2 /\\ offset = 1 /\\ Len(observed) = 1'],
  ['byob-spans-windows', 'reader = "byob" /\\ owed = 4 /\\ observed = <<>> /\\ Len(queue) >= 2 /\\ received >= 4'],
  ['default-owes-done', 'reader = "default" /\\ owed > 0 /\\ observed = Payload /\\ received = 4'],
  ['done-before-eof', 'done /\\ ~eof'],
  ['eof-before-attachment', 'eof /\\ reader = "none"'],
]) {
  run(label, model.replace(/^=+$/m, 'Witness == ~(' + condition + ')\n' + '='.repeat(80)),
    withoutChecks(cfg) + 'INVARIANT Witness\n', 12, 'Witness');
}
