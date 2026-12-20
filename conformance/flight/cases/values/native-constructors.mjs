import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { runEverystate, temporalCheck, stageProfile, reportProfile } from '../../../../src/checker/check-report.mjs';
import mutants from '../../../../tree/l4/flight-wire/native-constructors.mutants.mjs';

const [out, executable] = process.argv.slice(2);
assert(out && executable, 'usage: pnpm flight native-constructors -- <new-report-dir> <native-everystate>');
const bin = resolve(executable);
const name = 'FlightNativeConstructors';
const base = new URL('../../../../tree/l4/flight-wire/' + name, import.meta.url);
const read = extension => readFileSync(new URL(base.href + extension), 'utf8');
const model = read('.tla'), cfg = read('.cfg'), alt = read('.alt.cfg');
const helpers = readFileSync(new URL('FlightConstructorValues.tla', base), 'utf8');
const withoutChecks = config => config.replace(/^(INVARIANTS|PROPERTY) .*\n/gm, '');
mkdirSync(out);

function run(label, source, config, status = 0, property) {
  const cwd = resolve(out, label);
  stageProfile(cwd, name, source, config, { 'FlightConstructorValues.tla': helpers });
  const result = runEverystate(bin, name + '.tla', {
    workers: 2, coverage: true, cwd, timeout: 30_000, killSignal: 'SIGKILL',
  });
  reportProfile(cwd, result, label, status, property, {
    temporal: temporalCheck,
    actions: ['Start', 'ReadPart', 'ReadDone', 'Publish', 'Close', 'Deliver',
      'End', 'Demand', 'BuildBlob', 'BuildForm', 'Grant'],
  });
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
