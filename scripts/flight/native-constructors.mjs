import { requireFlightRunner } from './worker.mjs';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import mutants from '../../tree/l4/flight-wire/native-constructors.mutants.mjs';

requireFlightRunner(import.meta.url);

const [out, executable] = process.argv.slice(2);
assert(out && executable, 'usage: pnpm flight native-constructors -- <new-report-dir> <native-everystate>');
const bin = resolve(executable);
const name = 'FlightNativeConstructors';
const base = new URL('../../tree/l4/flight-wire/' + name, import.meta.url);
const read = extension => readFileSync(new URL(base.href + extension), 'utf8');
const model = read('.tla'), cfg = read('.cfg'), alt = read('.alt.cfg');
const helpers = readFileSync(new URL('FlightConstructorValues.tla', base), 'utf8');
const withoutChecks = config => config.replace(/^(INVARIANTS|PROPERTY) .*\n/gm, '');
mkdirSync(out);

function run(label, source, config, status = 0, property) {
  const cwd = resolve(out, label);
  mkdirSync(cwd);
  writeFileSync(join(cwd, name + '.tla'), source);
  writeFileSync(join(cwd, 'FlightConstructorValues.tla'), helpers);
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
    for (const action of ['Start', 'ReadPart', 'ReadDone', 'Publish', 'Close', 'Deliver',
      'End', 'Demand', 'BuildBlob', 'BuildForm', 'Grant']) {
      assert.match(log, new RegExp('^<' + action + ' .*?>: [1-9][0-9]*:', 'm'));
    }
    console.log(label + ' ' + log.match(/^\d+ states generated, \d+ distinct states found, 0 states left on queue\./m)[0]);
  }
}

run('two-parts', model, cfg);
run('empty-blobs', model, alt);
for (const { name: label, property, find, replace } of mutants) {
  assert.equal(model.split(find).length, 2, label);
  const temporal = property === 'Complete';
  run(label, model.replace(find, () => replace),
    withoutChecks(alt) + (temporal ? 'PROPERTY ' : 'INVARIANT ') + property + '\n', temporal ? 13 : 12, property);
}
for (const [label, condition] of [
  ['early-blocked-demand', 'demanded /\\ received = 2 /\\ done = {} /\\ observed = Empty'],
  ['split-file-delivery', 'Has(Seen, PartRow(3, 1, Inputs(3)[1])) /\\ ~Has(Seen, PartRow(3, 2, Inputs(3)[2]))'],
  ['file-batch-first', 'Has(word, Holder(3, 2)) /\\ ~Has(word, Holder(1, Len(Inputs(1))))'],
  ['early-grant', 'observed # Empty /\\ ~eof'],
  ['eof-before-demand', 'eof /\\ ~demanded'],
]) {
  run(label, model.replace(/^=+$/m, 'Witness == ~(' + condition + ')\n' + '='.repeat(80)),
    withoutChecks(cfg) + 'INVARIANT Witness\n', 12, 'Witness');
}
