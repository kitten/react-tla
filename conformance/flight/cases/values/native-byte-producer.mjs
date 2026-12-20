import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { runEverystate, stageProfile, reportProfile } from '../../../../src/checker/check-report.mjs';
import mutants from '../../../../tree/l4/flight-wire/native-byte-producer.mutants.mjs';

const [out, executable] = process.argv.slice(2);
assert(out && executable, 'usage: pnpm flight native-byte-producer -- <new-report-dir> <native-everystate>');
const bin = resolve(executable);
const name = 'FlightNativeByteProducer';
const base = new URL('../../../../tree/l4/flight-wire/' + name, import.meta.url);
const read = extension => readFileSync(new URL(base.href + extension), 'utf8');
const model = read('.tla'), cfg = read('.cfg'), alt = read('.alt.cfg');
const withoutChecks = config => config.replace(/^(INVARIANTS|PROPERTIES) .*\n/gm, '');
mkdirSync(out);

function run(label, source, config, status = 0, property) {
  const cwd = resolve(out, label);
  stageProfile(cwd, name, source, config);
  const result = runEverystate(bin, name + '.tla', {
    workers: 2, coverage: true, cwd, timeout: 30_000, killSignal: 'SIGKILL',
  });
  reportProfile(cwd, result, label, status, property, {
    temporal: /Checking .*temporal properties for the complete state space/,
    kinds: 'Invariant|Temporal property|Action property',
  });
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
